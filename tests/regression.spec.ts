/**
 * regression.spec.ts
 * QA tests cho WOTU website — sau tái cấu trúc shop homepage + studio subpath.
 * Run against local preview server (http://localhost:4321).
 * Uses `npm run preview` via playwright.config.ts webServer config.
 *
 * Routing mới:
 *   /              → Shop homepage (mới)
 *   /san-pham/     → Catalog sản phẩm
 *   /san-pham/<nhom>/ → Trang nhóm (xem catalog.spec.ts)
 *   /combo/         → Chi phí theo phòng
 *   /studio/       → Studio homepage (cũ, đã move)
 *   /studio/projects/ + /studio/projects/[slug]
 *   /studio/blog/  + /studio/blog/[slug]
 *   /bao-mat       → Chính sách bảo mật
 */
import { test, expect } from '@playwright/test';

// ---------------------------------------------------------------------------
// HELPER — clear localStorage trước mỗi test liên quan cart/favorites
// ---------------------------------------------------------------------------
async function clearStorage(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(() => {
    localStorage.removeItem('wotu-shop-cart-v1');
    localStorage.removeItem('wotu-shop-fav-v1');
  });
}

// ---------------------------------------------------------------------------
// 1. ROUTING — tất cả routes phải trả về 200
// ---------------------------------------------------------------------------
test.describe('1 · Routing — all routes return 200', () => {
  const routes = [
    '/',
    '/san-pham/',
    '/san-pham/tu-quan-ao/',
    '/san-pham/tu-bep/',
    '/combo/',
    '/tim-kiem/',
    '/studio/',
    '/studio/projects/',
    '/studio/projects/can-ho-flc-quy-nhon',
    '/studio/projects/can-ho-studio-tms-quy-nhon',
    '/studio/projects/nha-anh-phuc-phu-tai',
    '/studio/projects/noi-that-mau-be-quy-nhon',
    '/studio/projects/noi-that-trang-nau-quy-nhon',
    '/studio/dich-vu/thiet-ke-noi-that/',
    '/studio/dich-vu/noi-that-chung-cu-quy-nhon/',
    '/studio/dich-vu/thi-cong-noi-that/',
    '/studio/blog/',
    '/studio/blog/vat-lieu-gia-dep-theo-thoi-gian',
    '/studio/blog/anh-sang-truoc-do-noi-that',
    '/studio/blog/lam-noi-that-truoc-tet-2027',
    '/tuyen-dung/',
    '/bao-mat',
  ];

  for (const route of routes) {
    test(`GET ${route} returns 200`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
    });
  }
});

