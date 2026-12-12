/**
 * srcset cho ảnh tự host trong /uploads/ (bản `-640`, `-1024` sinh bởi `npm run thumbs`).
 * Chạy lúc build: CHỈ khai bản nhỏ khi file có thật, nên ảnh mới upload chưa có thumb
 * vẫn hiện bình thường bằng ảnh gốc (không 404).
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const PUBLIC = join(process.cwd(), 'public');

/** Bề rộng ảnh WebP đọc từ header (không cần sharp). */
function webpWidth(file: string): number | null {
  const b = readFileSync(file);
  if (b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8 ') return b.readUInt16LE(26) & 0x3fff;
  if (kind === 'VP8L') return (b.readUInt32LE(21) & 0x3fff) + 1;
  if (kind === 'VP8X') return 1 + b.readUIntLE(24, 3);
  return null;
}

const cache = new Map<string, string | undefined>();

export function uploadSrcset(src?: string): string | undefined {
  if (!src || !src.startsWith('/uploads/') || !src.endsWith('.webp')) return undefined;
  if (cache.has(src)) return cache.get(src);
  const full = join(PUBLIC, src);
  const parts = [640, 1024]
    .map((w) => ({ w, url: src.replace(/\.webp$/, `-${w}.webp`) }))
    .filter((x) => existsSync(join(PUBLIC, x.url)));
  let out: string | undefined;
  const w = existsSync(full) && parts.length ? webpWidth(full) : null;
  if (w && w > 640) out = [...parts.map((x) => `${x.url} ${x.w}w`), `${src} ${w}w`].join(', ');
  cache.set(src, out);
  return out;
}
