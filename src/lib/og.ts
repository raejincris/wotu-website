import { existsSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Ảnh chia sẻ (Zalo, Facebook) theo đường dẫn: public/og/<khoá>.jpg, sinh bởi scripts/gen-og.mjs.
 * /studio/dich-vu/ → studio-dich-vu.jpg, / → trang-chu.jpg. Không có ảnh riêng thì dùng /og.png. Chạy lúc build.
 */
export function ogTheoTrang(pathname: string): string {
  const khoa = pathname.replace(/^\/+|\/+$/g, '').replace(/\//g, '-') || 'trang-chu';
  return existsSync(join(process.cwd(), 'public', 'og', `${khoa}.jpg`)) ? `/og/${khoa}.jpg` : '/og.png';
}