// ---------------------------------------------------------------------------
// 2. SHOP HOMEPAGE (/) — smoke tests
// ---------------------------------------------------------------------------
test.describe('2 · Shop homepage — smoke', () => {
  test('hero h1 nói đúng việc WOTU làm', async ({ page }) => {
    await page.goto('/');
    // Tiêu đề rút còn 2 dòng 13/12/2026, vẫn phải giữ cụm từ khoá "nội thất trọn gói ... Quy Nhơn".
    await expect(page.locator('h1').first()).toContainText('trọn gói');
    await expect(page.locator('h1').first()).toContainText('Quy Nhơn');
  });

  // Nav desktop: link chính top-level, link phụ gom vào dropdown "Thêm" (15/07 —
  // 9 link phẳng từng làm label bẻ 2 dòng đè logo).
  // Một menu cho cả site (13/12/2026): Nhật ký lên menu chính, "Về WOTU" = /studio/.
  const NAV_TOP = ['/studio/projects/', '/san-pham/', '/combo/', '/studio/dich-vu/', '/studio/blog/', '/studio/'];
  const NAV_MORE = ['/bao-gia/', '/noi-that-quy-nhon/'];

  test('Nav: link chính visible; link phụ trong dropdown "Thêm" (desktop) / attached (mobile)', async ({ page }, testInfo) => {
    await page.goto('/san-pham/');
    // Scope to the nav-links div to avoid matching the CTA "Đặt tư vấn" button.
    const navLinks = page.locator('.shop-nav-links');
    if (testInfo.project.name === 'desktop') {
      for (const href of NAV_TOP) {
        await expect(navLinks.locator(`a[href="${href}"]`)).toBeVisible();
      }
      // Link trong dropdown: attached khi đóng → visible sau khi mở.
      for (const href of NAV_MORE) {
        await expect(navLinks.locator(`.shop-nav-more a[href="${href}"]`)).toBeAttached();
      }
      await navLinks.locator('.shop-nav-more summary').click();
      for (const href of NAV_MORE) {
        await expect(navLinks.locator(`.shop-nav-more a[href="${href}"]`)).toBeVisible();
      }
    } else {
      // Mobile: .shop-nav-links CSS-hidden — chỉ cần attached.
      for (const href of [...NAV_TOP, ...NAV_MORE]) {
        await expect(navLinks.locator(`a[href="${href}"]`)).toBeAttached();
      }
    }
  });

  test('Nav dropdown "Thêm": Esc đóng + trả focus; click ngoài đóng (desktop)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'dropdown chỉ hiện trên desktop');
    await page.goto('/san-pham/');
    const more = page.locator('.shop-nav-more');
    const summary = more.locator('summary');
    await summary.click();
    await expect(more).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(more).not.toHaveAttribute('open', '');
    await expect(summary).toBeFocused();
    // Mở lại → click ra ngoài (giữa trang) → đóng.
    await summary.click();
    await expect(more).toHaveAttribute('open', '');
    await page.mouse.click(10, 300); // mép trái trang — chắc chắn không trúng link
    await expect(more).not.toHaveAttribute('open', '');
  });

  test('Nav drawer mobile: hamburger mở/đóng, đủ link, aria-expanded + focus', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'desktop', 'hamburger chỉ hiện ≤1100px');
    await page.goto('/san-pham/');
    const toggle = page.locator('.shop-nav-toggle');
    const drawer = page.locator('#wotu-shop-drawer');
    await expect(toggle).toBeVisible();
    await expect(drawer).toBeHidden();
    await toggle.click();
    await expect(drawer).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(drawer.locator('.shop-drawer-nav a')).toHaveCount(NAV_TOP.length + NAV_MORE.length);
    for (const href of [...NAV_TOP, ...NAV_MORE]) {
      await expect(drawer.locator(`a[href="${href}"]`)).toBeVisible();
    }
    await drawer.locator('.shop-drawer-close').click();
    await expect(drawer).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  });

  test('Nav mobile: không tràn ngang (scrollWidth ≤ clientWidth)', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'desktop', 'guard cho viewport hẹp');
    await page.goto('/san-pham/');
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('Nav search inline: mở thanh → gõ "tu ao" → ra kết quả Pagefind; Esc đóng', async ({ page }) => {
    await page.goto('/san-pham/');
    const wrap = page.locator('[data-shop-search]');
    const input = wrap.locator('.shop-search-input');
    const panel = wrap.locator('.shop-search-panel');
    // Mở: click nút search → KHÔNG điều hướng sang /tim-kiem/, thanh input hiện.
    await wrap.locator('.shop-search-toggle').click();
    await expect(page).toHaveURL(/\/san-pham\/$/); // vẫn ở trang cũ
    await expect(wrap).toHaveClass(/open/);
    await expect(input).toBeVisible();
    // Gõ query → panel kết quả có link tới sản phẩm (Pagefind chạy ở bản build).
    await input.fill('tu ao');
    await expect(panel).toBeVisible({ timeout: 6000 });
    await expect(panel.locator('a.shop-search-result').first()).toBeVisible({ timeout: 6000 });
    // Esc → đóng.
    await input.press('Escape');
    await expect(wrap).not.toHaveClass(/open/);
    await expect(panel).toBeHidden();
  });

  // Trang chủ thiết kế lại 12/2026: 10 khối cố định theo bản mẫu anh Cris duyệt 14/12. Bật tắt, đổi thứ tự
  // khối bằng Admin → Bố cục trang KHÔNG còn áp cho trang chủ (2 test cũ về .cms-sections và ?cms=1 đã bỏ).
  test('trang chủ mới: đủ 10 khối, đúng thứ tự, mỗi khối có màu nền', async ({ page }) => {
    await page.goto('/');
    const order = await page.locator('.hm > section').evaluateAll((els) => els.map((e) => e.id || e.className.toString().split(' ').find((c) => ['hv', 'dc', 'sl', 'ss', 'bq'].includes(c))));
    expect(order).toEqual(['hv', 'dc', 'sl', 'san-pham', 'xuong', 'ss', 'bq', 'tinh-chi-phi', 'cong-trinh', 'lien-he']);
    expect(await page.locator('.hm > section:not([data-bg])').count()).toBe(0);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toContainText('trọn gói');
  });

  test('trang chủ mới: tắt JS vẫn đủ nội dung chính', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('#xuong li')).toHaveCount(5);
    await expect(page.locator('#contact [name="phone"]')).toBeVisible();
    await expect(page.locator('#cong-trinh a[href^="/studio/projects/"]')).toHaveCount(4);
    await ctx.close();
  });

  test('trang chủ mới: giảm chuyển động thì không ghim, không tràn ngang', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/');
    await expect(page.locator('#xuong li').first()).toBeVisible();
    const h = await page.locator('#xuong').evaluate((e) => e.getBoundingClientRect().height / innerHeight);
    expect(h).toBeLessThan(8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    await ctx.close();
  });

  test('hero: 2 nút dẫn tới công cụ tính và công trình, neo có thật', async ({ page }) => {
    await page.goto('/');
    for (const id of ['tinh-chi-phi', 'cong-trinh']) {
      await expect(page.locator(`.hv a[href="#${id}"]`)).toBeVisible();
      await expect(page.locator(`#${id}`)).toBeAttached();
    }
  });

  test('#contact tồn tại và có form 3 bước', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#contact form[data-fb]')).toBeAttached();
    await expect(page.locator('#contact [data-fb-step]')).toHaveCount(3);
  });

  test('link nội bộ trên trang chủ đều có / cuối', async ({ page }) => {
    await page.goto('/');
    const bad = await page.locator('.hm a[href^="/"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')!).filter((h) => !/\/(#.*)?$/.test(h) && !/\.[a-z0-9]+$/.test(h)));
    expect(bad).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// 7. 404 PAGE
// ---------------------------------------------------------------------------
test.describe('7 · /404 — custom not found page', () => {
  test('truy cập URL không tồn tại trả về 404 content', async ({ page }) => {
    // Astro static build trả về 404.html cho path không tồn tại
    await page.goto('/trang-khong-ton-tai-xyz/');
    const body = await page.content();
    // Trang 404 custom có "404" text và link về trang chủ
    expect(body).toContain('404');
  });

  test('trang 404 có "khoảng trống" trong h1', async ({ page }) => {
    await page.goto('/trang-nay-khong-ton-tai/');
    // Kiểm tra nội dung trang 404 custom
    const body = await page.content();
    expect(body).toContain('khoảng trống');
  });

  test('trang 404 có link về trang chủ shop', async ({ page }) => {
    await page.goto('/mot-trang-khong-co-that/');
    const homeLink = page.locator('a[href="/"]').first();
    await expect(homeLink).toBeAttached();
  });
});

// ---------------------------------------------------------------------------
// 8. STUDIO HOMEPAGE (/studio/) — đã move từ /
// ---------------------------------------------------------------------------
test.describe('8 · /studio/ — trang Về WOTU', () => {
  // Dựng lại 13/12/2026 (UI/UX đợt 2): cùng menu, chân trang, form báo giá với phần chính.
  test('đủ khối, dùng menu + chân trang + form chung, không còn form bắt buộc email', async ({ page }) => {
    await page.goto('/studio/');
    await expect(page.locator('h1')).toHaveCount(1);
    for (const id of ['philosophy', 'services', 'projects', 'process', 'about', 'contact']) {
      await expect(page.locator(`.cms-sections [data-cms-section="${id}"]`)).toHaveCount(1);
    }
    await expect(page.locator('.shop-nav')).toBeAttached();
    await expect(page.locator('.shop-footer')).toBeAttached();
    await expect(page.locator('#contact form[data-quote-form]')).toHaveCount(1);
    await expect(page.locator('[name="email"]')).toHaveCount(0);
    await expect(page.locator('#wotu-tweaks')).toHaveCount(0);
  });

  test('ba dịch vụ dẫn sang trang dịch vụ, công trình dẫn sang trang dự án', async ({ page }) => {
    await page.goto('/studio/');
    for (const href of ['/studio/dich-vu/thiet-ke-noi-that/', '/studio/dich-vu/xay-dung/', '/studio/dich-vu/thi-cong-noi-that/']) {
      await expect(page.locator(`[data-cms-section="services"] a[href="${href}"]`)).toHaveCount(1);
    }
    expect(await page.locator('[data-cms-section="projects"] a[href^="/studio/projects/"]').count()).toBeGreaterThanOrEqual(4);
  });
});

// ---------------------------------------------------------------------------
// 9. STUDIO CONTENT COLLECTIONS (/studio/projects/, /studio/blog/)
// ---------------------------------------------------------------------------
test.describe('9 · Studio content collections', () => {
  test('/studio/projects/ hiển thị h1 chứa "đã bàn giao"', async ({ page }) => {
    await page.goto('/studio/projects/');
    await expect(page.locator('h1').first()).toContainText('đã bàn giao');
  });

  test('/studio/projects/ có link đến 4 dự án', async ({ page }) => {
    await page.goto('/studio/projects/');
    await expect(page.locator('a[href="/studio/projects/can-ho-flc-quy-nhon/"]')).toBeAttached();
    await expect(page.locator('a[href="/studio/projects/can-ho-studio-tms-quy-nhon/"]')).toBeAttached();
    await expect(page.locator('a[href="/studio/projects/nha-anh-phuc-phu-tai/"]')).toBeAttached();
    await expect(page.locator('a[href="/studio/projects/noi-that-mau-be-quy-nhon/"]')).toBeAttached();
  });

  test('dự án bật hidden không lên web: không có trong danh sách, trang riêng trả 404', async ({ page }) => {
    await page.goto('/studio/projects/');
    await expect(page.locator('a[href*="cafe-bach-tra"]')).toHaveCount(0);
    const response = await page.goto('/studio/projects/cafe-bach-tra/');
    expect(response?.status()).toBe(404);
  });

  test('dự án có cặp ảnh so sánh: đủ 2 ảnh mỗi cặp, ảnh tải được, link nhảy tới đúng khối', async ({ page }) => {
    await page.goto('/studio/projects/noi-that-trang-nau-quy-nhon/');
    await page.locator('.project-body a[href="#so-sanh"]').click();
    const block = page.locator('#so-sanh');
    await expect(block).toBeInViewport();
    const pairs = block.locator('.cmp__pair');
    expect(await pairs.count()).toBe(2);
    for (const pair of await pairs.all()) {
      await pair.scrollIntoViewIfNeeded();
      await expect(pair.locator('img')).toHaveCount(2);
      for (const img of await pair.locator('img').all()) await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    }
  });

  test('trang thi công: bảng khoảng giá khớp với trang dự án, điện thoại thấy đủ giá và đơn vị', async ({ page }) => {
    await page.goto('/studio/dich-vu/thi-cong-noi-that/');
    await expect(page.locator('h1')).toHaveText('Thi công nội thất tại Quy Nhơn');
    // Ba dòng có link phải trùng con số đã công bố ở case study.
    const published = { 'can-ho-studio-tms-quy-nhon': '80 đến 100 triệu', 'can-ho-flc-quy-nhon': '285 triệu', 'nha-anh-phuc-phu-tai': '380 triệu' };
    for (const [slug, price] of Object.entries(published)) {
      const row = page.locator('.svc-table--basis tr', { has: page.locator(`a[href="/studio/projects/${slug}/"]`) });
      await expect(row).toContainText(price);
      const html = await (await page.request.get(`/studio/projects/${slug}/`)).text();
      expect(html).toContain(price);
    }
    // Cột đơn vị từng bị khuất trên điện thoại vì bảng phải cuộn ngang.
    const hidden = await page.locator('.svc-table tbody td').evaluateAll((tds) => tds.filter((td) => td.getBoundingClientRect().right > innerWidth).length);
    expect(hidden).toBe(0);
  });

  test('trang chung cư: chi phí khớp trang dự án, cuối trang hiện đúng hai căn hộ', async ({ page }) => {
    await page.goto('/studio/dich-vu/noi-that-chung-cu-quy-nhon/');
    await expect(page.locator('h1')).toHaveText('Nội thất chung cư tại Quy Nhơn');
    const published = { 'can-ho-studio-tms-quy-nhon': '80 đến 100 triệu', 'can-ho-flc-quy-nhon': '285 triệu' };
    for (const [slug, price] of Object.entries(published)) {
      await expect(page.locator('.svc-table--basis tr', { has: page.locator(`a[href="/studio/projects/${slug}/"]`) })).toContainText(price);
      await expect(page.locator(`.svc-projects a[href*="${slug}"]`).first()).toBeAttached();
    }
    const hidden = await page.locator('.svc-table tbody td').evaluateAll((tds) => tds.filter((td) => td.getBoundingClientRect().right > innerWidth).length);
    expect(hidden).toBe(0);
  });

  test('trang thiết kế: hai cặp bản 3D và ảnh thật, bảng phí không tràn trên điện thoại', async ({ page }) => {
    await page.goto('/studio/dich-vu/thiet-ke-noi-that/');
    await expect(page.locator('h1')).toHaveText('Thiết kế nội thất tại Quy Nhơn');
    await expect(page.locator('.cmp__pair')).toHaveCount(2);
    for (const img of await page.locator('.cmp__pair img').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    }
    const hidden = await page.locator('.svc-table tbody td').evaluateAll((tds) => tds.filter((td) => td.getBoundingClientRect().right > innerWidth).length);
    expect(hidden).toBe(0);
  });

  test('/studio/projects/can-ho-flc-quy-nhon — frontmatter render đúng', async ({ page }) => {
    await page.goto('/studio/projects/can-ho-flc-quy-nhon');
    await expect(page.getByRole('heading', { name: 'Căn hộ FLC Sea Tower' })).toBeVisible();
    const body = await page.content();
    expect(body).toContain('Quy Nhơn');
    expect(body).toContain('2024');
  });

  test('/studio/projects/nha-anh-phuc-phu-tai: back link về /studio/projects/', async ({ page }) => {
    await page.goto('/studio/projects/nha-anh-phuc-phu-tai');
    const backLink = page.getByRole('link', { name: '← Tất cả công trình' }); // đổi chữ 13/12/2026
    await expect(backLink).toBeVisible();
  });

  test('/studio/blog/ hiển thị h1 chứa "Nhật ký"', async ({ page }) => {
    await page.goto('/studio/blog/');
    await expect(page.locator('h1').first()).toContainText('Nhật ký');
  });

  test('/studio/blog/ hiển thị 2 blog titles', async ({ page }) => {
    await page.goto('/studio/blog/');
    await expect(page.locator('h2').filter({ hasText: 'Vật liệu' })).toBeVisible();
    await expect(page.locator('h2').filter({ hasText: 'Ánh sáng' })).toBeVisible();
  });

  test('/studio/blog/vat-lieu-gia-dep-theo-thoi-gian — title render', async ({ page }) => {
    await page.goto('/studio/blog/vat-lieu-gia-dep-theo-thoi-gian');
    await expect(page.getByRole('heading', { name: 'Vật liệu già đẹp theo thời gian' })).toBeVisible();
  });

  test('click project card navigates to detail page', async ({ page }) => {
    await page.goto('/studio/projects/');
    await page.waitForLoadState('networkidle');
    const projectLink = page.locator('a[href="/studio/projects/can-ho-flc-quy-nhon/"]').first();
    await projectLink.scrollIntoViewIfNeeded();
    await projectLink.click({ force: true });
    await expect(page).toHaveURL(/\/studio\/projects\/can-ho-flc-quy-nhon/);
    await expect(page.getByRole('heading', { name: 'Căn hộ FLC Sea Tower' })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 10. STUDIO — ANCHOR NAVIGATION (desktop only, /studio/)
// ---------------------------------------------------------------------------
test.describe('10 · Studio dùng menu chung', () => {
  for (const path of ['/studio/', '/studio/projects/', '/studio/blog/', '/studio/dich-vu/']) {
    test(`${path}: menu phần chính, "Về WOTU" chỉ tô ở /studio/`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('.shop-nav')).toHaveCount(1);
      await expect(page.locator('.wotu-nav')).toHaveCount(0);
      const ve = page.locator('.shop-nav-links a[href="/studio/"]');
      if (path === '/studio/') await expect(ve).toHaveAttribute('aria-current', 'page');
      else await expect(ve).not.toHaveAttribute('aria-current', 'page');
    });
  }
});

// ---------------------------------------------------------------------------
// 11. STUDIO — menu điện thoại (dùng drawer của phần chính)
// ---------------------------------------------------------------------------
test.describe('11 · Studio mobile menu', () => {
  test('hamburger mở/đóng drawer chung trên /studio/projects/', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'desktop', 'hamburger chỉ hiện ≤1100px');
    await page.goto('/studio/projects/');
    const toggle = page.locator('.shop-nav-toggle');
    const drawer = page.locator('#wotu-shop-drawer');
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(drawer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  });
});

// ---------------------------------------------------------------------------
// 12. /studio/ — form báo giá chung (thay form Studio cũ bắt buộc email)
// ---------------------------------------------------------------------------
test.describe('12 · /studio/ form báo giá', () => {
  test('tên + số điện thoại bắt buộc, không có ô email, có honeypot và subject riêng', async ({ page }) => {
    await page.goto('/studio/');
    const form = page.locator('#contact form[data-quote-form]');
    await expect(form.locator('[name="name"]')).toHaveAttribute('required', '');
    await expect(form.locator('[name="phone"]')).toHaveAttribute('required', '');
    await expect(form.locator('[name="email"]')).toHaveCount(0);
    await expect(form.locator('[name="botcheck"]')).toHaveAttribute('tabindex', '-1');
    await expect(form.locator('[name="subject"]')).toHaveValue('[WOTU] Yêu cầu báo giá từ trang Về WOTU');
  });
});

test.describe('12b · /tuyen-dung/ — form ứng tuyển', () => {
  test('hidden fields: subject = "[WOTU] Ứng tuyển", redirect=false', async ({ page }) => {
    await page.goto('/tuyen-dung/');
    const form = page.locator('#wotu-apply-form');
    const subject = form.locator('[name="subject"]');
    await expect(subject).toHaveAttribute('type', 'hidden');
    await expect(subject).toHaveAttribute('value', '[WOTU] Ứng tuyển');
    await expect(form.locator('[name="redirect"]')).toHaveAttribute('value', 'false');
  });

  test('có ô chọn vị trí + ô link CV', async ({ page }) => {
    await page.goto('/tuyen-dung/');
    await expect(page.locator('#wotu-apply-form select[name="position"]')).toBeVisible();
    await expect(page.locator('#wotu-apply-form [name="cv_link"]')).toBeAttached();
    // 4 vị trí + "Vị trí khác" + option placeholder disabled = 6 option
    const opts = page.locator('#wotu-apply-form select[name="position"] option');
    expect(await opts.count()).toBeGreaterThanOrEqual(5);
  });

  test('submit với mock fetch → success message', async ({ page }) => {
    await page.route('https://api.web3forms.com/submit', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, message: 'OK' }),
      });
    });
    await page.goto('/tuyen-dung/');
    await page.waitForLoadState('domcontentloaded');
    await page.locator('#ung-tuyen').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.locator('#wotu-apply-form [name="name"]').fill('Trần Thị B');
    await page.locator('#wotu-apply-form [name="phone"]').fill('0933774708');
    await page.locator('#wotu-apply-form select[name="position"]').selectOption({ index: 1 });
    const submitBtn = page.locator('#wotu-apply-submit');
    await submitBtn.scrollIntoViewIfNeeded();
    await submitBtn.click({ force: true });
    await expect(page.locator('#wotu-apply-feedback')).toContainText('Cảm ơn', { timeout: 5000 });
    await expect(submitBtn).toContainText('Đã gửi');
  });
});

