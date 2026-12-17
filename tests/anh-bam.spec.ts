import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

// Khối "Ảnh bấm được" trên trang chủ + trình đặt chấm trong Admin (/admin/#anh-bam).

test.describe('Ảnh bấm được — trang chủ', () => {
  test('chấm đổi thẻ thông tin, nút phòng đổi ảnh, giá lấy từ nhom.yml', async ({ page }) => {
    await page.goto('/');
    const ab = page.locator('[data-ab]');
    await ab.scrollIntoViewIfNeeded();
    const room = ab.locator('[data-ab-room="0"]');
    await expect(room).toBeVisible();
    await expect(room.locator('.ab-card:not([hidden]) .ab-gia')).toHaveText('Từ 1.950.000đ/m²');

    await room.locator('[data-ab-dot="3"]').click();
    await expect(room.locator('.ab-card:not([hidden]) h3')).toHaveText('Tab đầu giường');
    await expect(room.locator('.ab-card:not([hidden]) .ab-gia')).toHaveText('Từ 1.600.000đ/cái');
    await expect(room.locator('.ab-card:not([hidden]) a')).toHaveAttribute('href', '/san-pham/giuong/');

    await ab.locator('[data-ab-tab="1"]').click();
    await expect(room).toBeHidden();
    const bep = ab.locator('[data-ab-room="1"]');
    await expect(bep.locator('.ab-card:not([hidden]) h3')).toHaveText('Tủ bếp trên');
    await expect(bep.locator('.ab-card:not([hidden]) .ab-gia')).toHaveText('Từ 2.150.000đ/mét dài');
  });

  test('thẻ có vật liệu, số thử tính nhân từ giá, và không đổi chiều cao khi đổi chấm', async ({ page }) => {
    await page.goto('/');
    const room = page.locator('[data-ab-room="0"]');
    await room.scrollIntoViewIfNeeded();
    const ct = room.locator('.ab-card:not([hidden]) .ab-ct');
    await expect(ct).toContainText('MDF chống ẩm phủ melamine');
    await expect(ct).toContainText('Ngang 2,4m, cao 2,7m: ~12,6 triệu'); // 6,48 m² × 1.950.000đ
    await expect(ct).toContainText('Cánh kính khung nhôm, từ 2.850.000đ/m²');
    const cao = () => room.locator('.ab-info').evaluate((e) => (e as HTMLElement).offsetHeight);
    const h = await cao();
    for (const k of [1, 2, 3, 4]) {
      await room.locator(`[data-ab-dot="${k}"]`).click();
      await expect(room.locator('.ab-card:visible')).toHaveCount(1);
      expect(await cao()).toBe(h);
    }
    await expect(ct).toContainText('Giường 1m8, MDF phủ melamine, từ 5.000.000đ/cái');
  });

  test('giá theo mét dài nằm gọn một dòng', async ({ page }) => {
    await page.goto('/');
    for (const w of [1440, 1100, 900, 390, 360]) {
      await page.setViewportSize({ width: w, height: 900 });
      for (const r of [0, 1, 2]) {
        await page.locator(`[data-ab-tab="${r}"]`).click();
        const dong = await page.locator(`[data-ab-room="${r}"] .ab-gia`).evaluateAll((els) => els.map((e) => Math.round(e.clientHeight / parseFloat(getComputedStyle(e).lineHeight))));
        expect(dong.every((n) => n === 1), `phòng ${r} ở ${w}px: ${dong}`).toBe(true);
      }
    }
  });

  test('chỉ món đang chọn nhấp nháy, ảnh và thẻ không có khung nền', async ({ page }) => {
    await page.goto('/');
    const room = page.locator('[data-ab-room="0"]');
    await room.scrollIntoViewIfNeeded();
    const nhay = () => room.locator('.ab-dot').evaluateAll((els) => els.flatMap((e, i) => (getComputedStyle(e, '::after').animationName === 'none' ? [] : [i])));
    expect(await nhay()).toEqual([0]);
    await room.locator('[data-ab-dot="3"]').click();
    expect(await nhay()).toEqual([3]);
    for (const s of ['.ab-stage', '.ab-info']) {
      expect(await room.locator(s).evaluate((e) => getComputedStyle(e).backgroundColor), s).toBe('rgba(0, 0, 0, 0)');
    }
  });

  test('chấm đủ lớn để chạm và không làm tràn ngang', async ({ page }) => {
    await page.goto('/');
    const dot = page.locator('[data-ab-room="0"] [data-ab-dot="0"]');
    await dot.scrollIntoViewIfNeeded();
    const b = await dot.boundingBox();
    expect(b!.width).toBeGreaterThanOrEqual(44);
    expect(b!.height).toBeGreaterThanOrEqual(44);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
  });
});

