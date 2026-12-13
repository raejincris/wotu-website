/* WOTU Shop — cart + favorite store (client-side localStorage).
 *
 * Đây là mini-cart cho concept retail: chưa có backend / payment.
 * Dữ liệu persist trong localStorage, sync giữa các tab qua `storage` event.
 * Các page subscribe qua `onChange` để update UI khi cart đổi.
 */

const CART_KEY = 'wotu-shop-cart-v1';
const FAV_KEY = 'wotu-shop-fav-v1';
const RECENT_KEY = 'wotu-shop-recent-v1';
const COMPARE_KEY = 'wotu-shop-compare-v1';
const RECENT_MAX = 8;
const COMPARE_MAX = 3;

export interface CartItem {
  id: string;
  name: string;
  price: number;
  img?: string;
  variant?: string;
  qty: number;
}

type Listener = () => void;
const listeners = new Set<Listener>();
/* Map Listener → wrapped storage handler, dùng để remove đúng handler khi
 * unsubscribe (tránh leak multiple listeners khi onChange gọi nhiều lần). */
const storageHandlers = new WeakMap<Listener, (e: StorageEvent) => void>();

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function readCart(): CartItem[] {
  if (typeof localStorage === 'undefined') return [];
  return safeParse<CartItem[]>(localStorage.getItem(CART_KEY), []);
}

function writeCart(items: CartItem[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  notify();
}

function readFav(): string[] {
  if (typeof localStorage === 'undefined') return [];
  return safeParse<string[]>(localStorage.getItem(FAV_KEY), []);
}

function writeFav(ids: string[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(FAV_KEY, JSON.stringify(ids));
  notify();
}

function notify(): void {
  listeners.forEach((l) => {
    try { l(); } catch { /* swallow */ }
  });
}

export function getCart(): CartItem[] {
  return readCart();
}

export function addToCart(
  item: Omit<CartItem, 'qty'>,
  qty = 1,
): void {
  const items = readCart();
  const existing = items.find((x) => x.id === item.id && x.variant === item.variant);
  if (existing) {
    existing.qty += qty;
  } else {
    items.push({ ...item, qty });
  }
  writeCart(items);
}

/** Thêm nhiều sản phẩm 1 lần (wishlist "Thêm hết vào giỏ") — 1 write + 1 notify thay vì N. */
export function addManyToCart(newItems: Omit<CartItem, 'qty'>[]): void {
  if (!newItems.length) return;
  const items = readCart();
  for (const item of newItems) {
    const existing = items.find((x) => x.id === item.id && x.variant === item.variant);
    if (existing) existing.qty += 1;
    else items.push({ ...item, qty: 1 });
  }
  writeCart(items);
}

export function removeFromCart(id: string, variant?: string): void {
  const items = readCart().filter(
    (x) => !(x.id === id && x.variant === variant),
  );
  writeCart(items);
}

export function updateQty(id: string, qty: number, variant?: string): void {
  if (qty <= 0) {
    removeFromCart(id, variant);
    return;
  }
  const items = readCart();
  const it = items.find((x) => x.id === id && x.variant === variant);
  if (it) {
    it.qty = qty;
    writeCart(items);
  }
}

export function clearCart(): void {
  writeCart([]);
}

export function getCartCount(): number {
  return readCart().reduce((sum, x) => sum + x.qty, 0);
}

export function getCartTotal(): number {
  return readCart().reduce((sum, x) => sum + x.price * x.qty, 0);
}

export function getFavorites(): string[] {
  return readFav();
}

/** Xoá toàn bộ favorites — 1 write thay vì N (toggle từng cái). */
export function clearFavorites(): void {
  writeFav([]);
}

export function isFavorite(id: string): boolean {
  return readFav().includes(id);
}

export function toggleFavorite(id: string): boolean {
  const ids = readFav();
  const i = ids.indexOf(id);
  if (i >= 0) {
    ids.splice(i, 1);
    writeFav(ids);
    return false;
  }
  ids.push(id);
  writeFav(ids);
  return true;
}

export function getFavoriteCount(): number {
  return readFav().length;
}

/* ── "Đã xem gần đây" — MRU list id sản phẩm/combo, cap RECENT_MAX. ──
 * KHÔNG notify(): chỉ ghi lịch sử xem, không cần re-render cart/badge UI. */
export function recordView(id: string): void {
  if (typeof localStorage === 'undefined' || !id) return;
  const ids = safeParse<string[]>(localStorage.getItem(RECENT_KEY), []).filter((x) => x !== id);
  ids.unshift(id);
  localStorage.setItem(RECENT_KEY, JSON.stringify(ids.slice(0, RECENT_MAX)));
}

export function getRecent(): string[] {
  if (typeof localStorage === 'undefined') return [];
  return safeParse<string[]>(localStorage.getItem(RECENT_KEY), []);
}

/* ── So sánh sản phẩm — danh sách id, cap COMPARE_MAX. notify() để bar/checkbox
 * cập nhật reactive qua onChange. ── */
export const COMPARE_LIMIT = COMPARE_MAX;

function readCompare(): string[] {
  if (typeof localStorage === 'undefined') return [];
  return safeParse<string[]>(localStorage.getItem(COMPARE_KEY), []);
}

function writeCompare(ids: string[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(COMPARE_KEY, JSON.stringify(ids));
  notify();
}

export function getCompare(): string[] {
  return readCompare();
}

export function isComparing(id: string): boolean {
  return readCompare().includes(id);
}

/** Toggle id trong danh sách so sánh. Trả về 'added' | 'removed' | 'full'. */
export function toggleCompare(id: string): 'added' | 'removed' | 'full' {
  const ids = readCompare();
  const i = ids.indexOf(id);
  if (i >= 0) {
    ids.splice(i, 1);
    writeCompare(ids);
    return 'removed';
  }
  if (ids.length >= COMPARE_MAX) return 'full';
  ids.push(id);
  writeCompare(ids);
  return 'added';
}

export function clearCompare(): void {
  writeCompare([]);
}

/** Subscribe to any cart/favorite change. Returns unsubscribe.
 *  Idempotent: gọi cùng cb nhiều lần chỉ đăng ký 1 lần. */
export function onChange(cb: Listener): () => void {
  if (listeners.has(cb)) {
    // Already subscribed — return existing unsub
    return () => {
      listeners.delete(cb);
      const handler = storageHandlers.get(cb);
      if (handler && typeof window !== 'undefined') {
        window.removeEventListener('storage', handler);
        storageHandlers.delete(cb);
      }
    };
  }
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CART_KEY || e.key === FAV_KEY || e.key === COMPARE_KEY) cb();
  };
  storageHandlers.set(cb, onStorage);
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    listeners.delete(cb);
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
      storageHandlers.delete(cb);
    }
  };
}

export function formatPrice(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(value) + 'đ';
}

/** Parse "6.900.000đ" → 6900000 (used khi data hardcode trong markup). */
export function parsePriceString(s: string): number {
  return Number(s.replace(/[^\d]/g, '')) || 0;
}

/** Thông báo nổi: dùng chung module src/lib/toast.ts (một kiểu cho cả site). */
export { toast } from './toast';
