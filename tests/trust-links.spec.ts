import { test, expect } from '@playwright/test';

// Chốt chặn cho 2 lỗi đã gặp trên bản live 12/12/2026:
//  1. Link nội bộ thiếu `/` cuối → Cloudflare trả 307, Google tách thành 2 URL.
//  2. Số đánh giá không có nguồn được khai vào schema Product.

const PAGES = [
  '/', '/san-pham/', '/san-pham/tu-quan-ao/', '/san-pham/tu-bep/', '/combo/', '/bao-gia-nhanh/',
  '/noi-that-quy-nhon/', '/bao-gia/', '/dieu-khoan/', '/studio/', '/studio/projects/',
  '/studio/projects/can-ho-flc-quy-nhon/', '/studio/projects/noi-that-trang-nau-quy-nhon/', '/studio/projects/shop-thoi-trang-song-cau/',
  '/studio/blog/', '/studio/blog/noi-that-tron-goi-quy-nhon-gom-nhung-gi/',
  '/studio/dich-vu/', '/studio/dich-vu/tu-bep-quy-nhon/', '/studio/dich-vu/thiet-ke-noi-that/', '/studio/dich-vu/noi-that-chung-cu-quy-nhon/', '/studio/dich-vu/thi-cong-noi-that/',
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

test('Không trang nào khai aggregateRating hay Product (đồ đóng theo số đo, không có đánh giá xác minh)', async ({ request }) => {
  for (const path of PAGES) {
    const html = await (await request.get(path)).text();
    expect(html, path).not.toContain('aggregateRating');
    expect(html, path).not.toContain('"@type":"Product"');
  }
});

// Gỡ 13/12/2026 theo yêu cầu anh Cris: số 4,9★/184 và lời khách không có nguồn.
// Test này fail = nội dung cũ bị đưa lại (vd đăng nháp Admin cũ), kiểm tra git log trước khi sửa test.
for (const path of ['/', '/studio/', '/noi-that-quy-nhon/', '/san-pham/', '/combo/']) {
  test(`${path} — không còn số 4,9★/184 và lời khách không nguồn`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    expect(html).not.toMatch(/184 đánh giá|4[.,]9 ?★|4[.,]9\/5/);
    expect(html).not.toMatch(/Nguyễn Hà My|Trần Quốc Trung|Lê Phương Linh|NGUYỄN ANH M\./);
  });
}

// Anh Cris chốt 13/12/2026: 500+ tổ ấm, giao lắp miễn phí CHỈ trong nội thành Quy Nhơn, bảo hành khung 2 năm.
for (const path of ['/', '/studio/', '/noi-that-quy-nhon/', '/bao-gia/', '/giao-hang-lap-dat/', '/dieu-khoan/', '/cau-hoi-thuong-gap/', '/studio/dich-vu/tu-bep-quy-nhon/', '/studio/dich-vu/thi-cong-noi-that/']) {
  test(`${path} — phí giao, số công trình, bảo hành nói một giọng`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    expect(html).not.toMatch(/20 ?km|160\+|trọn đời|miễn phí[^.<]{0,25}Gia Lai/i);
  });
}
