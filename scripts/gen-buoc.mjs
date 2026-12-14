// Vẽ 5 cảnh isometric cho khối "Từ lúc gọi đến lúc dọn vào" (trang chủ, story.steps).
// Anh Cris chốt 14/12/2026: dùng hình vẽ thay ảnh thực tế. Chạy: node scripts/gen-buoc.mjs
// Ra public/uploads/buoc/b1..b5.webp (1200×1200, nền kem đặc) rồi `npm run thumbs`.
// Khung ảnh trên web cắt kiểu "cover" (dọc trên máy tính, ngang trên điện thoại),
// nên cảnh nằm giữa, chừa lề rộng: cắt mép nào cũng chỉ mất nền.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shade, room, render, shell, plant, TERRA, OAK, OAK_L, INK } from './lib/iso.mjs';

const OUT = fileURLToPath(new URL('../public/uploads/buoc/', import.meta.url));
mkdirSync(OUT, { recursive: true });
const BG = '#F8F1E6', PAPER = '#FFFDF8', STEEL = '#8F8A84', LINE = '#B9AE9F';

// Bệ đỡ chung cho cảnh không có tường
function platform(a, W, D, col = '#EADCC6') {
  a.box(0, W, 0, D, -0.35, 0, col, { top: col, fy: shade(col, -0.18), fx: shade(col, -0.28) });
}

// 1. Đo nhà, báo giá, duyệt bản vẽ
function b1() {
  const R = room(10, 8, 0), a = R.api;
  platform(a, 10, 8);
  // bản vẽ trải trên bệ
  a.shadow(0.8, 6.0, 0.8, 5.6, 0.1);
  a.box(0.8, 6.0, 0.8, 5.6, 0, 0.04, PAPER);
  const L = (p, q, c = '#7C8C93', w = 1.6) => a.line([p[0], p[1], 0.05], [q[0], q[1], 0.05], c, w);
  // mặt bằng: tường, cửa, tủ
  L([1.6, 1.6], [5.2, 1.6], INK, 3); L([1.6, 1.6], [1.6, 4.8], INK, 3); L([5.2, 1.6], [5.2, 4.8], INK, 3); L([1.6, 4.8], [3.0, 4.8], INK, 3); L([3.9, 4.8], [5.2, 4.8], INK, 3);
  a.poly([[1.75, 1.75, 0.05], [4.2, 1.75, 0.05], [4.2, 2.35, 0.05], [1.75, 2.35, 0.05]], '#E9DCC8');
  for (let x = 2.36; x < 4.2; x += 0.61) L([x, 1.75], [x, 2.35], '#B79F7F', 1.2);
  a.poly([[4.45, 2.1, 0.05], [5.05, 2.1, 0.05], [5.05, 4.3, 0.05], [4.45, 4.3, 0.05]], '#E9DCC8');
  // đường kích thước màu đất
  L([1.6, 1.15], [5.2, 1.15], TERRA, 1.6); L([1.6, 1.0], [1.6, 1.3], TERRA, 1.6); L([5.2, 1.0], [5.2, 1.3], TERRA, 1.6);
  L([1.15, 1.6], [1.15, 4.8], TERRA, 1.6); L([1.0, 1.6], [1.3, 1.6], TERRA, 1.6); L([1.0, 4.8], [1.3, 4.8], TERRA, 1.6);
  // thước cuộn + dây thước
  a.poly([[1.2, 6.25, 0.02], [5.4, 6.25, 0.02], [5.4, 6.6, 0.02], [1.2, 6.6, 0.02]], '#E8C35A');
  for (let x = 1.5; x < 5.4; x += 0.3) a.line([x, 6.25, 0.025], [x, x % 1.2 < 0.31 ? 6.48 : 6.38, 0.025], '#7A6520', 1);
  a.shadow(0.2, 1.3, 5.9, 7.0, 0.14);
  a.box(0.2, 1.3, 5.9, 7.0, 0, 0.95, TERRA);
  a.ell(0.75, 6.45, 0.96, 0.32, shade(TERRA, -0.2));
  // máy tính mở phối cảnh 3D
  a.shadow(6.5, 9.3, 0.9, 2.9, 0.14);
  a.box(6.5, 9.3, 0.9, 2.9, 0, 0.12, '#C9C4BD');
  a.poly([[6.8, 1.3, 0.13], [9.0, 1.3, 0.13], [9.0, 2.6, 0.13], [6.8, 2.6, 0.13]], '#B5AFA7');
  a.box(6.5, 9.3, 0.82, 0.92, 0.12, 2.05, '#B8B2AA', { fx: '#A39D95' });
  a.poly([[6.62, 0.92, 0.25], [9.18, 0.92, 0.25], [9.18, 0.92, 1.93], [6.62, 0.92, 1.93]], '#2F2A27');
  // hình tủ nhỏ trên màn
  a.poly([[7.3, 0.921, 0.55], [8.5, 0.921, 0.55], [8.5, 0.921, 1.6], [7.3, 0.921, 1.6]], '#E9DCC8');
  a.poly([[7.3, 0.921, 0.55], [7.9, 0.921, 0.55], [7.9, 0.921, 1.6], [7.3, 0.921, 1.6]], OAK_L);
  a.line([7.9, 0.922, 0.55], [7.9, 0.922, 1.6], '#9C8467', 1.2);
  // tờ báo giá từng dòng
  a.shadow(6.5, 9.2, 3.6, 7.2, 0.1);
  a.box(6.5, 9.2, 3.6, 7.2, 0, 0.04, PAPER);
  for (let i = 0; i < 7; i++) {
    const y = 4.05 + i * 0.4;
    a.line([6.8, y, 0.05], [8.1, y, 0.05], LINE, 1.6);
    a.line([8.4, y, 0.05], [8.9, y, 0.05], LINE, 1.6);
  }
  a.line([6.8, 6.85, 0.05], [8.9, 6.85, 0.05], TERRA, 2.6);
  // bút chì
  a.box(5.6, 5.75, 5.9, 7.6, 0.04, 0.19, '#E8C35A');
  a.box(5.6, 5.75, 7.6, 7.85, 0.04, 0.19, OAK_L);
  return R;
}

