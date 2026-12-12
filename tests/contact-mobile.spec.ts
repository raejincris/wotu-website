import { test, expect } from '@playwright/test';

// ---- Đếm lượt liên hệ (src/lib/contact-track.ts) ----
test.describe('Đếm lượt liên hệ', () => {
  async function capture(page: import('@playwright/test').Page) {
    // Ghi lại beacon thay vì gửi thật, và không cho link rời trang.
    await page.addInitScript(() => {
      (window as any).__ev = [];
      navigator.sendBeacon = (url, body) => { (window as any).__ev.push([String(url), String(body)]); return true; };
      document.addEventListener('click', (e) => { if ((e.target as Element).closest?.('a')) e.preventDefault(); });
    });
  }

  test('bấm gọi và Zalo: gửi đúng loại + trang, mỗi loại 1 lần, không kèm số điện thoại', async ({ page }) => {
    await capture(page);
    await page.goto('/san-pham/ban-dieu/');
    await page.locator('a[href*="zalo.me"]').first().dispatchEvent('click');
    await page.locator('a[href*="zalo.me"]').first().dispatchEvent('click');
    await page.locator('a[href^="tel:"]').first().dispatchEvent('click');
    const ev: [string, string][] = await page.evaluate(() => (window as any).__ev);
    expect(ev.map(([, b]) => JSON.parse(b))).toEqual([
      { e: 'zalo', p: '/san-pham/ban-dieu/' },
      { e: 'tel', p: '/san-pham/ban-dieu/' },
    ]);
    expect(ev.every(([u]) => u.endsWith('/event'))).toBe(true);
  });

  test('chạy cả ở nhánh Studio; link thường không bị đếm', async ({ page }) => {
    await capture(page);
    await page.goto('/studio/dich-vu/tu-bep-quy-nhon/');
    await page.locator('a[href="/studio/blog/"]').first().dispatchEvent('click');
    await page.locator('a[href^="tel:"]').first().dispatchEvent('click');
    const ev: [string, string][] = await page.evaluate(() => (window as any).__ev);
    expect(ev.map(([, b]) => JSON.parse(b).e)).toEqual(['tel']);
  });
});

// ---- Lề điện thoại: `padding: X 0` trong trang từng xoá lề của .container (29 trang) ----
test.describe('Điện thoại 375px: chữ không sát mép trái', () => {
  test.use({ viewport: { width: 375, height: 812 } });
  for (const path of ['/san-pham/', '/san-pham/ban-dieu/', '/san-pham/sofa-may/', '/combo/', '/combo/to-am/', '/combo/an-cu/', '/phong-mau/', '/phong-mau/to-am/', '/tim-kiem/', '/yeu-thich/']) {
    test(path, async ({ page }) => {
      await page.goto(path);
      const left = await page.evaluate(() =>
        [...document.querySelectorAll('h1, .crumb a:first-child')].map((e) => {
          const s = getComputedStyle(e);
          return Math.round(e.getBoundingClientRect().left + parseFloat(s.paddingLeft));
        }));
      expect(left.length).toBeGreaterThan(0);
      for (const x of left) expect(x).toBeGreaterThanOrEqual(16);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    });
  }
});

test('Tiêu đề bài viết trên Google không quá 65 ký tự', async ({ request }) => {
  const xml = await (await request.get('/sitemap-0.xml')).text();
  const posts = [...xml.matchAll(/<loc>https:\/\/www\.wotu\.vn(\/studio\/blog\/[^<]+)/g)].map((m) => m[1]);
  expect(posts.length).toBeGreaterThan(10);
  const long: string[] = [];
  for (const p of posts) {
    const t = (await (await request.get(p)).text()).match(/<title>([^<]*)/)![1].replace(/&[a-z#0-9]+;/g, '"');
    if ([...t].length > 65) long.push(`${[...t].length} ${p}`);
  }
  expect(long).toEqual([]);
});
