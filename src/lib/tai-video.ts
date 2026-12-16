/**
 * Tải trọn file video rồi mới gắn vào thẻ <video> (địa chỉ blob:).
 * Vì Cloudflare phục vụ file tĩnh không trả từng khúc (Range → 200 chứ không phải 206): gắn thẳng src thì trình duyệt
 * không tua được (video đứng ở giây 0 khi cuộn) và Safari không chịu phát. `npm run preview` CÓ trả từng khúc nên thử ở máy không thấy lỗi.
 * Cần `media-src 'self' blob:` trong CSP (2 layout + public/_headers).
 */
export async function taiVideo(v: HTMLVideoElement, url: string): Promise<void> {
  if (!url) return;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    v.src = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'video/mp4' }));
  } catch {
    v.src = url;
  }
  v.load();
}
