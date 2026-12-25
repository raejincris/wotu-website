/** Bếp mẫu WOTU (sa bàn). Bộ dựng hình ở khoi.js. SỬA HÌNH LÀ PHẢI NƯỚNG LẠI (scripts/bep3d/README.md). */
import * as T from 'three';
import { taoKhoi, PHONG as R, CAO } from './khoi.js';

/** Bóng đèn (nướng ánh sáng), độ mạnh dây LED theo độ cao, chỗ chụp phản chiếu, góc nhìn. Phòng nào cũng xuất đủ bốn thứ này và hàm dung(). */
export const BONG = [{ x: 2.17, y: 1.705, z: 2.12, r: 0.037, k: 1 }], ledK = (y) => (y > 1.6 ? 0.33 : 1), VOM = [2.0, 1.45, 1.75];
export const GOC_NHIN = {
  tong: { t: [1.72, 0.86, 1.72], az: 45, po: 57, d: 15.2 },
  nau: { t: [1.55, 1.12, 0.3], az: 24, po: 68, d: 4.6 },
  rua: { t: [0.3, 1.18, 1.45], az: 66, po: 68, d: 4.5 },
  lanh: { t: [0.5, 1.15, 2.3], az: 58, po: 74, d: 6.2 },
};
export { dungCanh as dung };
export function dungCanh() {
  const { hop, dinh, thung, canh, hoc, vo, xong, V, D, ngau, chanGhe, cung, demGoc, tien, binhBau, cocCo, lo, canhHoa, la1, gop, cay } = taoKhoi();
  vo();

  // ───── TỦ DƯỚI: cao 770, đá 40, chân 100, sâu 580 + cánh 18, hở tay nắm 26 ─────
  const Y0 = 0.1, Y1 = 0.77, S = 0.58, YC = 0.744;
  const chan = (ve, u0, u1) => hop(V[ve](u0, u1, 0, Y0, 0.02, S - 0.05), 'nhom', { bo_mat: [3] });
  const nep = (ve, u0, u1) => hop(V[ve](u0, u1, YC - 0.022, Y1, S - 0.03, S - 0.002), 'nhom', { bo_mat: [], net: 60 }); // thanh nhôm âm làm chỗ móc tay
  // vế sau: 0,60–1,00 cánh góc · 1,00–1,90 ba hộc dưới bếp nấu · 1,90–2,50 lò nướng · 2,50–3,00 cánh
  thung('S', 0.018, 1.0, Y0, Y1, S, { dot: [0.42], nocHo: true }); canh('S', 0.602, 1.0, Y0, YC, S, 1, 'duoi');
  thung('S', 1.0, 1.9, Y0, Y1, S, { nocHo: true });
  hoc('S', 1.0, 1.9, Y0, 0.332, S, 'duoi', 0.42); hoc('S', 1.0, 1.9, 0.332, 0.564, S, 'duoi', 0.3); hoc('S', 1.0, 1.9, 0.564, YC, S, 'duoi', 0.18);
  thung('S', 1.9, 2.5, Y0, Y1, S, { nocHo: true });
  thung('S', 2.5, 2.9815, Y0, Y1, S, { dot: [0.42], nocHo: true }); canh('S', 2.5, 2.982, Y0, YC, S, 0, 'duoi');
  hop([2.982, 3.0, 0, Y1, 0.002, S + D], 'duoi', { van: 1, bo: 0.0016 }); // hông che đầu tủ
  chan('S', 0.6, 2.982); nep('S', 0.602, 1.9); nep('S', 2.5, 2.982);
  // vế trái: 0,60–0,95 cánh góc · 0,95–1,75 chậu rửa hai cánh · 1,75–2,35 ba hộc
  thung('T', 0.6, 0.95, Y0, Y1, S, { dot: [0.42], nocHo: true }); canh('T', 0.602, 0.95, Y0, YC, S, 1, 'duoi');
  thung('T', 0.95, 1.75, Y0, Y1, S, { nocHo: true }); canh('T', 0.95, 1.35, Y0, YC, S, 0, 'duoi'); canh('T', 1.35, 1.75, Y0, YC, S, 1, 'duoi');
  thung('T', 1.75, 2.35, Y0, Y1, S, { nocHo: true });
  hoc('T', 1.75, 2.35, Y0, 0.332, S, 'duoi', 0.42); hoc('T', 1.75, 2.35, 0.332, 0.564, S, 'duoi', 0.3); hoc('T', 1.75, 2.35, 0.564, YC, S, 'duoi', 0.18);
  chan('T', 0.53, 2.35); nep('T', 0.6, 2.35);

  // ───── KHUNG TỦ LẠNH: 2,35–3,34, sâu 680 ─────
  const L0 = 2.35, L1 = 3.34, LS = 0.68, LY = 1.84, LC = 2.4;
  hop([0.002, LS, 0, LC, L0, L0 + D], 'duoi', { van: 1, bo: 0.0016 }); hop([0.002, LS, 0, LC, L1 - D, L1], 'duoi', { van: 1, bo: 0.0016 });
  thung('T', L0 + D, L1 - D, LY, LC, LS - D, {}); const lm = (L0 + L1) / 2;
  canh('T', L0 + D, lm, LY - 0.012, LC, LS - D, 0, 'duoi'); canh('T', lm, L1 - D, LY - 0.012, LC, LS - D, 1, 'duoi');

  // ───── TỦ TRÊN: 1,45–2,40, sâu 350 ─────
  const U0 = 1.45, U1 = 2.4, US = 0.332, HK = 2.0;
  thung('S', 0.002, 3.0 - D, U0, U1, US, { dot: [1.76, 2.08], vl: 'thung' }); hop([3.0 - D, 3.0, U0 - 0.001, U1, 0.002, US + D], 'tren', { van: 1, bo: 0.0016 });
  { const n = 6, a = 0.352, b = 3.0 - D, w = (b - a) / n; for (let i = 0; i < n; i++) canh('S', a + i * w, a + (i + 1) * w, U0 - 0.012, U1, US, i % 2, 'tren'); }
  thung('T', 0.352, 1.55, U0, U1, US, { dot: [1.76, 2.08] });
  { const a = 0.352, b = 1.55, w = (b - a) / 3; for (let i = 0; i < 3; i++) canh('T', a + i * w, a + (i + 1) * w, U0 - 0.012, U1, US, i === 1 ? 1 : i / 2, 'tren'); }
  // hộc hở gỗ + 2 cánh nhỏ phía trên
  { const a = 1.55, b = L0; thung('T', a, b, HK, U1, US, {}); canh('T', a, (a + b) / 2, HK, U1, US, 0, 'tren'); canh('T', (a + b) / 2, b, HK, U1, US, 1, 'tren');
    const w = US + D; hop(V.T(a, a + D, U0, HK, 0.002, w), 'duoi', { van: 1, bo: 0.0014 }); hop(V.T(b - D, b, U0, HK, 0.002, w), 'duoi', { van: 1, bo: 0.0014 });
    hop(V.T(a + D, b - D, U0, U0 + D, 0.002, w), 'duoi', { van: 2, bo: 0.0014 }); hop(V.T(a + D, b - D, HK - D, HK - 0.001, 0.002, w), 'duoi', { van: 2, bo: 0.0014 });
    hop(V.T(a + D, b - D, U0 + D, HK - D, 0.002, 0.012), 'duoi', { van: 1, net: 120 }); hop(V.T(a + D, b - D, 1.725, 1.743, 0.012, w - 0.004), 'duoi', { van: 2, bo: 0.0014, net: 110 });
    hop(V.T(1.94, 1.958, 1.743, HK - D, 0.012, w - 0.006), 'duoi', { van: 1, bo: 0.0014, net: 110 }); }
  // hộp trần che khoảng hở tới trần
  hop([0, 3.0 - 0.02, U1, CAO, 0, US - 0.02], 'tuong', { bo_mat: [1, 3, 5], net: 60 }); hop([0, US - 0.02, U1, CAO, US - 0.02, L0], 'tuong', { bo_mat: [1, 3, 5], net: 60 });
  hop([0, LS - 0.04, LC, CAO, L0, L1 - 0.02], 'tuong', { bo_mat: [1, 3], net: 60 });

  // ───── MẶT ĐÁ + CHẬU, KÍNH ỐP ─────
  const A0 = 0.77, A1 = 0.81, SD = 0.618, C = { x0: 0.12, x1: 0.52, z0: 0.985, z1: 1.715 };
  const da = (b, bo_mat, bo = 0) => hop(b, 'da', { lien: true, van: 0, bo_mat, bo, net: 95 });
  da([0, 3.012, A0, A1, 0, SD], [1, 5]); da([0, SD, A0, A1, SD, C.z0], [1, 4, 5]); da([0, SD, A0, A1, C.z1, L0 - 0.001], [1, 4]);
  da([0, C.x0, A0, A1, C.z0, C.z1], [1, 4, 5]); da([C.x1, SD, A0, A1, C.z0, C.z1], [4, 5]);
  hop([0.009, 3.0, A1, U0 - 0.013, 0, 0.008], 'kinh', { bo_mat: [1, 3, 5], net: 110 }); hop([0, 0.008, A1, U0 - 0.013, 0, L0], 'kinh', { bo_mat: [1, 3, 5, 4], net: 110 });
  { const y = 0.6, m = (C.z0 + C.z1) / 2 + 0.06, k = 0.006, th = (b, o2) => hop(b, 'thepSang', { net: 80, ...o2 });
    th([C.x0, C.x1, y - k, y, C.z0, C.z1]); th([C.x0 - k, C.x0, y, A1 - 0.004, C.z0, C.z1]); th([C.x1, C.x1 + k, y, A1 - 0.004, C.z0, C.z1]); th([C.x0, C.x1, y, A1 - 0.004, C.z0 - k, C.z0]); th([C.x0, C.x1, y, A1 - 0.004, C.z1, C.z1 + k]);
    th([C.x0, C.x1, y, A1 - 0.03, m - 0.012, m + 0.012], { bo: 0.004 });
    for (const [a, b] of [[C.z0 - 0.012, C.z0 + 0.004], [C.z1 - 0.004, C.z1 + 0.012]]) th([C.x0 - 0.012, C.x1 + 0.012, A1, A1 + 0.0025, a, b]);
    th([C.x0 - 0.012, C.x0 + 0.004, A1, A1 + 0.0025, C.z0, C.z1]); th([C.x1 - 0.004, C.x1 + 0.012, A1, A1 + 0.0025, C.z0, C.z1]);
    for (const z of [(C.z0 + m) / 2, (m + C.z1) / 2]) dinh(new T.CylinderGeometry(0.042, 0.042, 0.004, 28), 'nhom', { x: 0.32, y: y + 0.002, z }); }
  // vòi: thân đứng, cần vuông cổ ngỗng
  { const z = 1.4, v = new T.CatmullRomCurve3([[0.065, 0.81], [0.065, 1.09], [0.075, 1.135], [0.11, 1.16], [0.215, 1.16], [0.25, 1.14], [0.258, 1.1], [0.258, 1.05]].map(([x, y]) => new T.Vector3(x, y, z)), false, 'catmullrom', 0.25);
    dinh(new T.TubeGeometry(v, 70, 0.0125, 18), 'thep'); dinh(new T.CylinderGeometry(0.026, 0.026, 0.012, 30), 'thep', { x: 0.065, y: 0.816, z }); dinh(new T.CylinderGeometry(0.0155, 0.0155, 0.05, 22), 'thep', { x: 0.258, y: 1.045, z });
    dinh(new T.CapsuleGeometry(0.008, 0.075, 6, 14), 'thep', { x: 0.075, y: 0.9, z: z + 0.045, rx: Math.PI / 2 - 0.25 }); }

  // ───── MÁY MÓC ─────
  const BX = 1.45;
  hop([BX - 0.375, BX + 0.375, A1, A1 + 0.007, 0.085, 0.525], 'bepTu', { bo: 0.002, net: 110, bo_mat: [3] });
  for (const [x, z, q] of [[-0.19, 0.2, 0.082], [0.19, 0.2, 0.098], [-0.19, 0.41, 0.098], [0.19, 0.41, 0.075]]) for (const k of [1, 0.55]) { const g = new T.RingGeometry(q * k - 0.0016, q * k, 72, 1); g.rotateX(-Math.PI / 2); dinh(g, 'vong', { x: BX + x, y: A1 + 0.0076, z }); }
  hop([BX - 0.35, BX + 0.35, U0 - 0.055, U0 - 0.013, 0.012, 0.34], 'thep', { bo: 0.004 }); hop([BX - 0.35, BX + 0.35, U0 - 0.062, U0 - 0.02, 0.341, 0.37], 'thep', { bo: 0.005 }); // hút mùi âm tủ
  // lò nướng âm 595 × 595
  hop([1.904, 2.496, 0.104, 0.16, S - 0.02, S + D], 'duoi', { bo: 0.0016, van: 0 });
  hop([1.904, 2.496, 0.163, YC + 0.022, S - 0.05, S + 0.012], 'thep', { bo: 0.003 }); hop([1.915, 2.485, 0.172, 0.625, S + 0.0125, S + 0.024], 'kinhDen', { bo: 0.004, net: 90 }); hop([1.915, 2.485, 0.632, 0.757, S + 0.0125, S + 0.022], 'kinhDen', { bo: 0.003, net: 90 });
  dinh(new T.CapsuleGeometry(0.0085, 0.46, 6, 16), 'thepSang', { x: 2.2, y: 0.585, z: S + 0.062, rz: Math.PI / 2 }); for (const x of [1.99, 2.41]) hop([x - 0.007, x + 0.007, 0.578, 0.592, S + 0.02, S + 0.06], 'thepSang');
  for (const x of [2.0, 2.4]) dinh(new T.CylinderGeometry(0.019, 0.021, 0.024, 30), 'thepSang', { x, y: 0.695, z: S + 0.034, rx: Math.PI / 2 });
  hop([2.15, 2.25, 0.679, 0.711, S + 0.0222, S + 0.0232], 'soLed', { bo_mat: [0, 1, 2, 3, 5] });
  // tủ lạnh hai cánh 912 × 1785
  { const z = lm, w = 0.456, y1 = 1.79; hop([0.04, 0.625, 0.025, y1 - 0.01, z - w, z + w], 'khung', {}); const f = 0.63, f1 = 0.7;
    hop([f, f1, 0.05, y1, z - w, z - 0.003], 'thep', { bo: 0.009, net: 80, van: 1 }); hop([f, f1, 0.05, y1, z + 0.003, z + w], 'thep', { bo: 0.009, net: 80, van: 1 });
    for (const s of [-1, 1]) { dinh(new T.CapsuleGeometry(0.009, 0.92, 6, 16), 'thepSang', { x: f1 + 0.034, y: 1.02, z: z + s * 0.045 }); for (const y of [0.6, 1.44]) hop([f1 - 0.002, f1 + 0.034, y - 0.007, y + 0.007, z + s * 0.045 - 0.007, z + s * 0.045 + 0.007], 'thepSang'); }
    hop([f1, f1 + 0.004, 0.93, 1.3, z + 0.13, z + 0.34], 'kinhDen', { bo: 0.0015 }); hop([f1 + 0.0042, f1 + 0.005, 1.225, 1.262, z + 0.2, z + 0.27], 'soLed', { bo_mat: [1, 2, 3, 4, 5] }); }
  // dây đèn hắt dưới tủ trên và trong hộc hở (thanh nhôm + dải sáng)
  hop([0.36, 1.07, U0 - 0.019, U0 - 0.0125, 0.11, 0.125], 'led'); hop([1.83, 2.97, U0 - 0.019, U0 - 0.0125, 0.11, 0.125], 'led'); hop([0.11, 0.125, U0 - 0.019, U0 - 0.0125, 0.36, 1.54], 'led');
  hop([0.11, 0.122, U0 - 0.007, U0 - 0.0005, 1.58, 2.33], 'led'); hop([0.05, 0.06, HK - D - 0.006, HK - D, 1.58, 2.32], 'led'); hop([0.05, 0.06, 1.719, 1.725, 1.58, 2.32], 'led');
  // ổ cắm trên kính
  for (const [x, z, truc] of [[2.72, 0.008, 0], [0.008, 0.78, 1]]) hop(truc ? [0.008, 0.015, 1.03, 1.1, z - 0.06, z + 0.06] : [x - 0.06, x + 0.06, 1.03, 1.1, 0.008, 0.015], 'suTrang', { bo: 0.002 });

  // ───── BÀN ĂN + GHẾ ─────
  const B = { x0: 1.42, x1: 2.92, z0: 1.72, z1: 2.52, y: 0.75 };
  hop([B.x0, B.x1, B.y - 0.045, B.y, B.z0, B.z1], 'go', { van: 0, bo: 0.004, net: 90 }); for (const x of [B.x0 + 0.11, B.x1 - 0.155]) hop([x, x + 0.045, 0, B.y - 0.045, B.z0 + 0.09, B.z1 - 0.09], 'go', { van: 1, bo: 0.003, bo_mat: [2, 3] });
  hop([B.x0 + 0.155, B.x1 - 0.155, B.y - 0.13, B.y - 0.045, (B.z0 + B.z1) / 2 - 0.0125, (B.z0 + B.z1) / 2 + 0.0125], 'go', { van: 0 });
  const ghe = (x, z, ry) => { // mặt ghế nhìn về −z, lưng ở +z
    const q = { x, z, ry }, y = 0.44, G = (g, vl = 'go', van = 1) => dinh(g, vl, { ...q, van });
    G(chanGhe([-0.215, 0, -0.2], [-0.19, y - 0.02, -0.175], 0.0105, 0.0165)); G(chanGhe([0.215, 0, -0.2], [0.19, y - 0.02, -0.175], 0.0105, 0.0165));
    for (const s of [-1, 1]) { G(chanGhe([s * 0.205, 0, 0.225], [s * 0.18, y, 0.185], 0.0105, 0.0165)); G(chanGhe([s * 0.18, y, 0.185], [s * 0.19, 0.76, 0.232], 0.0165, 0.011)); }
    const kh = new T.BoxGeometry(0.4, 0.045, 0.022), kn = new T.BoxGeometry(0.022, 0.045, 0.37); for (const zz of [-0.178, 0.185]) { const g = kh.clone(); g.translate(0, y - 0.035, zz); G(g, 'go', 0); } for (const s of [-1, 1]) { const g = kn.clone(); g.translate(s * 0.186, y - 0.035, 0.004); G(g, 'go', 2); }
    { const g = demGoc(0.45, 0.42, 0.055, 0.026); g.translate(0, y - 0.0118, -0.012); G(g, 'vai'); }
    { const g = cung(0.36, 0.02, 0.155, 0.66); g.rotateY(Math.PI); g.rotateX(0.13); g.translate(0, 0.665, -0.1); g.scale(1, 1, 1); const h = g; h.translate(0, 0, 0); G(xoayLung(h), 'go', 0); }
  };
  const xoayLung = (g) => { g.computeBoundingBox(); const b = g.boundingBox; g.translate(0, 0, 0.268 - b.max.z); return g; };
  ghe(1.82, 1.6, Math.PI); ghe(2.5, 1.58, Math.PI + 0.05); ghe(1.84, 2.66, 0.04); ghe(2.52, 2.72, -0.16);

  // ───── ĐỒ BÀY ─────
  const tb = { x: 2.17, z: 2.12 };
  dinh(new T.CylinderGeometry(0.17, 0.17, 0.006, 56, 1), 'choc', { ...tb, y: B.y + 0.003 }); for (let i = 1; i < 9; i++) dinh(new T.TorusGeometry(0.0195 * i + 0.006, 0.0042, 6, 56), 'choc', { ...tb, y: B.y + 0.006, rx: Math.PI / 2 });
  tien(binhBau, 'suTrang', { ...tb, y: B.y + 0.008, s: 1.12 }, 56); canhHoa(tb.x, B.y + 0.23, tb.z, 24, 0.34, 0.2, 'hoa');
  // góc bếp: bình đất + cành xanh, thớt, ống đựng muỗng, khay gia vị
  tien(binhBau, 'suDat', { x: 0.24, y: A1, z: 0.26, s: 0.9 }, 48);
  { const gs = []; for (let i = 0; i < 90; i++) { const g = la1(0.05 + ngau() * 0.03, 0.009), a = i * 2.4, h = 0.05 + ngau() * 0.24, k = 0.03 + 0.12 * Math.sin(h * 9) * ngau(); g.rotateX(-0.9 + ngau() * 0.9); g.rotateY(a); g.translate(Math.sin(a) * k, h, Math.cos(a) * k); gs.push(g); } dinh(gop(gs), 'la', { x: 0.24, y: A1 + 0.19, z: 0.26 }); canhHoa(0.24, A1 + 0.19, 0.26, 8, 0.26, 0.12, 'la', 0.003); }
  const thot = (w, h, dd, q) => { const s = new T.Shape(), r = 0.03, a = w / 2; s.moveTo(-a + r, 0); s.lineTo(a - r, 0); s.quadraticCurveTo(a, 0, a, r); s.lineTo(a, h - r); s.quadraticCurveTo(a, h, a - r, h + 0.006); s.quadraticCurveTo(0.03, h + 0.012, 0.022, h + 0.04); s.lineTo(0.022, h + 0.075); s.absarc(0, h + 0.075, 0.022, 0, Math.PI, false); s.lineTo(-0.022, h + 0.04); s.quadraticCurveTo(-0.03, h + 0.012, -a + r, h + 0.006); s.quadraticCurveTo(-a, h, -a, h - r); s.lineTo(-a, r); s.quadraticCurveTo(-a, 0, -a + r, 0); const l = new T.Path(); l.absarc(0, h + 0.072, 0.009, 0, Math.PI * 2, true); s.holes.push(l); dinh(new T.ExtrudeGeometry(s, { depth: dd, bevelThickness: 0.004, bevelSize: 0.004, bevelOffset: -0.004, bevelSegments: 3, curveSegments: 12 }), ...q); };
  thot(0.23, 0.29, 0.012, ['goDam', { x: 0.74, y: A1 + 0.002, z: 0.075, rx: -0.13 }]); thot(0.18, 0.2, 0.012, ['go', { x: 0.86, y: A1 + 0.002, z: 0.115, rx: -0.15 }]);
  tien(cocCo(0.048, 0.13), 'suTrang', { x: 1.0, y: A1, z: 0.12 }); for (let i = 0; i < 5; i++) { const a = i * 1.35, k = 0.022, e = [1.0 + Math.cos(a) * 0.05, A1 + 0.24 + i * 0.012, 0.12 + Math.sin(a) * 0.05]; dinh(chanGhe([1.0 + Math.cos(a) * k * 0.4, A1 + 0.02, 0.12 + Math.sin(a) * k * 0.4], e, 0.004, 0.005), i % 2 ? 'goDam' : 'go'); const g = new T.SphereGeometry(1, 16, 10); g.scale(0.021, 0.034, 0.007); dinh(g, i % 2 ? 'goDam' : 'go', { x: e[0], y: e[1] + 0.02, z: e[2], ry: a }); }
  hop([2.5, 2.78, A1, A1 + 0.014, 0.12, 0.3], 'goDam', { bo: 0.004, van: 0 }); lo(0.036, 0.095, 2.555, A1 + 0.014, 0.21, 'suTrang', 'go'); lo(0.036, 0.095, 2.64, A1 + 0.014, 0.21, 'suTrang', 'go'); lo(0.03, 0.13, 2.72, A1 + 0.014, 0.2, 'suXam', 'goDam');
  // nồi gang trên bếp
  { const x = BX - 0.19, z = 0.2, y = A1 + 0.008; tien([[0.001, 0], [0.09, 0], [0.104, 0.012], [0.108, 0.085], [0.111, 0.09], [0.111, 0.095], [0.1, 0.108], [0.05, 0.122], [0.014, 0.126], [0.012, 0.14], [0.022, 0.148], [0.021, 0.156], [0.001, 0.158]], 'suDat', { x, y, z }, 56); for (const s of [-1, 1]) dinh(new T.TorusGeometry(0.024, 0.006, 10, 24, Math.PI), 'suDat', { x: x + s * 0.107, y: y + 0.075, z, rx: Math.PI / 2, ry: 0, rz: s > 0 ? -Math.PI / 2 : Math.PI / 2 }); }
  // hộc hở: lọ, bát, chậu dây leo
  const yk = 1.743, yd = U0 + D;
  lo(0.044, 0.11, 0.17, yk, 2.08, 'suTrang', 'go'); lo(0.052, 0.08, 0.17, yk, 2.21, 'suDat', 'go');
  lo(0.042, 0.13, 0.17, yd, 1.66, 'suTrang', 'go'); lo(0.042, 0.1, 0.17, yd, 1.77, 'suTrang', 'go'); const bat = [[0.001, 0], [0.028, 0], [0.032, 0.008], [0.06, 0.036], [0.068, 0.058], [0.0645, 0.058], [0.055, 0.036], [0.028, 0.012], [0.001, 0.01]];
  for (let i = 0; i < 4; i++) tien(bat, i === 3 ? 'suXam' : 'suTrang', { x: 0.18, y: yd + i * 0.019, z: 1.98 }); for (let i = 0; i < 6; i++) tien([[0.001, 0], [0.06, 0], [0.095, 0.01], [0.0945, 0.0135], [0.06, 0.005], [0.001, 0.005]], i === 5 ? 'suXam' : 'suTrang', { x: 0.17, y: yd + i * 0.0085, z: 2.2 });
  tien(cocCo(0.055, 0.085), 'suTrang', { x: 0.17, y: yk, z: 1.76 }); { const gs = []; for (let i = 0; i < 150; i++) { const a = i * 2.4, k = 0.03 + 0.085 * ngau(), g = la1(0.032 + ngau() * 0.018, 0.011), xuong = k > 0.075 ? -(k - 0.06) * 1.6 * ngau() : 0.035 * ngau(); g.rotateX(-0.5 + ngau() * 1.1); g.rotateY(a); g.translate(Math.sin(a) * k, 0.02 + xuong, Math.cos(a) * k); gs.push(g); } dinh(gop(gs), 'la', { x: 0.18, y: yk + 0.08, z: 1.76 }); }
  // đèn thả
  { const x = tb.x, z = tb.z, y = 1.62; tien([[0.024, 0.162], [0.058, 0.152], [0.126, 0.118], [0.18, 0.066], [0.206, 0], [0.212, 0], [0.212, 0.004], [0.185, 0.07], [0.13, 0.125], [0.06, 0.16], [0.03, 0.17], [0.024, 0.175]], 'chup', { x, y, z }, 72); tien([[0.024, 0.162], [0.024, 0.2], [0.018, 0.222], [0.001, 0.225]], 'chupGo', { x, y, z }, 30);
    dinh(new T.CylinderGeometry(0.0028, 0.0028, CAO + 0.14 - y - 0.22, 8, 6), 'day', { x, y: (CAO + 0.14 + y + 0.22) / 2, z }); dinh(new T.SphereGeometry(0.038, 24, 16), 'bong', { x, y: y + 0.085, z }); }
  cay(3.34, 0.42);
  return xong();
}