// ---------------------------------------------------------------------------
// 13. SEO & META TAGS
// ---------------------------------------------------------------------------
test.describe('13 · SEO & meta tags', () => {
  test('shop homepage: title chứa WOTU, description, canonical, lang=vi', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/WOTU/);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toBeTruthy();
    expect(description!.length).toBeGreaterThan(20);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBeTruthy();
    expect(await page.locator('html').getAttribute('lang')).toBe('vi');
  });

  test('shop homepage: OG tags đầy đủ (title, description, url luôn có; image tùy)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('meta[property="og:title"]')).toBeAttached();
    await expect(page.locator('meta[property="og:description"]')).toBeAttached();
    await expect(page.locator('meta[property="og:url"]')).toBeAttached();
    // og:image chỉ render khi ShopLayout nhận prop ogImage — không bắt buộc trên trang chủ
    // Chỉ kiểm tra nếu có
    const ogImage = page.locator('meta[property="og:image"]');
    const count = await ogImage.count();
    if (count > 0) {
      const content = await ogImage.getAttribute('content');
      expect(content).toBeTruthy();
    }
  });

  test('shop homepage: Twitter card meta tags', async ({ page }) => {
    await page.goto('/');
    const card = await page.locator('meta[name="twitter:card"]').getAttribute('content');
    expect(card).toBe('summary_large_image');
    await expect(page.locator('meta[name="twitter:title"]')).toBeAttached();
  });

  test('/studio/ project detail có title chứa tên dự án', async ({ page }) => {
    await page.goto('/studio/projects/can-ho-flc-quy-nhon');
    await expect(page).toHaveTitle(/căn hộ FLC Sea Tower/i);
  });

  test('/studio/ blog detail có title chứa "Vật liệu"', async ({ page }) => {
    await page.goto('/studio/blog/vat-lieu-gia-dep-theo-thoi-gian');
    await expect(page).toHaveTitle(/Vật liệu/);
  });

  test('/sitemap-index.xml tồn tại trong dist/ và chứa sitemap-0.xml', async ({}) => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const sitemapPath = path.join(process.cwd(), 'dist', 'sitemap-index.xml');
    const exists = fs.existsSync(sitemapPath);
    expect(exists, 'dist/sitemap-index.xml missing from build output').toBe(true);
    const content = fs.readFileSync(sitemapPath, 'utf8');
    expect(content).toContain('sitemap-0.xml');
  });

  test('/robots.txt accessible, có Sitemap: line, disallow /admin/', async ({ page }) => {
    const response = await page.goto('/robots.txt');
    expect(response?.status()).toBe(200);
    const body = await page.locator('body').innerText();
    expect(body).toContain('Sitemap:');
    expect(body).toContain('/admin/');
  });
});

