// Vẽ 3 phòng isometric cho khối "Ảnh bấm được" trên trang chủ (anh Cris chốt 14/12/2026:
// dùng hình vẽ, không dùng ảnh công trình). Chạy: node scripts/gen-anh-bam.mjs [--cham]
// Ra public/uploads/anh-bam/<phong>.webp (nền trong suốt) rồi `npm run thumbs`.
// In ra toạ độ chấm (% bề ngang / bề cao) để chép vào src/data/anh-bam.yml.
// --cham: xuất thêm <phong>-cham.png có vẽ chấm để soát vị trí (đừng commit).
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shade, room, render, shell, plant, CAP, TERRA, OAK, OAK_L, INK, GREEN } from './lib/iso.mjs';

const OUT = fileURLToPath(new URL('../public/uploads/anh-bam/', import.meta.url));
const CHAM = process.argv.includes('--cham');
mkdirSync(OUT, { recursive: true });
// ---------- PHÒNG KHÁCH ----------
function phongKhach() {
  const R = room(11, 9.5, 6.6), a = R.api;
  shell(a, R, '#E3CFB3');
  // ốp phẳng tường phải
  const OP = '#F6F0E7';
  a.box(2.2, 10.6, 0, 0.16, 0, 6.6, OP, { noTop: true });
  for (let x = 3.6; x < 10.6; x += 1.4) a.line([x, 0.16, 0], [x, 0.16, 6.6], shade(OP, -0.1), 1.1);
  // lam sóng tường trái
  const LAM = '#E4D6C2';
  a.box(0, 0.2, 1.4, 8.6, 0, 6.6, LAM, { noTop: true });
  for (let y = 1.55; y < 8.6; y += 0.3) {
    a.poly([[0.2, y, 0], [0.2, y + 0.15, 0], [0.2, y + 0.15, 6.6], [0.2, y, 6.6]], shade(LAM, -0.09));
  }
  a.raw('');
  // TV + kệ TV
  a.box(4.4, 8.6, 0.16, 0.3, 2.9, 5.3, INK, { top: '#3a332e', fx: '#1f1a17' });
  a.poly([[4.55, 0.3, 3.05], [8.45, 0.3, 3.05], [8.45, 0.3, 5.15], [4.55, 0.3, 5.15]], '#3B3430');
  a.shadow(3.4, 9.9, 0.2, 1.25, 0.1);
  a.box(3.4, 9.9, 0.16, 1.25, 0.55, 1.25, OAK);
  for (let x = 5.0; x < 9.9; x += 1.63) a.line([x, 1.25, 0.6], [x, 1.25, 1.2], shade(OAK, -0.2), 1.2);
  a.line([3.5, 1.25, 0.55], [9.8, 1.25, 0.55], 'rgba(255,214,160,.9)', 5, 'filter="url(#glow)"');
  // cây góc
  plant(a, 1.2, 0.95, 0.95);
  // thảm + bàn trà
  a.poly([[3.6, 3.2, 0.01], [8.6, 3.2, 0.01], [8.6, 8.4, 0.01], [3.6, 8.4, 0.01]], '#EDE3D4');
  a.poly([[3.85, 3.45, 0.012], [8.35, 3.45, 0.012], [8.35, 8.15, 0.012], [3.85, 8.15, 0.012]], 'none', `stroke="${shade('#EDE3D4', -0.1)}" stroke-width="1.4"`);
  a.shadow(5.2, 6.9, 5.0, 6.7, 0.12);
  a.cyl(6.05, 5.85, 0, 0.75, 0.9, OAK_L);
  a.cyl(6.4, 5.6, 0.75, 1.05, 0.22, TERRA);
  // sofa sát lam sóng
  const SF = '#D2C1A9';
  a.shadow(0.5, 3.1, 2.1, 7.8, 0.16);
  a.box(0.5, 3.1, 2.1, 7.8, 0.15, 0.95, shade(SF, -0.05));
  a.box(0.5, 1.15, 2.1, 7.8, 0.95, 2.55, SF);
  a.box(0.5, 3.1, 2.1, 2.55, 0.95, 1.85, SF);
  for (const [y0, y1] of [[2.55, 4.3], [4.3, 6.05], [6.05, 7.35]]) a.box(1.15, 3.05, y0 + 0.03, y1 - 0.03, 0.95, 1.4, shade(SF, 0.08));
  a.box(1.15, 1.5, 3.0, 4.0, 1.4, 2.3, TERRA);
  a.box(1.15, 1.5, 6.1, 7.0, 1.4, 2.25, '#E9DFCF');
  a.box(0.5, 3.1, 7.35, 7.8, 0.95, 1.85, SF);
  // đèn cây
  a.ell(1.0, 8.75, 0.02, 0.35, shade(INK, 0.2));
  a.line([1.0, 8.75, 0], [1.0, 8.75, 4.3], INK, 2.2);
  a.cyl(1.0, 8.75, 4.2, 4.9, 0.45, '#F3E7D3');
  R.api.spot('lam', [0.2, 5.1, 4.4]);
  R.api.spot('opPhang', [3.0, 0.16, 4.6]);
  R.api.spot('keTv', [6.6, 1.25, 0.9]);
  return R;
}

