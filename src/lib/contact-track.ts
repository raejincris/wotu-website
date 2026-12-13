/**
 * Đếm lượt liên hệ từ web: bấm gọi (tel), bấm Zalo (zalo), gửi form (form).
 *
 * Chỉ gửi loại + đường dẫn trang. KHÔNG cookie, KHÔNG số điện thoại, KHÔNG định danh.
 * Mỗi loại chỉ đếm 1 lần cho mỗi lượt mở trang (bấm đúp không thành 2 khách).
 * Worker nhận: search-log/ (POST /event). Lỗi hay worker chưa bật thì bỏ qua.
 */
const ENDPOINT = 'https://wotu-search-log.raejin-cris.workers.dev/event';

export type ContactEvent = 'tel' | 'zalo' | 'form';

const sent = new Set<ContactEvent>();

export function trackContact(e: ContactEvent): void {
  if (sent.has(e) || location.search.includes('cms=1')) return;
  sent.add(e);
  if (e !== 'form') (window as any).posthog?.capture('contact_link_clicked', { method: e, page_path: location.pathname });
  try {
    // Chuỗi thuần = text/plain → không preflight, vẫn gửi được khi trang đang chuyển sang Zalo/điện thoại.
    navigator.sendBeacon(ENDPOINT, JSON.stringify({ e, p: location.pathname }));
  } catch { /* đếm hỏng không được ảnh hưởng khách */ }
}

export function initContactTrack(): void {
  document.addEventListener('click', (ev) => {
    const href = (ev.target as Element | null)?.closest?.('a[href]')?.getAttribute('href') ?? '';
    if (href.startsWith('tel:')) trackContact('tel');
    else if (/^https?:\/\/(www\.)?zalo\.me\//.test(href)) trackContact('zalo');
  }, { capture: true });
}