// ---------------------------------------------------------------------------
// 14. SECURITY — CSP meta tag
// ---------------------------------------------------------------------------
test.describe('14 · Security — CSP meta tag', () => {
  test('shop homepage có CSP meta http-equiv tag', async ({ page }) => {
    await page.goto('/');
    const csp = page.locator('meta[http-equiv="Content-Security-Policy"]');
    await expect(csp).toBeAttached();
    const content = await csp.getAttribute('content');
    expect(content).toBeTruthy();
  });

  test('/studio/ có CSP meta http-equiv tag', async ({ page }) => {
    await page.goto('/studio/');
    const csp = page.locator('meta[http-equiv="Content-Security-Policy"]');
    await expect(csp).toBeAttached();
    const content = await csp.getAttribute('content');
    expect(content).toBeTruthy();
  });

  test('tất cả external links dùng rel=noopener noreferrer (shop homepage)', async ({ page }) => {
    await page.goto('/');
    const externalLinks = await page.evaluate(() => {
      return Array.from(document.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]'))
        .filter((a) => !a.closest('astro-dev-toolbar'))
        .map((a) => ({ href: a.href, rel: a.getAttribute('rel') }));
    });
    // shop có thể không có external links — bỏ qua nếu không tìm thấy
    for (const { href, rel } of externalLinks) {
      expect(rel, `link to ${href} missing noopener`).toContain('noopener');
      expect(rel, `link to ${href} missing noreferrer`).toContain('noreferrer');
    }
  });
});