// 2. Cắt ván bằng máy CNC
function b2() {
  const R = room(11, 8, 0), a = R.api;
  platform(a, 11, 8);
  const FR = '#5E5954', BED = '#D9D3C9';
  a.shadow(0.6, 7.8, 0.8, 6.8, 0.16);
  // chân + khung
  for (const [x, y] of [[0.6, 0.8], [7.4, 0.8], [0.6, 6.4], [7.4, 6.4]]) a.box(x, x + 0.4, y, y + 0.4, 0, 1.3, FR);
  a.box(0.6, 7.8, 0.8, 6.8, 1.3, 1.7, FR, { top: BED });
  // tấm ván trên bàn, vẽ sẵn đường cắt
  a.box(1.0, 7.4, 1.2, 6.4, 1.7, 1.86, OAK_L);
  const cut = (x0, x1, y0, y1) => { const z = 1.87, c = shade(OAK_L, -0.3); a.line([x0, y0, z], [x1, y0, z], c, 1.4); a.line([x1, y0, z], [x1, y1, z], c, 1.4); a.line([x1, y1, z], [x0, y1, z], c, 1.4); a.line([x0, y1, z], [x0, y0, z], c, 1.4); };
  cut(1.3, 3.6, 1.5, 3.6); cut(1.3, 3.6, 3.9, 6.1); cut(3.9, 7.1, 1.5, 2.6); cut(3.9, 5.4, 2.9, 6.1);
  // một chi tiết đã cắt xong, đang chờ lấy ra (lệch lên một chút)
  a.box(5.7, 7.1, 2.9, 6.1, 1.86, 2.0, shade(OAK_L, 0.12));
  a.poly([[6.1, 5.6, 2.01], [6.7, 5.6, 2.01], [6.7, 5.9, 2.01], [6.1, 5.9, 2.01]], '#FFFFFF');
  // cầu trục
  const GT = '#3E3935';
  a.box(4.4, 5.0, 0.5, 0.9, 1.7, 3.9, GT);
  a.box(4.4, 5.0, 0.5, 7.1, 3.9, 4.5, GT, { top: shade(GT, 0.2) });
  // đầu cắt màu đất + mũi dao
  a.line([4.7, 3.3, 3.0], [4.7, 3.3, 1.88], '#C9C4BD', 4);
  a.box(4.2, 5.2, 2.8, 3.8, 2.7, 3.9, TERRA);
  a.ell(4.7, 3.3, 1.9, 0.28, 'rgba(255,230,190,.8)', 'filter="url(#glow)"');
  a.box(4.4, 5.0, 6.7, 7.1, 1.7, 3.9, GT);
  // chồng ván đã cắt, dán nhãn mã từng tấm
  a.shadow(8.4, 10.4, 1.2, 4.2, 0.14);
  for (let i = 0; i < 5; i++) {
    const z = i * 0.22;
    a.box(8.4, 10.4, 1.2, 4.2, z, z + 0.2, i % 2 ? OAK_L : shade(OAK_L, 0.08));
    a.poly([[9.1, 4.2, z + 0.04], [9.7, 4.2, z + 0.04], [9.7, 4.2, z + 0.16], [9.1, 4.2, z + 0.16]], PAPER);
  }
  a.poly([[8.9, 2.2, 1.11], [9.8, 2.2, 1.11], [9.8, 2.8, 1.11], [8.9, 2.8, 1.11]], PAPER);
  a.line([9.0, 2.4, 1.12], [9.6, 2.4, 1.12], LINE, 1.4); a.line([9.0, 2.6, 1.12], [9.4, 2.6, 1.12], TERRA, 1.4);
  return R;
}

