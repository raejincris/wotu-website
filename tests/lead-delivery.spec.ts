import { test, expect, type Page } from '@playwright/test';

// Sự cố 14/11 tới 13/12/2026: widget Turnstile chèn `cf-turnstile-response` vào form → web3forms
// trả 400 khi trường có mã (để trống thì thư vẫn tới). Test giả lập đúng hành vi đó.
const FAKE_TURNSTILE = `window.turnstile = {
  render(el, o) {
    if (o['response-field'] !== false) {            // hành vi mặc định của Cloudflare
      const i = document.createElement('input'); i.type = 'hidden'; i.name = o['response-field-name'] || 'cf-turnstile-response'; i.value = 'TOKEN'; el.append(i);
    }
    setTimeout(() => o.callback('TOKEN'), 50); return 'w1';
  }, reset() {}, remove() {} };`;

async function setup(page: Page) {
  const mail: any[] = [], app: any[] = [];
  await page.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: FAKE_TURNSTILE }));
  await page.route('https://api.web3forms.com/**', async (r) => {
    const b = r.request().postDataJSON(); mail.push(b);
    // Giống web3forms thật: trường captcha có giá trị là từ chối.
    await r.fulfill(b['cf-turnstile-response'] ? { status: 400, json: { success: false } } : { json: { success: true } });
  });
  await page.route('https://app.wotu.vn/**', async (r) => { app.push(JSON.parse(r.request().postData()!)); await r.fulfill({ status: 204 }); });
  await page.route('https://wotu-search-log.raejin-cris.workers.dev/**', (r) => r.fulfill({ status: 204 }));
  return { mail, app };
}

/** Trang chủ (12/2026): form 3 bước. Chọn nhu cầu → Tiếp tục → Tiếp tục → tên + số → gửi. */
async function toStep3(page: Page) {
  const form = page.locator('#contact form[data-fb]');
  await form.scrollIntoViewIfNeeded();
  await form.locator('.fb-need').first().click();
  await form.locator('[data-fb-next]').click();
  await expect(form.locator('[name="Khu vực"]')).toBeVisible();
  await form.locator('[data-fb-next]').click();
  await expect(form.locator('[name="name"]')).toBeVisible();
  return form;
}

test('/: form 3 bước tới được cả email lẫn app khi Turnstile đang bật', async ({ page }) => {
  const { mail, app } = await setup(page);
  await page.goto('/');
  const form = await toStep3(page);
  await form.locator('[name="name"]').fill('Thử tự động');
  await form.locator('[name="phone"]').fill('0900 000 000');
  await form.locator('button[type="submit"]').click();
  await expect(form).toHaveAttribute('data-sent', '1');
  await expect.poll(() => app.length).toBe(1);
  expect(mail).toHaveLength(1);
  expect(mail[0]).toMatchObject({ name: 'Thử tự động', phone: '0900 000 000', subject: '[WOTU] Yêu cầu báo giá từ trang chủ' });
  expect(mail[0].nhu_cau).toBeTruthy();
  expect(mail[0]).not.toHaveProperty('cf-turnstile-response');
  expect(app[0]).toMatchObject({ kind: 'lien_he', ts: 'TOKEN', phone: '0900 000 000' });
});

test('/: bảng ước tính và 2 ô bước 2 đi kèm thư lẫn app', async ({ page }) => {
  const { mail, app } = await setup(page);
  await page.goto('/');
  const gui = page.locator('#tinh-chi-phi a, #tinh-chi-phi button').filter({ hasText: 'Gửi bảng này' });
  await gui.scrollIntoViewIfNeeded();
  await gui.click();
  const form = page.locator('#contact form[data-fb]');
  await expect(form.locator('[data-quote-topic-view]')).toContainText('Ước tính 90 triệu');
  await form.locator('.fb-need').nth(1).click();
  await form.locator('[data-fb-next]').click();
  await form.locator('[name="Khu vực"]').fill('Phú Tài');
  await form.locator('[name="Diện tích (m²)"]').fill('70');
  await form.locator('[data-fb-next]').click();
  await form.locator('[name="name"]').fill('Thử tự động');
  await form.locator('[name="phone"]').fill('0900000000');
  await form.locator('button[type="submit"]').click();
  await expect(form).toHaveAttribute('data-sent', '1');
  expect(mail[0].message).toContain('Ước tính 90 triệu');
  expect(mail[0]).toMatchObject({ 'Khu vực': 'Phú Tài', 'Diện tích (m²)': '70' });
  await expect.poll(() => app.length).toBe(1);
  expect(app[0].message).toContain('Ước tính 90 triệu');
  expect(app[0].message).toContain('Khu vực: Phú Tài');
});