// ---------------------------------------------------------------------------
// 15. REVEAL ANIMATIONS & ACCESSIBILITY (shop homepage)
// ---------------------------------------------------------------------------
test.describe('15 · Reveal animations & accessibility', () => {
  test('prefers-reduced-motion: [data-reveal] get .is-visible immediately (studio)', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/studio/projects/');
    await page.waitForLoadState('domcontentloaded');
    await page.evaluate(() => new Promise((r) => setTimeout(r, 100)));
    const reveals = await page.locator('[data-reveal]').all();
    expect(reveals.length).toBeGreaterThan(0);
    for (const el of reveals) {
      await expect(el).toHaveClass(/is-visible/);
    }
  });

  test('all img trên /studio/ có alt attribute không rỗng', async ({ page }) => {
    const routes = ['/studio/', '/studio/projects/', '/studio/projects/can-ho-flc-quy-nhon', '/studio/blog/'];
    for (const route of routes) {
      await page.goto(route);
      const imgs = await page.locator('img').all();
      for (const img of imgs) {
        const alt = await img.getAttribute('alt');
        expect(alt, `img on ${route} missing alt`).not.toBeNull();
        expect(alt!.trim(), `img on ${route} has empty alt`).not.toBe('');
      }
    }
  });

  test('shop homepage: logo img có alt attribute', async ({ page }) => {
    await page.goto('/');
    const logo = page.locator('header.hn img[alt="WOTU"]');
    await expect(logo).toBeAttached();
  });
});

