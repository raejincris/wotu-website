import { test, expect } from '@playwright/test';
// Ba trang thử màu 3D: 3D chỉ tải khi bấm, đổi màu, link chia sẻ, gửi sang form.
// Điện thoại có hình dính trên, thanh gọi dính dưới: đưa nút vào khoảng trống giữa rồi mới bấm, như ngón tay người thật.
const bam = async (page: import('@playwright/test').Page, s: string) => { await page.locator(s).evaluate((e) => e.scrollIntoView({ block: 'end', behavior: 'instant' })); await page.waitForTimeout(150); await page.locator(s).click(); };

const TRANG = [
  { u: '/thu-mau-tu-bep/', dong: 'Đóng hết cánh', link: '332.2625.kem.42', dau: 'duoi', dauTen: 'Gỗ óc chó', macDinh: 'Gỗ sồi sáng', tom: 'phối màu tủ bếp', gui: ['Tủ dưới: Gỗ óc chó (mã 332)', 'Tủ trên: Be (mã 2625)', 'Mặt đá: Kem', 'Kính ốp: Xanh cốm nhạt (kính VP 42)'] },
  { u: '/thu-mau-phong-ngu/', dong: 'Đóng hết tủ', link: '332.2625.332.cat', dau: 'tu', dauTen: 'Gỗ óc chó', macDinh: 'Gỗ sồi sáng', tom: 'phối màu phòng ngủ', gui: ['Tủ áo: Gỗ óc chó (mã 332)', 'Ốp tường: Be (mã 2625)', 'Giường: Gỗ óc chó (mã 332)', 'Vải bọc: Nâu cát'] },
  { u: '/thu-mau-phong-khach/', dong: 'Đóng hết tủ', link: '411.2625.411.cat', dau: 'ke', dauTen: 'Gỗ sồi sáng', macDinh: 'Gỗ óc chó', tom: 'phối màu phòng khách', gui: ['Kệ TV: Gỗ sồi sáng (mã 411)', 'Mảng ốp: Be (mã 2625)', 'Tủ kệ: Gỗ sồi sáng (mã 411)', 'Sofa: Nâu cát'] },
];

