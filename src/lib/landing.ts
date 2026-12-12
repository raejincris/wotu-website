/**
 * Nhớ trang khách vào ĐẦU TIÊN + mã chiến dịch (utm_*) trong phiên này, để form gửi kèm sang app
 * quản lý: biết bài nào, kênh nào ra khách. sessionStorage, đóng tab là hết. KHÔNG cookie, KHÔNG định danh.
 */
const KEY = 'wotu-landing';

export interface Landing {
  path: string;
  utm?: { source?: string; medium?: string; campaign?: string };
}

export function rememberLanding(): void {
  try {
    if (location.search.includes('cms=1') || sessionStorage.getItem(KEY)) return;
    const q = new URLSearchParams(location.search);
    const pick = (k: string) => q.get(k)?.trim().slice(0, 80) || undefined;
    const utm = { source: pick('utm_source'), medium: pick('utm_medium'), campaign: pick('utm_campaign') };
    const landing: Landing = { path: location.pathname, ...(Object.values(utm).some(Boolean) && { utm }) };
    sessionStorage.setItem(KEY, JSON.stringify(landing));
  } catch { /* trình duyệt chặn lưu thì thôi, form vẫn gửi bình thường */ }
}

export function readLanding(): Landing | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return v && typeof v.path === 'string' ? (v as Landing) : null;
  } catch {
    return null;
  }
}
