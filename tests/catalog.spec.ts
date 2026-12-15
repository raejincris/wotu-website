import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, existsSync } from 'node:fs';

// Danh mục mới (13/12/2026): nhóm + mẫu thật, ước tính giá, form báo giá, chuyển hướng URL cũ.
const NHOM = ['tu-quan-ao', 'tu-bep', 'giuong', 'op-tuong-vach', 'ke-tv', 'ban-trang-diem', 'tu-lavabo', 'tu-cau-thang'];
const MAU = readdirSync('src/content/mau').filter((f) => f.endsWith('.md'));

test('/san-pham/: đủ 8 nhóm, mỗi nhóm có trang và ít nhất 2 mẫu có ảnh', async ({ request }) => {
  const index = await (await request.get('/san-pham/')).text();
  for (const s of NHOM) {
    expect(index).toContain(`href="/san-pham/${s}/"`);
    const html = await (await request.get(`/san-pham/${s}/`)).text();
    expect((html.match(/class="mau"/g) ?? []).length, s).toBeGreaterThanOrEqual(2);
  }
});

test('mọi mẫu: ảnh có thật trong /uploads/, đúng nhóm, công trình (nếu có) đang hiện trên web', async ({ request }) => {
  for (const f of MAU) {
    const t = readFileSync(`src/content/mau/${f}`, 'utf8');
    const get = (k: string) => t.match(new RegExp(`^${k}: "?([^"\\n]+)"?$`, 'm'))?.[1] ?? '';
    expect(existsSync(`public${get('anh')}`), f).toBe(true);
    expect(NHOM, f).toContain(get('nhom'));
    if (get('congTrinh')) expect((await request.get(`/studio/projects/${get('congTrinh')}/`)).status(), f).toBe(200);
  }
});

test('ước tính tủ áo: 2,4 × 2,7m MDF = 12,6 triệu; đổi kích thước và vật liệu thì đổi theo', async ({ page }) => {
  await page.goto('/san-pham/tu-quan-ao/');
  const out = page.locator('[data-est-out]');
  await expect(out).toHaveText('Từ 12,6 triệu');
  await page.locator('input[name="ngang"]').fill('3');
  await page.locator('input[name="cao"]').fill('2.8');
  await expect(out).toHaveText('Từ 16,4 triệu');          // 8,4m² × 1.950.000
  await page.getByText('Plywood phủ melamine').last().click();
  await expect(out).toHaveText('Từ 22,3 triệu');          // 8,4m² × 2.650.000
});

test('ước tính tủ bếp 4m: trên + dưới + đá = 25,6 triệu; bỏ đá còn 17,2', async ({ page }) => {
  await page.goto('/san-pham/tu-bep/');
  await expect(page.locator('[data-est-out]')).toHaveText('Từ 25,6 triệu');
  await page.locator('.est').getByText('Mặt đá bếp').click();
  await expect(page.locator('[data-est-out]')).toHaveText('Từ 17,2 triệu');
});

test('"Báo giá mẫu này" điền sẵn tên mẫu vào form; gửi (mock) → báo đã nhận, kèm mẫu', async ({ page }) => {
  const sent: any[] = [];
  await page.route('https://api.web3forms.com/**', async (r) => { sent.push(r.request().postDataJSON()); await r.fulfill({ json: { success: true } }); });
  await page.route('https://app.wotu.vn/**', (r) => r.fulfill({ status: 204 }));
  await page.route('https://wotu-search-log.raejin-cris.workers.dev/**', (r) => r.fulfill({ status: 204 }));
  await page.route('https://challenges.cloudflare.com/**', (r) => r.abort());
  await page.goto('/san-pham/ke-tv/');
  await page.locator('[data-pick="Kệ treo vân gỗ trên kính xanh"]').click();
  // Form 3 bước dùng chung (14/12/2026): chủ đề hiện ở dòng "Đã kèm", đi 3 bước rồi gửi.
  const form = page.locator('#contact form[data-fb]');
  await expect(form.locator('[data-quote-topic-view]')).toContainText('Mẫu: Kệ treo vân gỗ trên kính xanh');
  await form.locator('.fb-need').first().click();
  await form.locator('[data-fb-next]').click();
  await form.locator('[data-fb-next]').click();
  await form.locator('[name="name"]').fill('Khách thử');
  await form.locator('[name="phone"]').fill('0900 000 000');
  await form.locator('button[type="submit"]').click();
  await expect(form).toHaveAttribute('data-sent', '1', { timeout: 10_000 });
  expect(sent).toHaveLength(1);
  expect(sent[0].message).toContain('Kệ treo vân gỗ trên kính xanh');
});

test('form trang chủ: thiếu nhu cầu thì không gửi', async ({ page }) => {
  let n = 0;
  await page.route('https://api.web3forms.com/**', (r) => { n++; return r.fulfill({ json: { success: true } }); });
  await page.goto('/');
  // Form 3 bước (12/2026): chưa chọn nhu cầu thì không qua được bước 1, không có gì gửi đi.
  const form = page.locator('#contact form[data-fb]');
  await form.scrollIntoViewIfNeeded();
  await form.locator('[data-fb-next]').click();
  await page.waitForTimeout(400);
  await expect(form.locator('[data-fb-err]')).toContainText('chọn nhu cầu');
  await expect(form.locator('[name="name"]')).toBeHidden();
  expect(n).toBe(0);
});

