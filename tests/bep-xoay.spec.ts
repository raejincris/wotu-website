import { test, expect } from '@playwright/test';
// Trang thử màu tủ bếp: 3D chỉ tải khi bấm, đổi màu, link chia sẻ, gửi sang form.
const U = '/thu-mau-tu-bep/';
// Điện thoại có hình dính trên, thanh gọi dính dưới: đưa nút vào khoảng trống giữa rồi mới bấm, như ngón tay người thật.
const bam = async (page: import('@playwright/test').Page, s: string) => { await page.locator(s).evaluate((e) => e.scrollIntoView({ block: 'end', behavior: 'instant' })); await page.waitForTimeout(150); await page.locator(s).click(); };

test('mở trang không tải 3D, bấm mới tải, mở cánh và lên đèn được', async ({ page }) => {
  const tai: string[] = [], loi: string[] = [];
  page.on('request', (r) => { if (/sang-|dinh-|\/bep\./.test(r.url())) tai.push(r.url()); });
  page.on('pageerror', (e) => loi.push(e.message));
  await page.goto(U); await page.waitForLoadState('networkidle');
  expect(tai).toEqual([]);
  await page.locator('[data-bx-bat]').click();
  await expect(page.locator('[data-bx-khung].is-chay canvas')).toBeVisible({ timeout: 40_000 });
  await bam(page, '[data-bx-mo]');
  await expect(page.locator('[data-bx-mo]')).toHaveText('Đóng hết cánh');
  await bam(page, '[data-bx-toi]');
  await expect(page.locator('[data-bx-khung]')).toHaveClass(/is-toi/);
  await expect(page.locator('[data-bx-toi]')).toHaveAttribute('aria-pressed', 'true');
  expect(loi).toEqual([]);
});

test('link phối màu mở ra đúng màu, gửi sang form kèm đủ bốn phần', async ({ page }) => {
  await page.goto(`${U}#mau=332.2625.kem.42`);
  await expect(page.locator('#bx-p-duoi [data-bx-ten]')).toContainText('Gỗ óc chó');
  await expect(page.locator('[data-bx-phoi="1"]')).toHaveAttribute('aria-pressed', 'true');
  await bam(page, '[data-bx-gui]');
  const v = await page.locator('#lien-he [data-quote-topic]').inputValue();
  for (const s of ['Tủ dưới: Gỗ óc chó (mã 332)', 'Tủ trên: Be (mã 2625)', 'Mặt đá: Kem', 'Kính ốp: Xanh cốm nhạt (kính VP 42)', '#mau=332.2625.kem.42']) expect(v).toContain(s);
  await expect(page.locator('#lien-he [data-quote-topic-view]')).toContainText('phối màu tủ bếp');
});

test('không tràn ngang, link rác không làm hỏng trang', async ({ page }) => {
  await page.goto(`${U}#mau=xx.yy.zz.99`);
  await expect(page.locator('#bx-p-duoi [data-bx-ten]')).toContainText('Gỗ sồi sáng');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  for (const b of await page.locator('[data-bx-bang] button:visible').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(43.9);
});