// ---------- PHÒNG NGỦ ----------
function phongNgu() {
  const R = room(11, 9.5, 6.6), a = R.api;
  shell(a, R, '#DFC9AB');
  // ốp tường đầu giường (tường phải), LED hắt phía sau mép trên
  const OP = '#D8BF9C';
  a.line([3.0, 0.05, 6.3], [10.6, 0.05, 6.3], 'rgba(255,205,140,.95)', 12, 'filter="url(#glow)"');
  a.box(3.0, 10.6, 0, 0.18, 0, 6.2, OP, { top: shade(OP, 0.15) });
  for (let x = 4.9; x < 10.6; x += 1.9) a.line([x, 0.18, 0], [x, 0.18, 6.2], shade(OP, -0.1), 1.1);
  // tủ áo kịch trần (tường trái)
  const TA = '#E9DDCB';
  a.shadow(0, 1.55, 0.7, 6.9, 0.12);
  a.box(0, 1.55, 0.7, 6.9, 0, 6.6, TA, { fx: shade(TA, -0.06), top: shade(TA, 0.25) });
  a.poly([[1.55, 0.7, 0], [1.55, 6.9, 0], [1.55, 6.9, 0.18], [1.55, 0.7, 0.18]], shade(TA, -0.25));
  for (let y = 0.7 + 1.24, i = 1; i < 5; i++, y += 1.24) a.line([1.55, y, 0.18], [1.55, y, 6.6], shade(TA, -0.22), 1.3);
  // một cánh kính
  a.poly([[1.56, 4.42, 0.45], [1.56, 5.5, 0.45], [1.56, 5.5, 6.3], [1.56, 4.42, 6.3]], '#B9B8AE');
  for (let z = 1.6; z < 6.3; z += 1.15) a.line([1.565, 4.42, z], [1.565, 5.5, z], '#A2A096', 1);
  for (const y of [1.85, 2.05, 3.1, 3.3, 5.7, 5.9]) a.line([1.57, y, 2.7], [1.57, y, 3.6], shade(TA, -0.4), 1.6);
  // tab đầu giường
  const tab = (x0) => {
    a.shadow(x0, x0 + 1.05, 0.18, 1.2, 0.1);
    a.box(x0, x0 + 1.05, 0.18, 1.2, 0, 1.35, OAK);
    a.line([x0 + 0.05, 1.2, 0.68], [x0 + 1.0, 1.2, 0.68], shade(OAK, -0.22), 1.2);
    a.line([x0 + 0.4, 1.2, 1.0], [x0 + 0.65, 1.2, 1.0], shade(OAK, -0.4), 1.6);
    a.line([x0 + 0.4, 1.2, 0.36], [x0 + 0.65, 1.2, 0.36], shade(OAK, -0.4), 1.6);
    a.cyl(x0 + 0.5, 0.65, 1.35, 1.75, 0.16, shade(INK, 0.25));
    a.cyl(x0 + 0.5, 0.65, 1.75, 2.3, 0.33, '#F4E9D7');
  };
  tab(3.3);
  a.poly([[3.9, 5.2, 0.01], [9.6, 5.2, 0.01], [9.6, 8.7, 0.01], [3.9, 8.7, 0.01]], '#EEE4D5');
  a.poly([[4.15, 5.45, 0.012], [9.35, 5.45, 0.012], [9.35, 8.45, 0.012], [4.15, 8.45, 0.012]], 'none', `stroke="${shade('#EEE4D5', -0.1)}" stroke-width="1.4"`);
  // giường
  const NEM = '#CBB79B';
  a.box(4.55, 8.95, 0.18, 0.6, 0, 3.05, NEM, { top: shade(NEM, 0.12) });
  for (let x = 5.1; x < 8.95; x += 0.55) for (let z = 1.75; z < 3.0; z += 0.42) a.ell(x, 0.6, z, 0.035, shade(NEM, -0.25));
  a.shadow(4.55, 8.95, 0.6, 6.5, 0.16);
  a.box(4.55, 8.95, 0.6, 6.5, 0.1, 0.95, OAK_L);
  a.box(4.7, 8.8, 0.65, 6.4, 0.95, 1.5, '#F7F2EA');
  a.box(4.95, 6.6, 0.75, 1.55, 1.5, 1.95, '#FFFDF8');
  a.box(6.85, 8.5, 0.75, 1.55, 1.5, 1.95, '#FFFDF8');
  a.box(4.65, 8.85, 2.5, 6.45, 1.5, 1.62, '#E6D9C6');
  a.box(4.62, 8.88, 4.8, 5.7, 1.62, 1.68, TERRA);
  tab(9.25);
  plant(a, 10.2, 8.6, 0.85);
  R.api.spot('tuAo', [1.55, 2.6, 3.9]);
  R.api.spot('opTuong', [10.0, 0.18, 4.6]);
  R.api.spot('nem', [6.75, 0.6, 2.6]);
  R.api.spot('tab', [9.78, 1.2, 1.0]);
  R.api.spot('giuong', [8.95, 4.2, 0.55]);
  return R;
}