test('thanh Gọi · Zalo · Báo giá: hiện trên điện thoại ở cả hai nhánh, ẩn trên máy tính', async ({ page }) => {
  for (const path of ['/', '/studio/', '/studio/blog/', '/san-pham/tu-bep/']) {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(path);
    const bar = page.locator('.cbar');
    await expect(bar).toBeVisible();
    await expect(bar.locator('a[href^="tel:"]')).toBeVisible();
    await expect(bar.locator('a[href*="zalo.me"]')).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(bar).toBeHidden();
  }
});

test('/combo/: số trên biểu đồ khớp nhom.yml, có link tới nhóm', async ({ page }) => {
  await page.goto('/combo/');
  await expect(page.locator('.pc-row')).toHaveCount(3);
  await expect(page.locator('.pc-row').first()).toContainText('13 đến 34 triệu');
  await expect(page.locator('a[href="/san-pham/tu-bep/"]').first()).toBeAttached();
});

test('/tim-kiem/: gõ không dấu "tu ao" ra tủ quần áo; lọc theo nhóm', async ({ page }) => {
  await page.goto('/tim-kiem/?q=tu%20ao');
  await expect(page.locator('#ts-products .ts-card').first()).toContainText(/tủ/i);
  await page.goto('/tim-kiem/?cat=tu-bep');
  await expect(page.locator('#ts-products .ts-card')).toHaveCount(5); // 1 nhóm + 4 mẫu
});

test('_redirects: mọi URL sản phẩm, combo, phòng mẫu cũ đều có đích còn sống', async ({ request }) => {
  const rules = readFileSync('public/_redirects', 'utf8').split('\n').filter((l) => l.startsWith('/')).map((l) => l.split(/\s+/));
  const old = ['tu-moc', 'giuong-trang-non', 'giuong-vuon', 'ke-tv-an', 'ban-dieu', 'tu-chen-sum', 'ban-doan-vien', 'ban-doi', 'ban-tap-trung', 'ban-tra-nang-mai', 'den-trang', 'ghe-ru', 'ghe-sum-vay', 'ghe-tua', 'ke-cao', 'sofa-may', 'tham-soi'].map((s) => `/san-pham/${s}/`)
    .concat(['an-cu', 'an-yen', 'sum-vay', 'tap-trung', 'to-am', 'vuon-co-tich'].map((s) => `/combo/${s}/`), ['/phong-mau/', '/phong-mau/to-am/', '/yeu-thich/']);
  const live = NHOM.map((s) => `/san-pham/${s}/`).concat('/san-pham/', '/combo/');
  const hit = (u: string) => rules.find(([from]) => u.startsWith(from.replace('*', '')));
  for (const u of old) {
    const r = hit(u);
    expect(r, u).toBeTruthy();
    expect(r![2]).toBe('301');
    expect((await request.get(r![1])).status(), r![1]).toBe(200);
  }
  for (const u of live) expect(hit(u), `${u} không được dính rule`).toBeUndefined();
});

test('menu bám theo khi cuộn, kể cả trang page-builder', async ({ page }) => {
  // Trang chủ có menu riêng: ẩn khi cuộn xuống, hiện lại ngay khi cuộn lên (kiểm riêng bên dưới).
  await page.goto('/');
  await page.evaluate(() => scrollTo({ top: 3000, behavior: 'instant' }));
  await page.waitForTimeout(300);
  await page.mouse.wheel(0, -200);
  await expect.poll(() => page.locator('header.hn').evaluate((n) => Math.round(n.getBoundingClientRect().top))).toBe(0);
  expect(await page.evaluate(() => { scrollTo(200, scrollY); return scrollX; })).toBe(0);
  for (const path of ['/noi-that-quy-nhon/', '/bao-gia/', '/san-pham/tu-bep/']) {
    await page.goto(path);
    await page.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
    await page.waitForTimeout(200);
    expect(await page.locator('header.hn').evaluate((n) => Math.round(n.getBoundingClientRect().top)), path).toBe(0);
    expect(await page.evaluate(() => { scrollTo(200, scrollY); return scrollX; }), path).toBe(0);
  }
});

// UI/UX đợt 3 (13/12/2026): giá trước mẫu, thanh neo, gập sau 6 mẫu.
test.describe('Trang nhóm: giá trước, mẫu gập', () => {
  test('giá đứng trước mẫu, thanh neo có đủ mục', async ({ page }) => {
    await page.goto('/san-pham/tu-quan-ao/');
    const gia = await page.locator('#gia').boundingBox();
    const mau = await page.locator('#mau').boundingBox();
    expect(gia!.y).toBeLessThan(mau!.y);
    const hrefs = await page.locator('[data-anchor-nav] a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual(expect.arrayContaining(['#gia', '#mau', '#hoi', '#bao-gia']));
  });

  test('hiện 6 mẫu, "Xem thêm" mở hết', async ({ page }) => {
    await page.goto('/san-pham/tu-quan-ao/');
    const cards = page.locator('[data-more-grid] > .mau');
    const total = await cards.count();
    expect(total).toBeGreaterThan(6);
    await expect(cards.nth(5)).toBeVisible();
    await expect(cards.nth(6)).toBeHidden();
    await page.locator('[data-more]').click();
    await expect(cards.nth(total - 1)).toBeVisible();
    await expect(page.locator('[data-more]')).toBeHidden();
  });

  test('link thẳng tới mẫu đang gập (từ trang tìm kiếm) tự mở', async ({ page }) => {
    await page.goto('/san-pham/tu-quan-ao/');
    const lastId = await page.locator('[data-more-grid] > .mau').last().getAttribute('id');
    await page.goto(`/san-pham/tu-quan-ao/#${lastId}`);
    await expect(page.locator(`#${lastId}`)).toBeInViewport();
  });
});
