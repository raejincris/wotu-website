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