// ---------------------------------------------------------------------------
// 22 · Studio reading & gallery (Sprint 1+2 — progress, share, post-nav, gallery)
// ---------------------------------------------------------------------------
test.describe('22 · Studio reading & gallery', () => {
  test('Blog detail: thanh tiến trình + nút chia sẻ (copy) hiển thị', async ({ page }) => {
    await page.goto('/studio/blog/do-dat-rieng-hay-mua-san');
    await page.waitForLoadState('domcontentloaded');

    await expect(page.locator('.art-progress__bar')).toBeAttached();
    await expect(page.locator('[data-share-copy]').first()).toBeVisible();
  });

  test('Blog detail: điều hướng bài trước/sau có ít nhất 1 link', async ({ page }) => {
    await page.goto('/studio/blog/do-dat-rieng-hay-mua-san');
    await page.waitForLoadState('domcontentloaded');

    const nav = page.locator('.post-nav');
    await expect(nav).toBeVisible();
    expect(await nav.locator('a').count()).toBeGreaterThanOrEqual(1);
  });

  test('Project gallery: click ô ảnh → lightbox mở; Escape → đóng', async ({ page }) => {
    await page.goto('/studio/projects/can-ho-flc-quy-nhon');
    await page.waitForLoadState('domcontentloaded');

    const cell = page.locator('[data-pg-open]').first();
    await cell.scrollIntoViewIfNeeded();
    await cell.click();

    const dialog = page.locator('#wotu-proj-lightbox');
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('Về WOTU: số hotline và Zalo bấm được ngay ở khối liên hệ', async ({ page }) => {
    await page.goto('/studio/');
    await expect(page.locator('#contact a[href^="tel:"]')).toHaveCount(1);
    await expect(page.locator('#contact a[href*="zalo.me"]')).toHaveCount(1);
  });
});

// ---------------------------------------------------------------------------
// 26 · Admin: chốt chặn nháp cũ đè bản mới trên web (31/07)
//
// Case thật 30/07: nháp trong localStorage (bản trước trust audit 13/07) được
// bấm "Đăng" → ghi đè shop-home.yml đang chạy, quay ngược bảo hành 2→5 năm,
// 6→24 combo, xoá khối reviewsSummary. publishDrafts dựng tree từ HEAD rồi ghi
// đè, KHÔNG so sánh gì → nay checkDraftConflicts() chặn trước.
//
// Chạy thẳng module admin trong trang (same-origin, CSP 'self' cho phép),
// window.fetch stub nên không đụng GitHub API thật.
// ---------------------------------------------------------------------------
// UI/UX đợt 4 (13/12/2026): mỗi trang dự án kết thúc bằng form hỏi giá điền sẵn tên + chi phí căn đó.
test.describe('22b · Trang dự án: hỏi giá cuối bài', () => {
  test('form điền sẵn tên công trình và chi phí, gửi về web3forms', async ({ page }) => {
    await page.goto('/studio/projects/can-ho-flc-quy-nhon/');
    const form = page.locator('#hoi-gia form[data-quote-form]');
    await expect(form).toHaveCount(1);
    await expect(form.locator('[data-quote-topic]')).toHaveValue('Giống công trình: Căn hộ FLC Sea Tower (khoảng 285 triệu)');
    await expect(form.locator('input[name="subject"]')).toHaveValue('[WOTU] Hỏi giá giống Căn hộ FLC Sea Tower');
    await expect(form).toHaveAttribute('action', 'https://api.web3forms.com/submit');
  });
});

test.describe('26 · Admin — chốt chặn nháp cũ đè bản mới', () => {
  const KEY = 'wotu-admin-drafts-v1';

  /** Cài stub GitHub API: contents/<path> → sha đang có trên repo (thiếu = 404). */
  async function stubGithub(page: import('@playwright/test').Page, shas: Record<string, string>) {
    await page.goto('/admin/');
    await page.evaluate((shaByPath) => {
      window.fetch = (async (url: RequestInfo | URL) => {
        const u = String(url);
        const m = u.match(/contents\/([^?]+)/);
        if (m) {
          const sha = shaByPath[decodeURIComponent(m[1])];
          if (!sha) return new Response('{}', { status: 404 });
          return new Response(JSON.stringify({ sha, content: btoa('a: 1') }), { status: 200 });
        }
        if (u.includes('/commits')) {
          return new Response(JSON.stringify([{
            sha: 'abcdef1234',
            commit: { author: { date: '2026-07-30T15:03:00Z' }, message: 'quan-tri: đăng 1 thay đổi — 22:03 30/07' },
          }]), { status: 200 });
        }
        return new Response('{}', { status: 200 });
      }) as typeof fetch;
    }, shas);
  }

  const check = (page: import('@playwright/test').Page, key: string, drafts: Record<string, unknown>) =>
    page.evaluate(async ({ k, d }) => {
      localStorage.setItem(k, JSON.stringify(d));
      const gh = await import('/admin/github.js');
      return gh.checkDraftConflicts('tok');
    }, { k: key, d: drafts });

  test('nháp khớp sha hiện tại → đăng thẳng, không cảnh báo', async ({ page }) => {
    await stubGithub(page, { 'src/data/shop-home.yml': 'SHA_A' });
    const conflicts = await check(page, KEY, {
      'src/data/shop-home.yml': { type: 'text', content: 'x: 1', baseSha: 'SHA_A', savedAt: Date.now() },
    });
    expect(conflicts).toEqual([]);
  });

  test('file trên web đã đổi sau khi lưu nháp → báo "changed" kèm commit cuối', async ({ page }) => {
    await stubGithub(page, { 'src/data/shop-home.yml': 'SHA_MOI' });
    const conflicts = await check(page, KEY, {
      'src/data/shop-home.yml': { type: 'text', content: 'x: 1', baseSha: 'SHA_CU', savedAt: 1753900000000 },
    });
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].path).toBe('src/data/shop-home.yml');
    expect(conflicts[0].reason).toBe('changed');
    expect(conflicts[0].lastCommit.message).toContain('quan-tri');
  });

  test('nháp cũ không có mốc baseSha → báo "unknown" (đúng case 30/07)', async ({ page }) => {
    await stubGithub(page, { 'src/data/shop-home.yml': 'SHA_MOI' });
    const conflicts = await check(page, KEY, {
      'src/data/shop-home.yml': { type: 'text', content: 'x: 1' }, // shape nháp CŨ
    });
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].reason).toBe('unknown');
  });

  test('file chưa có trên repo (tạo mới) → không cảnh báo', async ({ page }) => {
    await stubGithub(page, {});
    const conflicts = await check(page, KEY, {
      'src/data/pages/trang-moi.yml': { type: 'text', content: 'x: 1', baseSha: null, savedAt: Date.now() },
    });
    expect(conflicts).toEqual([]);
  });

  test('getFile → putFile ghi mốc baseSha vào nháp; lưu lần 2 giữ nguyên mốc', async ({ page }) => {
    await stubGithub(page, { 'src/data/site.yml': 'SHA_LUC_MO' });
    const draft = await page.evaluate(async (k) => {
      localStorage.removeItem(k);
      const gh = await import('/admin/github.js');
      await gh.getFile('tok', 'src/data/site.yml');         // editor mở file
      await gh.putFile('tok', 'src/data/site.yml', 'y: 2'); // lưu nháp
      await gh.putFile('tok', 'src/data/site.yml', 'y: 3'); // lưu tiếp, KHÔNG đọc lại
      return JSON.parse(localStorage.getItem(k)!)['src/data/site.yml'];
    }, KEY);

    expect(draft.baseSha).toBe('SHA_LUC_MO');
    expect(draft.content).toBe('y: 3');
    expect(draft.savedAt).toBeGreaterThan(0);
  });
});

