/** Thông báo nổi dùng chung cả site (form, chép liên kết, chia sẻ).
 *  Kiểu ở shop.css (.wotu-toast*), màu lấy token: không viết màu ở đây. */
export type ToastType = 'success' | 'info' | 'error';

export function toast(msg: string, opts: { type?: ToastType } = {}): void {
  if (typeof document === 'undefined') return;
  let root = document.getElementById('wotu-toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'wotu-toast-root';
    root.className = 'wotu-toast-root';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-live', 'polite');
    document.body.appendChild(root);
  }
  const el = document.createElement('div');
  el.className = 'wotu-toast';
  el.dataset.type = opts.type ?? 'info';
  el.textContent = msg;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-in'));
  setTimeout(() => {
    el.classList.remove('is-in');
    setTimeout(() => el.remove(), 250);
  }, 2400);
}