for (const t of TRANG) test.describe(t.u, () => {
  test('mở trang không tải 3D, bấm mới tải, mở cánh và lên đèn được', async ({ page }) => {
    const tai: string[] = [], loi: string[] = [];
    page.on('request', (r) => { if (/sang-|dinh-|\/hien\./.test(r.url())) tai.push(r.url()); });
    page.on('pageerror', (e) => loi.push(e.message));
    page.on('response', (r) => { if (r.url().includes('/bep3d/') && r.status() >= 400) loi.push(`${r.status()} ${r.url()}`); });
    page.on('console', (m) => { if (m.text().includes('không khớp hình')) loi.push(m.text()); });
    await page.goto(t.u); await page.waitForLoadState('networkidle');
    expect(tai).toEqual([]);
    await page.locator('[data-bx-bat]').click();
    await expect(page.locator('[data-bx-khung].is-chay canvas')).toBeVisible({ timeout: 40_000 });
    expect(tai.length).toBeGreaterThan(4);
    await bam(page, '[data-bx-mo]');
    await expect(page.locator('[data-bx-mo]')).toHaveText(t.dong);
    await bam(page, '[data-bx-toi]');
    await expect(page.locator('[data-bx-khung]')).toHaveClass(/is-toi/);
    await expect(page.locator('[data-bx-toi]')).toHaveAttribute('aria-pressed', 'true');
    expect(loi).toEqual([]);
  });

  test('link phối màu mở ra đúng màu, gửi sang form kèm đủ bốn phần', async ({ page }) => {
    await page.goto(`${t.u}#mau=${t.link}`);
    await expect(page.locator(`#bx-p-${t.dau} [data-bx-ten]`)).toContainText(t.dauTen);
    await expect(page.locator('[data-bx-phoi="1"]')).toHaveAttribute('aria-pressed', 'true');
    await bam(page, '[data-bx-gui]');
    const v = await page.locator('#lien-he [data-quote-topic]').inputValue();
    for (const s of [...t.gui, `#mau=${t.link}`]) expect(v).toContain(s);
    await expect(page.locator('#lien-he [data-quote-topic-view]')).toContainText(t.tom);
  });

  test('lưu ảnh phối màu ra file đúng cỡ, đếm đúng màu khách dừng lại và không kèm thông tin riêng', async ({ page }) => {
    await page.addInitScript(() => { (window as any).sk = []; Object.defineProperty(window, 'posthog', { get: () => ({ capture: (a: string, b: object) => (window as any).sk.push([a, b]), init() {}, __SV: 1 }), set() {} }); });
    await page.goto(t.u);
    // lướt nhanh qua một màu rồi dừng ở màu khác: chỉ đếm màu dừng lại
    await page.locator(`#bx-p-${t.dau}`).evaluate((e) => ['2605', '2615'].forEach((m) => e.querySelector<HTMLElement>(`[data-bx-mau="${m}"]`)!.click()));
    await page.waitForTimeout(1700);
    await bam(page, '[data-bx-luu]'); // 3D chưa mở thì tự mở
    const hop = page.locator('[data-bx-hop]'); await expect(hop).toBeVisible({ timeout: 45_000 });
    const anh = hop.locator('[data-bx-hop-anh]'); await expect(anh).toHaveAttribute('alt', /mã|gỗ|kem/i);
    expect(await anh.evaluate(async (i: HTMLImageElement) => { await i.decode(); return [i.naturalWidth, i.naturalHeight]; })).toEqual([1080, 1350]);
    // ảnh phải có hình phòng thật, không phải ô trống: nhiều sắc độ ở giữa ảnh
    expect(await anh.evaluate((i: HTMLImageElement) => { const c = document.createElement('canvas'); c.width = 60; c.height = 60; const x = c.getContext('2d')!; x.drawImage(i, 240, 300, 600, 600, 0, 0, 60, 60); const d = x.getImageData(0, 0, 60, 60).data, s = new Set<number>(); for (let k = 0; k < d.length; k += 4) s.add((d[k] >> 4) * 256 + (d[k + 1] >> 4) * 16 + (d[k + 2] >> 4)); return s.size; })).toBeGreaterThan(40);
    const tai = hop.locator('[data-bx-hop-tai]');
    if (await tai.isVisible()) { const [f] = await Promise.all([page.waitForEvent('download'), tai.click()]); expect(f.suggestedFilename()).toMatch(/^wotu-phoi-mau-[a-z-]+\.jpg$/); }
    else await expect(hop.locator('[data-bx-hop-gui]')).toBeVisible();
    expect(await hop.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    await hop.locator('[data-bx-hop-dong]').click(); await expect(hop).toBeHidden();
    const sk: [string, Record<string, string>][] = (await page.evaluate(() => (window as any).sk)).filter((s: [string]) => s[0].startsWith('phong3d_'));
    expect(sk.map((s) => s[0]).sort()).toEqual(['phong3d_luu_anh', 'phong3d_mau', 'phong3d_mo']);
    expect(sk.find((s) => s[0] === 'phong3d_mau')![1]).toMatchObject({ mau: 'Gỗ nâu xám', ma: '2615' });
    for (const [, d] of sk) for (const k of Object.keys(d)) expect(k).toMatch(/^(phong|phan|mau|ma|phoi|mau_[a-zA-Z]+)$/);
  });

  test('không tràn ngang, link rác không làm hỏng trang, chuyển phòng được', async ({ page }) => {
    await page.goto(`${t.u}#mau=xx.yy.zz.99`);
    await expect(page.locator(`#bx-p-${t.dau} [data-bx-ten]`)).toContainText(t.macDinh);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    for (const b of await page.locator('[data-bx-bang] button:visible').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(43.9);
    const nav = page.getByRole('navigation', { name: 'Chọn phòng' });
    await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', t.u);
    expect(await nav.locator('a').evaluateAll((a) => a.map((x) => x.getAttribute('href')))).toEqual(TRANG.map((x) => x.u));
  });
});

test('giảm chuyển động: bấm lên đèn là căn phòng đổi sáng ngay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/thu-mau-tu-bep/'); await page.locator('[data-bx-bat]').click();
  await expect(page.locator('[data-bx-khung].is-chay canvas')).toBeVisible({ timeout: 40_000 });
  const den = () => page.evaluate(() => (document.querySelector('[data-bx]') as any).bep.thu.chung.uDen.value.x);
  const truoc = await den(); await bam(page, '[data-bx-toi]'); expect(await den()).toBeLessThan(truoc / 2);
});