// Dialog cảnh báo (UI thật): nạp session giả + nháp lệch → bấm "Đăng lên web".
test.describe('26b · Admin — dialog cảnh báo khi Đăng', () => {
  async function bootAdmin(page: import('@playwright/test').Page, sha: string) {
    await page.addInitScript(({ s }) => {
      sessionStorage.setItem('wotu_admin_session', JSON.stringify({
        token: 'tok', login: 'tester', avatar_url: '', expires_at: Date.now() + 3600e3,
      }));
      localStorage.setItem('wotu-admin-drafts-v1', JSON.stringify({
        'src/data/shop-home.yml': { type: 'text', content: 'x: 1', baseSha: 'SHA_CU', savedAt: 1753900000000 },
      }));
      const realFetch = window.fetch;
      window.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
        const u = String(url);
        if (!u.includes('api.github.com')) return realFetch(url, init);
        if (u.includes('contents/')) {
          return new Response(JSON.stringify({ sha: s, content: btoa('a: 1') }), { status: 200 });
        }
        if (u.includes('/commits')) {
          return new Response(JSON.stringify([{
            sha: 'abcdef1234',
            commit: { author: { date: '2026-07-30T15:03:00Z' }, message: 'quan-tri: đăng 1 thay đổi — 22:03 30/07' },
          }]), { status: 200 });
        }
        return new Response('[]', { status: 200 });
      }) as typeof fetch;
    }, { s: sha });
    await page.goto('/admin/');
    // Chặn confirm() "Đăng N thay đổi?" trước dialog xung đột.
    page.on('dialog', (d) => d.accept());
  }

  test('nháp lệch → hiện dialog, "Huỷ" KHÔNG commit gì', async ({ page }) => {
    await bootAdmin(page, 'SHA_MOI');
    const publish = page.locator('#btn-publish');
    await expect(publish).toBeVisible();
    await publish.click();

    const dlg = page.locator('dialog.conflict-dialog');
    await expect(dlg).toBeVisible();
    await expect(dlg).toContainText('Trang chủ (src/data/shop-home.yml)');
    await expect(dlg).toContainText('quan-tri: đăng 1 thay đổi');

    await dlg.locator('[data-act="cancel"]').click();
    await expect(dlg).toHaveCount(0);
    // Nháp còn nguyên → nút Đăng vẫn hiện.
    await expect(publish).toBeVisible();
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('wotu-admin-drafts-v1') || '{}')).length)).toBe(1);
  });

  test('"Bỏ nháp này" → xoá nháp lệch, không còn gì để đăng', async ({ page }) => {
    await bootAdmin(page, 'SHA_MOI');
    await page.locator('#btn-publish').click();
    const dlg = page.locator('dialog.conflict-dialog');
    await expect(dlg).toBeVisible();
    await dlg.locator('[data-act="drop"]').click();
    await expect(dlg).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('wotu-admin-drafts-v1'))).toBe('{}');
    await expect(page.locator('#btn-publish')).toBeHidden();
  });

  test('nháp khớp sha → KHÔNG hiện dialog', async ({ page }) => {
    await bootAdmin(page, 'SHA_CU');
    await page.locator('#btn-publish').click();
    await expect(page.locator('dialog.conflict-dialog')).toHaveCount(0);
  });
});

