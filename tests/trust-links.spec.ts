import { test, expect } from '@playwright/test';

// Chốt chặn cho 3 lỗi đã gặp trên bản live 12/12/2026:
//  1. Link nội bộ thiếu `/` cuối → Cloudflare trả 307, Google tách thành 2 URL.
//  2. Số đánh giá không có nguồn được khai vào schema Product.
//  3. Bóng của ngăn giỏ hàng lọt vào mép phải khi đang đóng.

const PAGES = [
  '/', '/san-pham/', '/san-pham/ban-dieu/', '/san-pham/sofa-may/', '/combo/to-am/',
  '/noi-that-quy-nhon/', '/bao-gia/', '/dieu-khoan/', '/studio/', '/studio/projects/',
  '/studio/projects/can-ho-flc-quy-nhon/',
  '/studio/blog/', '/studio/blog/noi-that-tron-goi-quy-nhon-gom-nhung-gi/',
  '/studio/dich-vu/', '/studio/dich-vu/tu-bep-quy-nhon/', '/studio/dich-vu/thi-cong-noi-that/',
];

test.describe('Link nội bộ có `/` cuối', () => {
  for (const path of PAGES) {
    test(path, async ({ request }) => {
      const html = await (await request.get(path)).text();
      const bad = [...html.matchAll(/<a\b[^>]*href=["'](\/[^"'#?]*)/g)]
        .map((m) => m[1])
        .filter((h) => !h.endsWith('/') && !h.split('/').pop()!.includes('.'));
      expect(bad).toEqual([]);
    });
  }
});

test.describe('Không khai đánh giá chưa xác minh', () => {
  for (const path of ['/san-pham/ban-dieu/', '/san-pham/sofa-may/', '/combo/to-am/']) {
    test(`${path} — schema Product không có aggregateRating`, async ({ request }) => {
      const html = await (await request.get(path)).text();
      const products = [...html.matchAll(/ld\+json"[^>]*>(.*?)<\/script>/gs)]
        .map((m) => JSON.parse(m[1]))
        .filter((s) => s['@type'] === 'Product');
      expect(products).toHaveLength(1);
      expect(products[0].aggregateRating).toBeUndefined();
      expect(html).not.toMatch(/\d+ đánh giá/);
    });
  }
});

test('Giỏ hàng đóng: không đổ bóng, không nhận focus; mở ra thì hiện', async ({ page }) => {
  await page.goto('/san-pham/');
  const drawer = page.locator('.cart-drawer');
  const panel = page.locator('.cart-panel');
  await expect(panel).toHaveCSS('box-shadow', 'none');
  await expect(drawer).toHaveCSS('visibility', 'hidden');
  await page.evaluate(() => (window as any).__wotuOpenCart());
  await expect(drawer).toHaveCSS('visibility', 'visible');
  await expect(panel).not.toHaveCSS('box-shadow', 'none');
});

// Gỡ 13/12/2026 theo yêu cầu anh Cris: số 4,9★/184 và lời khách không có nguồn.
// Test này fail = nội dung cũ bị đưa lại (vd đăng nháp Admin cũ), kiểm tra git log trước khi sửa test.
for (const path of ['/', '/studio/', '/noi-that-quy-nhon/', '/san-pham/', '/combo/to-am/']) {
  test(`${path} — không còn số 4,9★/184 và lời khách không nguồn`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    expect(html).not.toMatch(/184 đánh giá|4[.,]9 ?★|4[.,]9\/5/);
    expect(html).not.toMatch(/Nguyễn Hà My|Trần Quốc Trung|Lê Phương Linh|NGUYỄN ANH M\./);
  });
}
