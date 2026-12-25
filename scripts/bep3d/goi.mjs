/** Đóng gói ánh sáng đã nướng thành ảnh webp cho web. Chạy: node scripts/bep3d/goi.mjs <canh | ngu | khach> <file .raw> [đuôi tên bản, mặc định v1] [thư mục ra]
 * Giá trị lưu = căn bậc hai(sáng / TRAN) × 255; trang web bình phương lại. Đổi ánh sáng thì ĐỔI đuôi tên để khách không xem bản cũ. */
import sharp from 'sharp';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LM, TRAN, RONG_DINH } from '../../src/lib/bep3d/khoi.js';
const [phong, vao, ban = 'v1', noi] = process.argv.slice(2), C = (await import(`../../src/lib/bep3d/${phong}.js`)).dung(), H = Math.ceil(C.caoDung), b = readFileSync(vao), F = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
const ra = noi ? `${noi}/` : fileURLToPath(new URL(`../../public/bep3d/${phong === 'canh' ? '' : `${phong}/`}`, import.meta.url)), hd = Math.ceil(C.soDinh / RONG_DINH);
if (F.length !== (LM * H + C.soDinh) * 6) throw new Error('File nướng không khớp hình hiện tại, phải nướng lại.');
mkdirSync(ra, { recursive: true }); let cat = 0; const xep = (tu, n, w, h, k) => { const o = Buffer.alloc(w * h * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const v = Math.max(0, F[(tu + i) * 6 + k + c]) / TRAN; if (v > 1) cat++; o[i * 3 + c] = Math.round(255 * Math.sqrt(Math.min(1, v))); } return sharp(o, { raw: { width: w, height: h, channels: 3 } }); };
for (const [ten, k] of [['ngay', 0], ['den', 3]]) {
  const a = `${ra}sang-${ten}-${ban}.webp`, d = `${ra}dinh-${ten}-${ban}.webp`;
  await xep(0, LM * H, LM, H, k).webp({ quality: 98, smartSubsample: true, effort: 6 }).toFile(a); await xep(LM * H, C.soDinh, RONG_DINH, hd, k).webp({ nearLossless: true, quality: 60, effort: 6 }).toFile(d);
  console.log(ten, (statSync(a).size / 1024).toFixed(0), 'KB ·', (statSync(d).size / 1024).toFixed(0), 'KB');
}
console.log('điểm quá trần:', cat);
