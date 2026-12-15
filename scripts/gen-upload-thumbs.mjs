/**
 * gen-upload-thumbs.mjs — sinh biến thể thumbnail `-640.webp` cho ảnh upload nặng.
 *
 * Ảnh upload qua admin (≤1600px, ~380KB) được dùng ở CẢ hero lớn LẪN card lưới
 * nhỏ. Card nhỏ không cần bản full → sinh bản 640px (~40-60KB) để `srcset` phục
 * vụ màn nhỏ. Hero giữ bản full.
 *
 * Idempotent: bỏ qua nếu thumb đã mới hơn source. Chạy thủ công sau khi có ảnh
 * mới: `node scripts/gen-upload-thumbs.mjs` (KHÔNG wire vào build để CF deploy
 * không phụ thuộc sharp). Thumb được commit cùng repo.
 *
 * ⚠️ Ảnh admin upload tương lai sẽ KHÔNG tự có thumb (admin chưa sinh -640) →
 * `srcset` trỏ file thiếu sẽ 404 ở candidate 640w, trình duyệt tự fallback về
 * `src` full (degrade an toàn, chỉ mất phần tiết kiệm). Long-term: sinh thumb
 * ngay trong luồng upload admin (lib/imagefield.js).
 */
import sharp from 'sharp';
import { readdirSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..', 'public', 'uploads');

// Folder có ảnh photographic nặng dùng làm card lưới. Bỏ products (line-art
// ~20KB, không đáng).
const FOLDERS = ['phong-mau', 'combos', 'hero', 'projects', 'mau', 'xuong', 'anh-bam', 'buoc', 'blog'];
// Ảnh nền trong suốt: không lấy màu nền chờ (removeAlpha ra màu tối).
const NO_COLOR = new Set(['anh-bam']);
// 640 cho card lưới, 1024 cho ảnh đầu trang trên điện thoại (màn 2x đến 3x).
const SIZES = [{ w: 640, q: 74 }, { w: 1024, q: 74 }];
const IS_THUMB = /-(640|1024)\.webp$/;

let made = 0, skipped = 0, tiny = 0;

for (const folder of FOLDERS) {
  const dir = join(ROOT, folder);
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.webp') || IS_THUMB.test(name)) continue;
    const src = join(dir, name);
    const { width = 0 } = await sharp(src).metadata();
    for (const { w, q } of SIZES) {
      // Bản 640 luôn có (card cũ khai cứng `-640.webp`); bản 1024 chỉ khi ảnh gốc lớn hơn hẳn.
      if (w > 640 && width <= w * 1.1) continue;
      const out = join(dir, name.replace(/\.webp$/, `-${w}.webp`));
      if (existsSync(out) && statSync(out).mtimeMs >= statSync(src).mtimeMs) { skipped++; continue; }
      if (width <= w) { await sharp(src).webp({ quality: 80 }).toFile(out); tiny++; continue; }
      await sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: q }).toFile(out);
      made++;
    }
  }
}

console.log(`\nthumbnails: ${made} tạo mới · ${tiny} copy (đã nhỏ) · ${skipped} bỏ qua (đã mới)`);

// Màu trung bình của từng ảnh → src/data/mau-anh.json. Ảnh chưa tải xong hiện màu này
// thay vì ô be trống (đọc qua uploadColor() trong src/lib/upload-srcset.ts).
const colors = {};
for (const folder of FOLDERS) {
  if (NO_COLOR.has(folder)) continue;
  const dir = join(ROOT, folder);
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith('.webp') || IS_THUMB.test(name)) continue;
    const { data } = await sharp(join(dir, name)).resize(1, 1, { fit: 'cover' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    colors[`/uploads/${folder}/${name}`] = '#' + [...data].map((v) => v.toString(16).padStart(2, '0')).join('');
  }
}
const OUT = resolve(__dirname, '..', 'src', 'data', 'mau-anh.json');
writeFileSync(OUT, JSON.stringify(colors, null, 1) + '\n');
console.log(`màu ảnh: ${Object.keys(colors).length} ảnh → src/data/mau-anh.json`);