// 3. Dán kín cả bốn cạnh
function b3() {
  const R = room(10, 8, 0), a = R.api;
  platform(a, 10, 8);
  // bàn thợ
  const TB = '#B39274';
  a.shadow(1.0, 8.6, 1.0, 5.6, 0.16);
  for (const [x, y] of [[1.1, 1.1], [8.2, 1.1], [1.1, 5.2], [8.2, 5.2]]) a.box(x, x + 0.3, y, y + 0.3, 0, 1.6, shade(TB, -0.1));
  a.box(1.0, 8.6, 1.0, 5.6, 1.6, 1.85, TB);
  // tấm ván: mặt gỗ, bốn cạnh dán nẹp màu đất
  const P = OAK_L, E = TERRA;
  a.box(2.0, 7.4, 1.8, 4.8, 1.85, 2.15, P, { fy: E, fx: shade(E, -0.12) });
  const z = 2.151;
  a.poly([[2.0, 1.8, z], [7.4, 1.8, z], [7.4, 1.95, z], [2.0, 1.95, z]], E);
  a.poly([[2.0, 1.8, z], [2.15, 1.8, z], [2.15, 4.8, z], [2.0, 4.8, z]], E);
  for (let i = 0; i < 6; i++) a.line([2.6 + i * 0.8, 2.3, z], [3.2 + i * 0.8, 4.4, z], shade(P, -0.06), 1.2);
  // cuộn nẹp chỉ đang kéo ra
  a.shadow(7.9, 9.7, 5.7, 7.5, 0.14);
  a.cyl(8.8, 6.6, 0, 0.55, 0.9, shade(E, 0.05));
  a.ell(8.8, 6.6, 0.56, 0.42, shade(E, -0.3));
  a.ell(8.8, 6.6, 0.56, 0.3, '#EADCC6');
  a.poly([[7.4, 4.7, 2.16], [7.4, 4.8, 2.16], [8.1, 6.0, 0.4], [8.1, 5.9, 0.4]], shade(E, -0.1));
  // con lăn ép cạnh
  a.box(4.3, 5.1, 4.8, 5.15, 1.85, 2.6, STEEL);
  a.cyl(4.7, 5.5, 1.86, 2.4, 0.3, '#5E5954');
  return R;
}

