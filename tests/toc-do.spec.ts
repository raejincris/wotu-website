import { test, expect } from '@playwright/test';

// Ba thứ từng chen vào trước ảnh đầu trang (sửa 26/12/2026). Hỏng lại thì trang chủ trên điện thoại chậm thêm khoảng 1 giây.
test.describe('trang chủ không tải thừa lúc mới mở', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('không tải phông latin-ext; thống kê chờ trang tải xong; tranh bước 2 đến 5 chờ cuộn gần tới', async ({ page }) => {
    const tai: string[] = [];
    let xong = false, demSom = false, dem = 0;
    page.on('load', () => { xong = true; });
    page.on('request', (r) => tai.push(r.url()));
    await page.route(/posthog\.com/, (r) => { dem++; if (!xong) demSom = true; return r.abort(); });
    await page.goto('/');
    await expect.poll(() => dem, { timeout: 15_000 }).toBeGreaterThan(0); // vẫn đếm khách
    expect(demSom, 'PostHog nạp trước khi trang tải xong').toBe(false);
    expect(tai.filter((u) => /latin-ext\.woff2/.test(u))).toEqual([]);
    expect(tai.filter((u) => /\/buoc\/giay-[2-5]/.test(u))).toEqual([]);

    // Cuộn tới bước 4: ảnh đã tải và đang hiện.
    await page.evaluate(() => { const s = document.querySelector<HTMLElement>('[data-story]')!, r = s.getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY - innerHeight * 0.5, behavior: 'instant' }); });
    await expect(page.locator('[data-story]')).toHaveClass(/is-gan/);
    await page.evaluate(() => { const s = document.querySelector<HTMLElement>('[data-story]')!, r = s.getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY + 0.7 * (r.height - innerHeight), behavior: 'instant' }); });
    const anh = page.locator('[data-step].is-on img');
    await expect(page.locator('[data-step].is-on h3')).toHaveText(await page.locator('[data-step] h3').nth(3).innerText());
    await expect(anh).toBeVisible();
    await expect.poll(() => anh.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
  });
});

test('giảm chuyển động: đủ 5 tranh các bước', async ({ browser, baseURL }) => {
  const c = await browser.newContext({ reducedMotion: 'reduce', baseURL }), page = await c.newPage();
  await page.goto('/');
  const anh = page.locator('[data-step] img');
  await expect(anh).toHaveCount(5);
  for (let i = 0; i < 5; i++) { await anh.nth(i).scrollIntoViewIfNeeded(); await expect(anh.nth(i)).toBeVisible(); }
  await c.close();
});