// UI/UX đợt 3 (13/12/2026): trang ngắn lại trên điện thoại. Chặn các hành vi dễ hỏng ngầm.
test.describe('27 · Trang ngắn trên điện thoại', () => {
  const isMobile = (name: string) => name === 'mobile';

  test('tìm kiếm: hiện 12 mẫu, "Xem thêm" mở hết', async ({ page }) => {
    await page.goto('/tim-kiem/?q=tu');
    const cards = page.locator('#ts-products > .ts-card');
    await expect(cards).toHaveCount(12);
    const more = page.locator('#ts-more');
    await expect(more).toBeVisible();
    await more.click();
    expect(await cards.count()).toBeGreaterThan(12);
    await expect(more).toBeHidden();
  });

  test('trang trụ cột: mục lục neo trỏ đúng khối có thật', async ({ page }) => {
    await page.goto('/noi-that-quy-nhon/');
    const hrefs = await page.locator('[data-anchor-nav] a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).hash));
    expect(hrefs.length).toBeGreaterThan(4);
    for (const h of hrefs) await expect(page.locator(h)).toHaveCount(1);
  });

  test('chân trang: điện thoại gập 2 cột dài, máy tính luôn mở', async ({ page }, info) => {
    await page.goto('/');
    const folds = page.locator('[data-foot-fold]');
    await expect(folds).toHaveCount(2);
    for (const d of await folds.all()) {
      expect(await d.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(!isMobile(info.project.name));
    }
    if (isMobile(info.project.name)) {
      await folds.first().locator('summary').click();
      expect(await folds.first().evaluate((el) => (el as HTMLDetailsElement).open)).toBe(true);
    }
  });

  test('trang trụ cột: chữ gập trên điện thoại vẫn đủ trong HTML', async ({ page, request }, info) => {
    const html = await (await request.get('/noi-that-quy-nhon/')).text();
    expect(html).toContain('Bảo hành 2 năm khung gỗ'); // câu cuối khối quy trình, nằm trong phần bị gập
    await page.goto('/noi-that-quy-nhon/');
    const btn = page.locator('[data-fold-btn]').first();
    if (isMobile(info.project.name)) {
      await expect(btn).toBeVisible();
      await btn.click();
      await expect(btn).toBeHidden();
    } else {
      await expect(btn).toBeHidden();
    }
  });
});

// Trang chủ 12/2026: menu toàn màn hình riêng (components/home/HomeMenu.astro). Các trang khác giữ Nav cũ.
test.describe('29 · Trang chủ: menu toàn màn hình', () => {
  const ALL = ['#cong-trinh', '#tinh-chi-phi', '/san-pham/', '#xuong', '/studio/', '/studio/blog/', '#lien-he',
    '/studio/projects/', '/combo/', '/studio/dich-vu/', '/bao-gia/', '/noi-that-quy-nhon/', '/tim-kiem/'];

  test('mở, đủ link (gồm mọi link của menu cũ), Esc đóng và trả focus', async ({ page }) => {
    await page.goto('/');
    const btn = page.locator('[data-hn-open]');
    const menu = page.locator('#hn-menu');
    await expect(menu).toBeHidden();
    await btn.click();
    await expect(menu).toBeVisible();
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    for (const href of ALL) await expect(menu.locator(`a[href="${href}"]`)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await expect(btn).toBeFocused();
  });

  test('bấm mục neo: đóng menu rồi cuộn tới khối', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-hn-open]').click();
    await page.locator('#hn-menu a[href="#tinh-chi-phi"]').click();
    await expect(page.locator('#hn-menu')).toBeHidden();
    await expect(page).toHaveURL(/#tinh-chi-phi$/);
    await expect.poll(() => page.locator('#tinh-chi-phi').evaluate((e) => Math.abs(e.getBoundingClientRect().top))).toBeLessThan(120);
  });

  test('Tab không thoát khỏi menu khi đang mở', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-hn-open]').click();
    for (let k = 0; k < 25; k++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('#hn-menu') || document.activeElement === document.body)).toBe(true);
    }
  });
});

// Trang chủ 12/2026: khối "Người làm và xưởng" thay bằng câu chuyện 5 bước (ảnh xưởng + ảnh công trình thật).
test.describe('28 · Trang chủ: câu chuyện 5 bước', () => {
  test('5 bước, ảnh có thật và có alt', async ({ page, request }) => {
    await page.goto('/');
    const imgs = page.locator('#xuong li img');
    await expect(imgs).toHaveCount(5);
    for (const src of await imgs.evaluateAll((els) => els.map((e) => e.getAttribute('src')!))) {
      expect((await request.get(src)).status()).toBe(200);
    }
    for (const alt of await imgs.evaluateAll((els) => els.map((e) => e.getAttribute('alt') ?? ''))) expect(alt.trim().length).toBeGreaterThan(5);
  });
});