// 4. Thợ WOTU mang tới lắp
function b4() {
  const R = room(9, 8, 5.2), a = R.api;
  shell(a, R, '#E3CFB3');
  // thùng tủ đang lắp: tấm hậu, hai hông, đáy, đợt, nóc
  const T = '#EFE7DB', X = 1.6, Y0 = 0.15, Y1 = 1.7;
  a.box(X, 5.6, 0, Y0, 0, 4.9, shade(T, -0.06), { noTop: true });
  a.box(X, X + 0.18, Y0, Y1, 0, 4.9, T);
  for (const zz of [0.25, 1.9, 3.4]) a.box(X + 0.18, 5.42, Y0, Y1, zz, zz + 0.16, T);
  a.box(X, 5.6, Y0, Y1, 4.74, 4.9, T);
  a.box(5.42, 5.6, Y0, Y1, 0, 4.9, T);
  // vạch laser cân bằng
  a.line([0, 1.9, 2.2], [0, 7.9, 2.2], 'rgba(220,60,40,.7)', 2.4);
  // cánh tủ dựng chờ
  a.shadow(6.2, 8.6, 0.2, 1.0, 0.12);
  a.poly([[6.3, 0.15, 0], [7.4, 0.15, 0], [7.4, 0.75, 4.2], [6.3, 0.75, 4.2]], shade(OAK_L, 0.06));
  a.poly([[7.4, 0.15, 0], [7.5, 0.15, 0], [7.5, 0.75, 4.2], [7.4, 0.75, 4.2]], shade(OAK_L, -0.2));
  a.poly([[7.6, 0.15, 0], [8.7, 0.15, 0], [8.7, 0.75, 4.2], [7.6, 0.75, 4.2]], OAK_L);
  a.poly([[8.7, 0.15, 0], [8.8, 0.15, 0], [8.8, 0.75, 4.2], [8.7, 0.75, 4.2]], shade(OAK_L, -0.2));
  // hộp đồ nghề + máy khoan
  a.shadow(3.4, 5.4, 4.0, 5.2, 0.16);
  a.box(3.4, 5.4, 4.0, 5.2, 0, 0.9, TERRA);
  a.box(3.4, 5.4, 4.0, 5.2, 0.9, 1.0, shade(TERRA, -0.25));
  a.box(4.1, 4.7, 4.5, 4.7, 1.0, 1.5, INK);
  a.box(4.25, 4.55, 4.5, 4.7, 1.0, 1.05, INK);
  a.shadow(6.0, 7.4, 4.4, 5.0, 0.12);
  a.box(6.0, 7.0, 4.4, 4.85, 0.0, 0.5, '#3B3633');
  a.box(6.3, 6.6, 4.5, 4.75, 0.5, 1.2, '#3B3633');
  a.box(6.0, 7.2, 4.45, 4.8, 1.2, 1.6, '#E8C35A');
  a.line([7.2, 4.62, 1.4], [7.8, 4.62, 1.4], STEEL, 3);
  // chồng ván dán nhãn
  a.shadow(1.4, 3.0, 4.4, 7.2, 0.12);
  for (let i = 0; i < 4; i++) {
    const zz = i * 0.2;
    a.box(1.4, 3.0, 4.4, 7.2, zz, zz + 0.18, i % 2 ? T : shade(T, -0.05));
    a.poly([[3.001, 5.4, zz + 0.03], [3.001, 6.0, zz + 0.03], [3.001, 6.0, zz + 0.15], [3.001, 5.4, zz + 0.15]], PAPER);
  }
  return R;
}

