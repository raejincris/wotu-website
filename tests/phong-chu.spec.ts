import { test, expect, devices, type Browser, type BrowserContextOptions } from '@playwright/test';

// Giữ phông chữ nhẹ (26/12/2026). Trước đó mọi trang tải thừa 3 file latin-ext vì khai trùng ký tự tiếng Việt.
// Điện thoại dùng bản -dt, máy tính dùng bản gốc, không máy nào được tải cả hai.
const TRANG = ['/', '/noi-that-quy-nhon/', '/studio/dich-vu/tu-bep-quy-nhon/', '/bao-gia-nhanh/'];

async function phongDaTai(browser: Browser, opts: BrowserContextOptions, url: string) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const files = new Set<string>();
  page.on('request', (r) => { if (r.url().includes('.woff2')) files.add(r.url().split('/').pop()!); });
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await ctx.close();
  return [...files];
}

test.describe('Phông chữ', () => {
  for (const url of TRANG) {
    test(`${url} không tải phông thừa`, async ({ browser, baseURL }) => {
      const dt = await phongDaTai(browser, { ...devices['Pixel 7'], baseURL }, url);
      const pc = await phongDaTai(browser, { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, baseURL }, url);
      const bv = (l: string[]) => l.filter((f) => f.startsWith('bevietnam'));
      expect(bv(dt).length).toBeGreaterThan(0);
      expect(bv(pc).length).toBeGreaterThan(0);
      expect(bv(dt).filter((f) => !f.endsWith('-dt.woff2')), 'điện thoại chỉ tải bản -dt').toEqual([]);
      expect(pc.filter((f) => f.endsWith('-dt.woff2')), 'máy tính không tải bản -dt').toEqual([]);
      for (const l of [dt, pc]) {
        expect(l.filter((f) => /latin-ext|inter-|jetbrains-/.test(f)), 'phông thừa').toEqual([]);
        expect(l.filter((f) => /^cormorant-(normal|italic)-(vn|latin)/.test(f)), 'Cormorant phải là file tĩnh 500/600').toEqual([]);
      }
    });
  }
});
