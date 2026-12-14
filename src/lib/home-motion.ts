/**
 * home-motion.ts — bộ chuyển động dùng chung của TRANG CHỦ MỚI (12/2026).
 *
 * Một vòng requestAnimationFrame duy nhất cho mọi hiệu ứng theo cuộn. Component KHÔNG tự mở vòng riêng,
 * KHÔNG tự gắn listener `scroll`: gọi `onScroll(fn)` và đọc số từ tham số.
 *
 *   import { onScroll, progress, reduced, ready } from '../../lib/home-motion';
 *   ready(() => {
 *     const el = document.querySelector('[data-x]'); if (!el) return;
 *     onScroll(({ vh, vw, vel, skew }) => { const p = progress(el, vh); ... });
 *   });
 *
 * - `progress(el, vh)`: 0→1 khi cuộn qua một khối CAO HƠN màn hình có phần ghim `position: sticky`.
 * - `vel`: tốc độ cuộn đã làm mượt (px/khung, âm khi cuộn xuống). `skew`: độ nghiêng gợi ý, kẹp ±9 độ.
 * - `reduced`: true khi máy bật "giảm chuyển động" → fn của onScroll KHÔNG được gọi; component phải
 *   tự hiển thị đủ nội dung ở trạng thái tĩnh (CSS mặc định phải là trạng thái xem được).
 * - Chiều cao: dùng CSS `var(--hm-vh)` thay cho 100vh (script này đặt biến trên .hm).
 * - Nền đổi màu: thẻ khối gắn `data-bg="#hex"` (+ `data-dark` nếu nền tối). Khối đi qua giữa màn thì
 *   .hm đổi màu nền và gắn/bỏ class .hm-dark. Ô có nền riêng gắn class `.hm-panel`.
 * - Hiện dần: gắn class `.hm-rv` / `.hm-im` (xem home.css); script tự thêm `.is-in`.
 * Giữ quy ước site: 0 CLS, chỉ đổi transform/opacity/clip-path, dừng khi `?cms=1`.
 */
export interface ScrollInfo { top: number; vh: number; vw: number; vel: number; skew: number; }
type Fn = (s: ScrollInfo) => void;

export const reduced = typeof window !== 'undefined'
  && (window.matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('cms'));
export const hasHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const fns = new Set<Fn>();
let started = false;

export function ready(fn: () => void) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
  else fn();
}

/** 0→1 khi cuộn hết một khối cao hơn màn hình. */
export function progress(el: Element, vh: number): number {
  const r = el.getBoundingClientRect();
  const d = r.height - vh;
  return d <= 0 ? 0 : Math.max(0, Math.min(1, -r.top / d));
}

/** Đăng ký hàm chạy mỗi khung khi trang đang cuộn (và 1 lần lúc đầu). Không chạy khi `reduced`. */
export function onScroll(fn: Fn) {
  fns.add(fn);
  start();
  return () => fns.delete(fn);
}

function start() {
  if (started || reduced) return;
  const root = document.querySelector<HTMLElement>('.hm');
  if (!root) return;
  started = true;
  let last: number | null = null, vel = 0;
  const loop = () => {
    requestAnimationFrame(loop);
    const top = root.getBoundingClientRect().top;
    const dv = last === null ? 0 : top - last;
    vel += (dv - vel) * 0.18;
    if (top === last && Math.abs(vel) < 0.05) return;
    last = top;
    const info: ScrollInfo = { top, vh: window.innerHeight, vw: window.innerWidth, vel, skew: Math.max(-9, Math.min(9, vel * 0.22)) };
    fns.forEach((f) => f(info));
  };
  requestAnimationFrame(loop);
}

/** Gọi MỘT lần từ trang chủ: --hm-vh, hiện dần, nền đổi màu, thanh tiến độ, chấm theo chuột. */
export function initHome() {
  const root = document.querySelector<HTMLElement>('.hm');
  if (!root) return;
  const setVh = () => root.style.setProperty('--hm-vh', Math.max(520, Math.min(window.innerHeight, 1000)) + 'px');
  setVh();
  window.addEventListener('resize', setVh);

  // Hiện dần: phần tử cùng cha hiện lần lượt.
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  // threshold 0 + lề dưới âm: phần tử đang bị clip-path che kín có tỉ lệ giao = 0, ngưỡng > 0 sẽ không bao giờ kích.
  }), { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  const seen = new Map<Element, number>();
  root.querySelectorAll<HTMLElement>('.hm-rv, .hm-im').forEach((el) => {
    const par = el.parentElement!;
    const n = seen.get(par) ?? 0;
    seen.set(par, n + 1);
    if (!reduced) el.style.transitionDelay = `${Math.min(n, 4) * 0.12}s`; // tối đa 0,48s: lưới nhiều thẻ không phải chờ
    io.observe(el);
  });

  // Nền đổi màu theo khối. Chạy cả khi giảm chuyển động (đổi tức thì, không hiệu ứng): thiếu nó thì
  // khối nền tối hiện chữ tối trên nền kem.
  const bgs = [...root.querySelectorAll<HTMLElement>('[data-bg]')];
  const bar = document.querySelector<HTMLElement>('.hm-prog i');
  let cur: HTMLElement | null = null;
  const paint = (vh: number) => {
    const mid = vh * 0.55;
    let nb: HTMLElement | null = null;
    for (const el of bgs) { const r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) nb = el; }
    // Đã cuộn quá đáy .hm (đang ở chân trang): giữ nền của khối cuối, không thì form xanh mất nền khi còn trên màn.
    if (!nb && root.getBoundingClientRect().bottom <= mid) return;
    if (nb === cur) return;
    cur = nb;
    // Giữa màn không có khối nào khai data-bg (trang con): về nền gốc, không giữ màu khối trước.
    root.style.backgroundColor = nb ? nb.dataset.bg! : '';
    const dark = !!nb && nb.hasAttribute('data-dark');
    root.classList.toggle('hm-dark', dark);
    document.documentElement.classList.toggle('hm-on-dark', dark);
  };
  if (reduced) {
    let tick = false;
    const run = () => { tick = false; paint(window.innerHeight); };
    window.addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    run();
    return;
  }
  onScroll(({ top, vh }) => {
    paint(vh);
    if (bar) bar.style.transform = `scaleX(${Math.max(0, Math.min(1, -top / (root.offsetHeight - vh)))})`;
  });

  const dot = document.querySelector<HTMLElement>('.hm-dot');
  if (dot && hasHover) {
    dot.classList.add('is-on');
    window.addEventListener('pointermove', (e) => {
      dot.style.translate = `${e.clientX}px ${e.clientY}px`;
      dot.classList.toggle('is-big', !!(e.target as Element | null)?.closest?.('[data-cursor="xem"]'));
    }, { passive: true });
    // Nút hút nhẹ theo chuột.
    root.querySelectorAll<HTMLElement>('[data-mag]').forEach((b) => {
      b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`; });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
}