// ---------- BẾP ----------
function bep() {
  const R = room(11, 9.5, 6.6), a = R.api;
  shell(a, R, '#E6DDD0', 'tile');
  const TB = '#F5F1EA', DA = '#ECE9E4', KINH = '#D3DDDA';
  // kính ốp tường (2 tường)
  a.poly([[1.85, 0.02, 2.8], [10.2, 0.02, 2.8], [10.2, 0.02, 4.2], [1.85, 0.02, 4.2]], KINH);
  a.poly([[0.02, 1.0, 2.8], [0.02, 7.4, 2.8], [0.02, 7.4, 4.2], [0.02, 1.0, 4.2]], shade(KINH, 0.05));
  for (let x = 3; x < 10; x += 2.2) a.line([x, 0.025, 2.9], [x + 0.6, 0.025, 4.1], 'rgba(255,255,255,.55)', 3);
  // tủ dưới tường phải
  a.shadow(1.85, 10.2, 0, 1.85, 0.12);
  a.box(0, 10.05, 0, 1.7, 0, 0.25, shade(TB, -0.3));
  a.box(0, 10.2, 0, 1.85, 0.25, 2.62, TB);
  for (let x = 1.85 + 1.39, i = 1; i < 6; i++, x += 1.39) a.line([x, 1.85, 0.25], [x, 1.85, 2.62], shade(TB, -0.16), 1.2);
  for (let x = 1.85 + 0.45, i = 0; i < 6; i++, x += 1.39) a.line([x, 1.86, 2.3], [x + 0.5, 1.86, 2.3], shade(TB, -0.4), 1.8);
  // tủ dưới chạy dọc tường trái
  a.shadow(0, 1.85, 1.85, 7.4, 0.12);
  a.box(0, 1.7, 1.85, 7.25, 0, 0.25, shade(TB, -0.3));
  a.box(0, 1.85, 1.85, 7.4, 0.25, 2.62, TB, { fx: shade(TB, -0.04) });
  for (let y = 1.85 + 1.39, i = 1; i < 4; i++, y += 1.39) a.line([1.85, y, 0.25], [1.85, y, 2.62], shade(TB, -0.16), 1.2);
  // mặt đá chữ L
  a.box(0, 10.3, 0, 1.95, 2.62, 2.8, DA, { top: '#F4F2EE' });
  a.box(0, 1.95, 1.95, 7.5, 2.62, 2.8, DA, { top: '#F4F2EE' });
  for (const [p, q] of [[[0.5, 3.2], [1.6, 4.6]], [[3.8, 0.3], [6.2, 1.5]], [[7.5, 0.5], [9.6, 1.4]]]) a.line([p[0], p[1], 2.81], [q[0], q[1], 2.81], 'rgba(190,185,176,.6)', 1.2);
  // chậu rửa + bếp từ
  a.poly([[3.0, 0.35, 2.81], [4.5, 0.35, 2.81], [4.5, 1.45, 2.81], [3.0, 1.45, 2.81]], '#C9C6C0');
  a.poly([[3.12, 0.47, 2.812], [4.38, 0.47, 2.812], [4.38, 1.33, 2.812], [3.12, 1.33, 2.812]], '#B4B0A9');
  a.line([3.75, 0.2, 2.8], [3.75, 0.2, 3.7], '#8E8A84', 3); a.line([3.75, 0.2, 3.7], [3.75, 0.7, 3.7], '#8E8A84', 3);
  a.poly([[6.4, 0.3, 2.81], [8.2, 0.3, 2.81], [8.2, 1.5, 2.81], [6.4, 1.5, 2.81]], INK);
  for (const [cx, cy] of [[6.9, 0.65], [7.7, 0.65], [6.9, 1.15], [7.7, 1.15]]) a.ell(cx, cy, 2.815, 0.2, 'none', `stroke="#56504b" stroke-width="1.2"`);
  // tủ trên kịch trần (2 tường) + LED dưới tủ
  a.box(0, 10.2, 0, 1.0, 4.2, 6.6, TB, { top: shade(TB, 0.3) });
  for (let x = 1.0 + 1.53, i = 1; i < 6; i++, x += 1.53) a.line([x, 1.0, 4.2], [x, 1.0, 6.6], shade(TB, -0.16), 1.2);
  a.box(0, 1.0, 1.0, 7.4, 4.2, 6.6, TB, { fx: shade(TB, -0.04), top: shade(TB, 0.3) });
  for (let y = 1.0 + 1.6, i = 1; i < 4; i++, y += 1.6) a.line([1.0, y, 4.2], [1.0, y, 6.6], shade(TB, -0.16), 1.2);
  a.line([1.1, 1.0, 4.18], [10.1, 1.0, 4.18], 'rgba(255,210,150,.95)', 6, 'filter="url(#glow)"');
  a.line([1.1, 1.0, 4.18], [10.1, 1.0, 4.18], '#FFE7C4', 1.6);
  a.line([1.0, 1.1, 4.18], [1.0, 7.3, 4.18], 'rgba(255,210,150,.95)', 6, 'filter="url(#glow)"');
  // bàn ăn + ghế + đèn thả
  const chair = (x, y, back) => {
    a.shadow(x, x + 0.9, y, y + 0.9, 0.1);
    const L = shade(OAK, -0.12);
    if (back === 'far') a.box(x, x + 0.9, y, y + 0.12, 1.25, 2.6, OAK);
    for (const [lx, ly] of [[x, y], [x + 0.78, y], [x, y + 0.78], [x + 0.78, y + 0.78]]) a.box(lx, lx + 0.12, ly, ly + 0.12, 0, 1.1, L);
    a.box(x, x + 0.9, y, y + 0.9, 1.1, 1.25, OAK);
    if (back === 'near') a.box(x, x + 0.9, y + 0.78, y + 0.9, 1.25, 2.6, OAK);
  };
  chair(5.0, 4.0, 'far'); chair(7.0, 4.0, 'far');
  a.shadow(4.5, 8.9, 4.8, 7.0, 0.14);
  for (const [x, y] of [[4.65, 4.95], [8.6, 4.95], [4.65, 6.75], [8.6, 6.75]]) a.box(x, x + 0.15, y, y + 0.15, 0, 2.0, shade(OAK, -0.1));
  a.box(4.5, 8.9, 4.8, 7.0, 2.0, 2.18, OAK_L);
  a.cyl(5.7, 5.9, 2.18, 2.6, 0.22, TERRA);
  chair(5.0, 7.15, 'near'); chair(7.0, 7.15, 'near');
  a.line([6.7, 5.9, 6.6], [6.7, 5.9, 4.6], INK, 1.4);
  a.cyl(6.7, 5.9, 4.1, 4.6, 0.5, TERRA);
  plant(a, 10.1, 3.0, 0.8);
  R.api.spot('tuTren', [6.0, 1.0, 5.5]);
  R.api.spot('tuDuoi', [7.6, 1.85, 1.4]);
  R.api.spot('mat', [5.2, 1.2, 2.8]);
  R.api.spot('kinh', [9.4, 0.02, 3.5]);
  R.api.spot('led', [1.0, 4.9, 4.18]);
  return R;
}

const out = {};
for (const [name, fn] of [['phong-khach', phongKhach], ['phong-ngu', phongNgu], ['bep', bep]]) {
  const { svg, spots, CW, CH } = render(fn());
  await sharp(Buffer.from(svg)).webp({ quality: 90, alphaQuality: 90 }).toFile(join(OUT, name + '.webp'));
  out[name] = spots;
  const dots = spots.map((p) => `<circle cx="${p.x * CW / 100}" cy="${p.y * CH / 100}" r="14" fill="#BD6B4C" stroke="#fff" stroke-width="4"/>`).join('');
  if (CHAM) await sharp(Buffer.from(svg.replace('</svg>', dots + '</svg>'))).png().toFile(join(OUT, name + '-cham.png'));
}
console.log(JSON.stringify(out, null, 1));
