import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Cloudflare không trả file theo từng khúc, nên video gắn thẳng src sẽ đứng ở giây 0 khi cuộn (lỗi thật 14 đến 16/12/2026).
// Chromium của Playwright không có bộ giải mã H.264 nên chỉ kiểm cách nạp, không kiểm hình.
test.use({ contextOptions: { reducedMotion: 'no-preference' } });

test('video trang chủ nạp trọn file qua blob:, không gắn thẳng đường dẫn', async ({ page }) => {
  await page.goto('/');
  const hero = page.locator('[data-hero-video]'), cuon = page.locator('[data-bayqua] video');
  await expect(hero).toHaveAttribute('src', /^blob:/, { timeout: 15000 });
  expect(await cuon.getAttribute('src')).toBeNull(); // chưa tới gần thì chưa tải
  await page.evaluate(() => document.querySelector('[data-bayqua]')!.scrollIntoView());
  await expect(cuon).toHaveAttribute('src', /^blob:/, { timeout: 15000 });
});

test('CSP cho phép video blob: ở cả 3 nơi', () => {
  for (const f of ['public/_headers', 'src/layouts/BaseLayout.astro', 'src/layouts/ShopLayout.astro'])
    expect(readFileSync(f, 'utf8'), f).toContain("media-src 'self' blob:");
});

test('phim văn phòng 3D: điện thoại dùng bản dọc, chú thích đúng chặng, lúc ván bay không có chữ', async ({ page }, info) => {
  const tai: string[] = []; page.on('request', (r) => { if (/\/media\/van-phong-3d.*\.mp4/.test(r.url())) tai.push(new URL(r.url()).pathname); });
  await page.goto('/');
  const den = (q: number) => page.evaluate((q) => { const k = document.querySelector<HTMLElement>('[data-bayqua]')!; const r = k.getBoundingClientRect(); window.scrollTo(0, r.top + scrollY + q * (r.height - Math.min(innerHeight, 1000))); }, q);
  const on = page.locator('[data-bayqua] .bq-cap.on h2');
  for (const [q, chu] of [[0.1, 'Bắt đầu từ một bản vẽ'], [0.52, 'Bếp mẫu mở ra, sờ thử'], [0.98, 'Hẹn gặp anh chị ở WOTU'], [0.36, 'Ngồi xuống xem bản vẽ cùng nhau']] as const) { await den(q); await expect(on).toHaveText(chu); }
  await den(0.83); await expect(on).toHaveCount(0);
  await expect.poll(() => tai).toEqual([info.project.name === 'mobile' ? '/media/van-phong-3d-m.mp4' : '/media/van-phong-3d.mp4']);
});

test('trang Về WOTU: phim quay thật chỉ tải khi bấm', async ({ page }) => {
  await page.goto('/studio/');
  const v = page.locator('[data-vp] video'), nut = page.locator('[data-vp-nut]');
  await nut.scrollIntoViewIfNeeded(); await expect(v).toBeHidden(); expect(await v.getAttribute('src')).toBeNull();
  await nut.click(); await expect(v).toBeVisible({ timeout: 15000 }); await expect(v).toHaveAttribute('src', /^blob:/);
});

test('phim văn phòng 3D: giảm chuyển động thì hiện đủ chú thích, không tải phim', async ({ browser, baseURL }) => {
  const c = await browser.newContext({ reducedMotion: 'reduce', baseURL }), page = await c.newPage(); let tai = 0;
  page.on('request', (r) => { if (/van-phong-3d.*\.mp4/.test(r.url())) tai++; });
  await page.goto('/'); await page.locator('[data-bayqua]').scrollIntoViewIfNeeded();
  const cap = page.locator('[data-bayqua] .bq-cap'); await expect(cap).toHaveCount(5);
  for (let i = 0; i < 5; i++) await expect(cap.nth(i)).toHaveCSS('opacity', '1');
  await page.waitForTimeout(500); expect(tai).toBe(0); await c.close();
});
