import { test, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';

// Báo giá nhanh (15/12/2026): bảng giá tự lập theo phòng, số lấy từ app, giá công bố lấy từ nhom.yml.
const U = '/bao-gia-nhanh/';
const mo = async (page: Page, hash = '') => {
  await page.goto(U + hash);
  await expect(page.locator('[data-bang][data-san="1"]')).toBeAttached();
};
const trieu = (s: string | null) => Number((s ?? '').replace(/[^\d,]/g, '').replace(',', '.'));
const tong = (page: Page) => page.locator('[data-bg-tong2]').textContent().then(trieu);

test('tổng = tổng các phòng = tổng các món đang hiện', async ({ page }) => {
  await mo(page);
  const mon = (await page.locator('.bg-mon [data-tien]').allTextContents()).map(trieu).reduce((a, b) => a + b, 0);
  const phong = (await page.locator('[data-ptien]').allTextContents()).map(trieu).reduce((a, b) => a + b, 0);
  expect(await tong(page)).toBeCloseTo(phong, 5);
  expect(phong).toBeCloseTo(mon, 5);
});

test('bếp 4m khớp giá công bố ở trang tủ bếp: trên 8,6, dưới 9,4, đá 8,4; kéo dài 5m thì đổi theo', async ({ page }) => {
  await mo(page);
  const tien = page.locator('.bg-mon[data-p="0"] [data-tien]');
  await expect(tien.nth(0)).toHaveText('8,6 triệu');
  await expect(tien.nth(1)).toHaveText('9,4 triệu');
  await expect(tien.nth(2)).toHaveText('8,4 triệu');
  await page.locator('[data-f="dai"]').fill('5');
  await expect(tien.nth(1)).toHaveText('11,8 triệu');
  await expect(page.locator('.bg-mon[data-p="0"] [data-f="a"]').nth(1)).toHaveValue('5');
});

test('đổi vật liệu cả nhà, bỏ món, hoàn tác, thêm phòng', async ({ page }) => {
  await mo(page);
  const goc = await tong(page);
  await page.locator('.bg-muc [data-k="ply"]').click();
  const ply = await tong(page);
  expect(ply).toBeGreaterThan(goc);
  await expect(page.locator('.bg-muc [data-k="ply"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.bg-mon[data-p="0"] [data-act="bo"]').first().click();
  expect(await tong(page)).toBeLessThan(ply);
  await page.locator('[data-act="hoan"]').click();
  expect(await tong(page)).toBeCloseTo(ply, 5);
  await page.locator('[data-act="them-phong"][data-k="ngu"]').click();
  await expect(page.locator('.bg-phong')).toHaveCount(5);
  await expect(page.locator('.bg-pten').last()).toHaveText('Phòng ngủ 2');
});

test('ngân sách: vượt thì gợi ý cách giảm, bấm là bớt đúng số đó', async ({ page }) => {
  await mo(page);
  await page.locator('[data-bg-ns]').fill('60');
  const nut = page.locator('[data-act="goi"]').first();
  await expect(nut).toBeVisible();
  const bot = trieu(await nut.locator('b').textContent()), truoc = await tong(page);
  await nut.click();
  expect(await tong(page)).toBeCloseTo(truoc - bot, 5);
});

test('ô số: gõ dở hoặc quá lớn không làm hỏng bảng', async ({ page }) => {
  await mo(page);
  const o = page.locator('.bg-mon[data-p="0"] [data-f="a"]').first();
  const truoc = await tong(page);
  await o.fill('');
  expect(await tong(page)).toBe(truoc);
  await o.fill('999');
  await o.blur();
  await expect(o).toHaveValue('15');
});

test('sửa xong tải lại vẫn còn; đường dẫn chia sẻ mở đúng bảng; đường dẫn hỏng thì về mặc định', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await mo(page);
  const goc = await tong(page);
  await page.locator('[data-act="nha"][data-k="nha-pho"]').click();
  const pho = await tong(page);
  await page.reload();
  await expect(page.locator('[data-bang][data-san="1"]')).toBeAttached();
  expect(await tong(page)).toBeCloseTo(pho, 5);
  await page.locator('[data-act="chep"]').click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/\/bao-gia-nhanh\/#b=[\w.~-]+$/);
  const khac = await (await browser.newContext()).newPage();
  await mo(khac, new URL(link).hash);
  expect(await tong(khac)).toBeCloseTo(pho, 5);
  await khac.close();
  const hong = await (await browser.newContext()).newPage();
  await mo(hong, '#b=%E0%A4%A.<script>~xx_yy.1');
  expect(await tong(hong)).toBeCloseTo(goc, 5);
  await hong.close();
});

test('gửi bảng (mock): thư có đủ món, tổng, đường dẫn và dưới 3000 ký tự; sửa sau khi bấm gửi thì bảng kèm theo cũng đổi', async ({ page }) => {
  const sent: any[] = [];
  await page.route('https://api.web3forms.com/**', async (r) => { sent.push(r.request().postDataJSON()); await r.fulfill({ json: { success: true } }); });
  await page.route('https://app.wotu.vn/**', (r) => r.fulfill({ status: 204 }));
  await page.route('https://wotu-search-log.raejin-cris.workers.dev/**', (r) => r.fulfill({ status: 204 }));
  await page.route('https://challenges.cloudflare.com/**', (r) => r.abort());
  await mo(page);
  await page.locator('[data-act="nha"][data-k="nha-pho"]').click();
  for (const k of ['ngu', 'ngu', 'ngu-lon', 'phong-tho']) await page.locator(`[data-act="them-phong"][data-k="${k}"]`).click();
  await page.locator('[data-act="gui"]').click();
  const form = page.locator('#contact form[data-fb]');
  await expect(form.locator('[data-quote-topic-view]')).toContainText('bảng báo giá 10 phòng');
  await form.locator('.fb-need').first().click();
  await form.locator('[data-fb-next]').click();
  await page.locator('.bg-muc [data-k="ply"]').click(); // sửa khi form đang ở bước 2: không bị đẩy về bước 1
  await expect(form.locator('[data-fb-count]')).toHaveText('Bước 2 trên 3');
  const cuoi = await page.locator('[data-bg-tong2]').textContent();
  await form.locator('[data-fb-next]').click();
  await form.locator('[name="name"]').fill('Khách thử');
  await form.locator('[name="phone"]').fill('0900 000 000');
  await form.locator('button[type="submit"]').click();
  await expect(form).toHaveAttribute('data-sent', '1', { timeout: 10_000 });
  const m: string = sent[0].message;
  expect(m.length).toBeLessThan(2900);
  expect(m).toContain(`từ ${cuoi}`);
  expect(m).toContain('Tủ bếp trên, Plywood phủ melamine');
  expect(m).toMatch(/#b=[\w.~-]+$/);
});

test('trang không tràn ngang, mở mọi phòng', async ({ page }) => {
  await mo(page);
  await page.locator('[data-act="nha"][data-k="nha-pho"]').click();
  await page.evaluate(() => document.querySelectorAll<HTMLDetailsElement>('.bg-phong, .dg-mo').forEach((d) => { d.open = true; }));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('dữ liệu không lộ giá vốn, không có tên khách', () => {
  const s = readFileSync('src/data/bao-gia-nhanh.yml', 'utf8').replace(/^#.*$/gm, '');
  expect(s).not.toMatch(/gi[áa] v[ốo]n|costPrice|09\d{8}/i);
});

// Bài nhà phố chép số từng phòng từ bảng này. Fail = vừa đổi giá, sửa lại bảng và câu mở đầu trong bài.
test('bài nội thất nhà phố khớp bảng báo giá nhanh mặc định', async ({ page }) => {
  const bai = readFileSync('src/content/blog/noi-that-nha-pho-quy-nhon-chi-phi.md', 'utf8');
  await mo(page);
  await page.locator('[data-act="nha"][data-k="nha-pho"]').click();
  await expect(page.locator('[data-ptien]')).toHaveCount(6);
  for (const t of await page.locator('[data-ptien]').allTextContents()) expect(bai).toContain(`| ${trieu(t).toString().replace('.', ',')} triệu |`);
  expect(bai).toContain(`từ khoảng ${Math.round((await tong(page)) / 10) * 10} triệu**`);
  await page.locator('[data-act="muc"][data-k="ply"]').click();
  await expect.poll(() => tong(page).then((x) => bai.includes(`plywood thì từ khoảng ${Math.round(x / 10) * 10} triệu`))).toBe(true);
});

// Bài chung cư: bảng 1, 2, 3 phòng ngủ (có làm bếp, đã sẵn bếp), bảng từng phòng và mức plywood. Fail = vừa đổi giá, sửa lại bài.
test('bài nội thất chung cư khớp bảng báo giá nhanh mặc định', async ({ page }) => {
  const bai = readFileSync('src/content/blog/noi-that-chung-cu-quy-nhon-gia-bao-nhieu.md', 'utf8');
  const so = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');
  const ply: number[] = [];
  await mo(page);
  for (const n of [1, 2, 3]) {
    await page.locator(`[data-act="nha"][data-k="can-${n}"]`).click();
    await expect(page.locator('[data-ptien]')).toHaveCount(n + 2);
    await page.locator('[data-act="muc"][data-k="mel"]').click();
    const phong = (await page.locator('[data-ptien]').allTextContents()).map(trieu);
    const het = await tong(page);
    for (const p of phong) expect(bai).toContain(`| ${so(p)} triệu |`);
    expect(bai).toContain(`| ${n} phòng ngủ | ${so(het)} triệu | ${so(het - phong[0])} triệu |`);
    await page.locator('[data-act="muc"][data-k="ply"]').click();
    await expect.poll(() => tong(page)).toBeGreaterThan(het);
    ply.push(Math.round(await tong(page)));
  }
  expect(bai).toContain(`từ khoảng ${ply[0]} triệu cho 1 phòng ngủ, ${ply[1]} triệu cho 2 phòng ngủ, ${ply[2]} triệu cho 3 phòng ngủ`);
});

// Anh Cris chốt 15/12/2026: giá app làm chuẩn, cả site nói một giá. Giá đơn vị viết tay trong bài viết, trang dịch vụ, meta
// phải có trong nhom.yml hoặc bao-gia-nhanh.yml. Fail = vừa đổi giá ở file dữ liệu mà còn sót bài ghi giá cũ.
test('mọi giá viết tay trong nội dung đều khớp bảng giá', () => {
  const doc = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? doc(`${d}/${f.name}`) : /\.(md|yml)$/.test(f.name) ? [`${d}/${f.name}`] : []));
  const co = new Set<number>([150_000, 350_000, 200_000, 600_000]); // phí thiết kế 150 đến 350 nghìn/m², phí giao ngoài nội thành 200 đến 600 nghìn/chuyến
  for (const f of ['nhom', 'bao-gia-nhanh']) for (const m of readFileSync(`src/data/${f}.yml`, 'utf8').matchAll(/\b(?:tu|gia): (\d{5,})/g)) co.add(Number(m[1]));
  const sai: string[] = [];
  for (const f of [...doc('src/content'), ...doc('src/data'), 'public/llms.txt']) {
    readFileSync(f, 'utf8').split('\n').forEach((dong, i) => {
      if (/^\s*#/.test(dong) && f.endsWith('.yml')) return;
      for (const m of dong.matchAll(/(?<![\d.])(\d{1,3}(?:\.\d{3})+) ?đ/g)) { const n = Number(m[1].replace(/\./g, '')); if (!co.has(n)) sai.push(`${f}:${i + 1} ${m[0]}`); }
    });
  }
  expect(sai).toEqual([]);
});