// 5. Bàn giao, bảo hành 2 năm
function b5() {
  const R = room(9, 8, 5.2), a = R.api;
  shell(a, R, '#E3CFB3');
  const T = '#F4EFE7', W = '#C9A27A';
  // tủ trên + tủ trưng bày có đèn + kệ tivi
  a.box(0.2, 3.2, 0, 1.0, 3.1, 5.2, T, { top: shade(T, 0.3) });
  for (const x of [1.2, 2.2]) a.line([x, 1.0, 3.1], [x, 1.0, 5.2], shade(T, -0.15), 1.2);
  a.box(0.2, 3.2, 0, 0.06, 1.3, 3.1, shade(W, 0.1), { noTop: true });
  a.line([0.3, 1.0, 3.08], [3.1, 1.0, 3.08], 'rgba(255,205,140,.95)', 8, 'filter="url(#glow)"');
  a.shadow(0.2, 3.2, 0, 1.5, 0.12);
  a.box(0.2, 3.2, 0, 1.5, 0, 1.3, T, { top: shade(W, 0.15) });
  for (const x of [1.2, 2.2]) a.line([x, 1.5, 0.05], [x, 1.5, 1.25], shade(T, -0.15), 1.2);
  // tủ trưng bày kính, đợt có đèn
  a.shadow(3.4, 4.6, 0, 1.4, 0.12);
  a.box(3.4, 4.6, 0, 1.4, 0, 5.2, '#4A403A', { top: '#5A4E46' });
  a.poly([[3.5, 1.4, 0.1], [4.5, 1.4, 0.1], [4.5, 1.4, 5.1], [3.5, 1.4, 5.1]], '#6E5E52');
  for (let zz = 1.0; zz < 5; zz += 0.85) {
    a.line([3.5, 1.401, zz], [4.5, 1.401, zz], 'rgba(255,205,140,.95)', 7, 'filter="url(#glow)"');
    a.line([3.5, 1.401, zz], [4.5, 1.401, zz], '#FFE2B8', 1.6);
  }
  // kệ tivi treo + tivi
  a.box(5.2, 8.6, 0, 0.05, 2.0, 3.9, INK, { noTop: true });
  a.shadow(4.8, 8.8, 0.05, 1.2, 0.1);
  a.box(4.8, 8.8, 0.05, 1.2, 0.5, 1.15, W);
  for (const x of [6.13, 7.46]) a.line([x, 1.2, 0.55], [x, 1.2, 1.1], shade(W, -0.2), 1.2);
  a.line([4.9, 1.2, 0.5], [8.7, 1.2, 0.5], 'rgba(255,214,160,.9)', 5, 'filter="url(#glow)"');
  // thảm, chìa khoá có thẻ màu đất trên sàn, cây
  a.poly([[4.2, 3.0, 0.01], [8.4, 3.0, 0.01], [8.4, 7.0, 0.01], [4.2, 7.0, 0.01]], '#EDE3D4');
  a.ell(6.0, 5.2, 0.02, 0.32, 'none', `stroke="${STEEL}" stroke-width="3"`);
  a.line([6.25, 5.45, 0.02], [6.95, 6.15, 0.02], STEEL, 4);
  a.box(6.6, 7.6, 4.6, 5.2, 0.01, 0.07, TERRA);
  plant(a, 1.3, 6.7, 1.0);
  return R;
}

// Lề: cảnh trên bệ (bẹt, rộng) chỉ cần chừa lề ngang cho khung dọc; cảnh có tường (cao) chừa lề dọc cho khung ngang.
for (const [name, fn, margin] of [['b1', b1, 130], ['b2', b2, 130], ['b3', b3, 130], ['b4', b4, 190], ['b5', b5, 190]]) {
  const { svg } = render(fn(), { w: 1200, h: 1200, bg: BG, margin, fit: 'all' });
  await sharp(Buffer.from(svg)).webp({ quality: 88 }).toFile(join(OUT, name + '.webp'));
}
console.log('xong: public/uploads/buoc/b1..b5.webp');