// Từ 14/12/2026 mọi trang con dùng chung form 3 bước của trang chủ (FormBuoc).
const QUOTE_PAGES = ['/san-pham/', '/san-pham/tu-quan-ao/', '/combo/', '/studio/', '/studio/dich-vu/tu-bep-quy-nhon/'];
for (const path of QUOTE_PAGES) {
  test(`${path}: yêu cầu báo giá tới được cả email lẫn app khi Turnstile đang bật`, async ({ page }) => {
    const { mail, app } = await setup(page);
    await page.goto(path);
    const form = await toStep3(page);
    await form.locator('[name="name"]').fill('Thử tự động');
    await form.locator('[name="phone"]').fill('0900 000 000');
    await form.locator('button[type="submit"]').click();
    await expect(form).toHaveAttribute('data-sent', '1');
    await expect.poll(() => app.length).toBe(1);
    expect(mail).toHaveLength(1);
    expect(mail[0]).toMatchObject({ name: 'Thử tự động', phone: '0900 000 000' });
    expect(mail[0]).not.toHaveProperty('cf-turnstile-response');
    expect(app[0]).toMatchObject({ kind: 'lien_he', ts: 'TOKEN', phone: '0900 000 000' });
  });
}

test('số điện thoại: khớp quy tắc của app (đủ 10 số, nhận +84), sai thì báo ngay và không gửi', async ({ page }) => {
  const { mail } = await setup(page);
  await page.goto('/');
  await toStep3(page);
  const phone = page.locator('#contact [name="phone"]');
  for (const [v, ok] of [['0933774708', true], ['0933 774 708', true], ['0933.774.708', true], ['+84 933 774 708', true], ['84933774708', true], ['093377470', false], ['123456789', false], ['09337747080', false]] as const) {
    await phone.fill(v);
    expect(await phone.evaluate((e: HTMLInputElement) => e.checkValidity()), v).toBe(ok);
  }
  await page.locator('#contact [name="name"]').fill('Thử');
  await phone.fill('093377470');
  await page.locator('#contact button[type="submit"]').click();
  expect(await phone.evaluate((e: HTMLInputElement) => e.validationMessage)).toContain('đủ 10 số');
  expect(mail).toHaveLength(0);
});

test('điện thoại: thanh liên hệ ẩn khi form trên màn hình, kể cả lúc rời ô nhập', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  for (const [path, sel, f] of [['/san-pham/ke-tv/', '#contact form[data-fb]', '.fb-need'], ['/studio/', '#contact form[data-fb]', '.fb-need'], ['/tuyen-dung/', 'form[data-apply-form]', '[name="name"]']] as const) {
    await page.goto(path);
    const bar = page.locator('.cbar');
    await expect(bar).toBeVisible();
    await page.locator(`${sel} ${f}`).first().focus();
    await expect(bar).toBeHidden();
    await page.locator(`${sel} ${f}`).first().blur();
    await page.waitForTimeout(300);
    await expect(bar).toBeHidden();
  }
});

test('khách chưa tích ô xác minh mà đóng trang ngay: app vẫn nhận được, không kèm mã', async ({ page }) => {
  const { mail, app } = await setup(page);
  // Turnstile chờ khách tích ô, không bao giờ trả mã.
  await page.route('https://challenges.cloudflare.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.turnstile = { render: () => 'w1', reset() {}, remove() {} };` }));
  await page.goto('/');
  const form = await toStep3(page);
  await form.locator('[name="name"]').fill('Thử tự động');
  await form.locator('[name="phone"]').fill('0900000000');
  await form.locator('button[type="submit"]').click();
  await expect(form).toHaveAttribute('data-sent', '1');
  expect(mail).toHaveLength(1);
  expect(app).toHaveLength(0);
  await page.goto('/san-pham/');
  await expect.poll(() => app.length).toBe(1);
  expect(app[0]).toMatchObject({ phone: '0900000000', ts: '' });
});