test.describe('Ảnh bấm được — Admin', () => {
  const KEY = 'wotu-admin-drafts-v1';
  const files = {
    'src/data/anh-bam.yml': readFileSync('src/data/anh-bam.yml', 'utf8'),
    'src/data/nhom.yml': readFileSync('src/data/nhom.yml', 'utf8'),
  };

  async function boot(page: import('@playwright/test').Page) {
    await page.addInitScript(({ f }) => {
      sessionStorage.setItem('wotu_admin_session', JSON.stringify({ token: 'tok', login: 'tester', avatar_url: '', expires_at: Date.now() + 3600e3 }));
      const realFetch = window.fetch;
      window.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
        const u = String(url);
        if (!u.includes('api.github.com')) return realFetch(url, init);
        const m = u.match(/contents\/([^?]+)/);
        if (m) {
          const text = (f as Record<string, string>)[decodeURIComponent(m[1])];
          if (text === undefined) return new Response('{}', { status: 404 });
          return new Response(JSON.stringify({ sha: 'SHA1', content: btoa(unescape(encodeURIComponent(text))) }), { status: 200 });
        }
        return new Response('[]', { status: 200 });
      }) as typeof fetch;
    }, { f: files });
    await page.goto('/admin/#anh-bam');
    await expect(page.locator('#editor-anh-bam-body .ab-room')).toHaveCount(3);
  }

  const draft = (page: import('@playwright/test').Page) =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}')['src/data/anh-bam.yml']?.content as string | undefined, KEY);

  test('bấm lên ảnh thêm chấm, chọn nhóm, lưu thành nháp đúng', async ({ page }) => {
    await boot(page);
    // Phòng khách (phòng thứ 3, 2 chấm): chỗ bấm 80% ngang, 50% dọc còn trống.
    const room = page.locator('#editor-anh-bam-body .ab-room').nth(2);
    const img = room.locator('.ab-stage img');
    await img.scrollIntoViewIfNeeded();
    await expect(room.locator('.ab-dot')).toHaveCount(2);
    const b = (await img.boundingBox())!;
    await page.mouse.click(b.x + b.width * 0.8, b.y + b.height * 0.5);
    await expect(room.locator('.ab-dot')).toHaveCount(3);
    await expect(room.locator('.ab-dot.on')).toHaveText('3');

    await room.locator('[data-d="nhom"]').selectOption('ke-tv');
    await page.locator('#editor-anh-bam-body .ab-room').nth(2).locator('[data-d="moTa"]').fill('Kệ thử');
    await page.locator('#save-anh-bam').click();
    await expect.poll(() => draft(page)).toContain('Kệ thử');
    const y = (await draft(page))!;
    expect(y).toContain('nhom: ke-tv');
    expect(y).toMatch(/x: (79|80)/);
    expect(y).not.toMatch(/gia:|tu: \d/); // không ghi giá vào file này
    // Phần chi tiết của các chấm không sửa tới vẫn còn nguyên sau khi lưu.
    const dem = (t: string, k: string) => t.split(`${k}: `).length;
    for (const k of ['lamBang', 'luuY', 'ngang', 'cao', 'sl', 'khac']) expect(dem(y, k), k).toBe(dem(files['src/data/anh-bam.yml'].replace(/^#.*$/gm, ''), k));
  });

  test('thiếu mô tả ảnh thì không cho lưu', async ({ page }) => {
    await boot(page);
    await page.locator('#ab-alt-0').fill('');
    await page.locator('#save-anh-bam').click();
    await expect(page.locator('body')).toContainText('chưa có mô tả ảnh');
    expect(await draft(page)).toBeUndefined();
  });
});

// Trang chủ mới: mục sửa chữ trong Admin (/admin/#trang-chu).
test.describe('Trang chủ — Admin', () => {
  const files = { 'src/data/trang-chu.yml': readFileSync('src/data/trang-chu.yml', 'utf8') };
  async function boot(page: import('@playwright/test').Page) {
    await page.addInitScript(({ f }) => {
      sessionStorage.setItem('wotu_admin_session', JSON.stringify({ token: 'tok', login: 'tester', avatar_url: '', expires_at: Date.now() + 3600e3 }));
      const realFetch = window.fetch;
      window.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
        const u = String(url);
        if (!u.includes('api.github.com')) return realFetch(url, init);
        const m = u.match(/contents\/([^?]+)/);
        if (m) {
          const text = (f as Record<string, string>)[decodeURIComponent(m[1])];
          if (text === undefined) return new Response('{}', { status: 404 });
          return new Response(JSON.stringify({ sha: 'SHA1', content: btoa(unescape(encodeURIComponent(text))) }), { status: 200 });
        }
        return new Response('[]', { status: 200 });
      }) as typeof fetch;
    }, { f: files });
    await page.goto('/admin/#trang-chu');
    await expect(page.locator('#tc-hero-title')).toHaveValue(/trọn gói/);
  }
  const draft = (page: import('@playwright/test').Page) =>
    page.evaluate(() => JSON.parse(localStorage.getItem('wotu-admin-drafts-v1') || '{}')['src/data/trang-chu.yml']?.content as string | undefined);

  test('sửa tiêu đề và một con số, lưu thành nháp giữ nguyên phần không sửa', async ({ page }) => {
    await boot(page);
    await page.locator('#tc-hero-title').fill('Nội thất <em>trọn gói</em> Quy Nhơn THỬ');
    await page.locator('#tc-hero-stats-0-so').fill('520');
    await page.locator('#save-trang-chu').click();
    await expect.poll(() => draft(page)).toContain('THỬ');
    const y = (await draft(page))!;
    expect(y).toMatch(/so: 520\b/);
    expect(y).toContain('video: /media/flycam-dau-trang-net.mp4'); // phần không có trong form vẫn còn
    expect(y).toContain('giaSo: 285');
  });

  test('ô số gõ chữ thì không cho lưu', async ({ page }) => {
    await boot(page);
    await page.locator('#tc-hero-stats-0-so').fill('năm trăm');
    await page.locator('#save-trang-chu').click();
    await expect(page.locator('body')).toContainText('không phải số');
    expect(await draft(page)).toBeUndefined();
  });
});
