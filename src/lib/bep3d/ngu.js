/** Phòng ngủ mẫu WOTU (sa bàn): tủ áo kịch trần, giường bọc nệm, hai tab, ốp đầu giường, bàn trang điểm. SỬA HÌNH LÀ PHẢI NƯỚNG LẠI. */
import * as T from 'three';
import { taoKhoi, PHONG as R, CAO } from './khoi.js';

const DEN = [{ x: 1.0, z: 0.2 }, { x: 3.27, z: 0.2 }];
export const BONG = DEN.map((d) => ({ ...d, y: 0.835, r: 0.03, k: 0.95 })), ledK = (y) => (y > 2.4 ? 0.95 : 0.36), VOM = [2.3, 1.4, 2.4];
export const GOC_NHIN = {
  tong: { t: [1.72, 0.86, 1.72], az: 45, po: 57, d: 15.2 },
  tu: { t: [0.35, 1.28, 1.35], az: 66, po: 72, d: 7.4 },
  giuong: { t: [2.1, 0.78, 0.9], az: 22, po: 62, d: 6.0 },
  ban: { t: [0.25, 0.95, 3.1], az: 74, po: 70, d: 4.0 },
};

export function dung() {
  const K = taoKhoi(), { hop, dinh, thung, canh, hoc, vo, xong, V, D, ngau, tien, lo, canhHoa, chanGhe, nem, goi, mat, chong, ao, canhKinh, tayDung, binhBau } = K;
  vo();

  // ───── ỐP ĐẦU GIƯỜNG: năm tấm, khe âm 5 mm, hộp trần có đèn hắt xuống ─────
  const X0 = 0.62, X1 = 3.5, OY = 2.4;
  hop([X0, X1, 0, OY, 0.0005, 0.004], 'tayNam', { bo_mat: [5], net: 10 });
  for (let i = 0, w = (X1 - X0) / 5; i < 5; i++) hop([X0 + i * w + (i ? 0.0025 : 0), X0 + (i + 1) * w - (i < 4 ? 0.0025 : 0), 0, OY, 0.004, 0.022], 'op', { van: 1, bo: 0.0012, bo_mat: [5, 3], net: 62 });
  hop([X0 - 0.02, R, OY + 0.02, CAO, 0, 0.14], 'tuong', { bo_mat: [1, 5], net: 60 });
  hop([X0 + 0.1, X1 - 0.03, OY + 0.012, OY + 0.0195, 0.088, 0.102], 'led');

  // ───── TỦ ÁO KỊCH TRẦN: dài 2,70, sâu 600, ba khoang 900 ─────
  const S = 0.58, Y0 = 0.08, YT = 2.58, L = 0.9;
  hop(V.T(0.002, 3 * L, 0, Y0, 0.02, S - 0.03), 'nhom', { bo_mat: [3] });
  hop(V.T(3 * L, 3 * L + D, 0, YT + D, 0.002, S + D), 'tu', { van: 1, bo: 0.0016 }); hop(V.T(0.0, 3 * L, YT, YT + D, 0.002, S + D), 'tu', { van: 2, bo: 0.0012 });
  const dai = (a) => [a + D, a + L - D];
  // khoang 1: đồ gấp và đồ treo ngắn · khoang 3: váy dài, vali
  thung('T', 0.002, L, Y0, YT, S, { dot: [0.52, 0.96, 2.06] }); canhGo(0.45, 0.9, 1);
  // Sát góc là ván bù cố định: làm cánh thì mở ra vướng hộp trần, tab và đèn bàn. Đồ bên trong lấy qua cánh kế bên.
  hop(V.T(0.0035, 0.4485, Y0 + 0.0015, YT - 0.0015, S, S + D), 'tu', { bo: 0.0016, van: 1, net: 95 });
  function canhGo(a, b, ben) { canh('T', a, b, Y0, YT, S, ben, 'tu'); tayDung('T', ben ? a + 0.045 : b - 0.045, 0.95, 1.5, S); }
  { const [a, b] = dai(0), tr = 1; thanhTreo(a, b, 1.98, tr); for (let i = 0; i < 8; i++) ao(0.3, 1.97, a + 0.09 + i * 0.095, 0.25 + ngau() * 0.2, 0.72 + ngau() * 0.1, ['vaiKem', 'vaiXam', 'vaiTrang', 'vaiNau'][i % 4], { trong: tr });
    for (const [z, y, n] of [[0.24, 0.538, 7], [0.66, 0.538, 5], [0.24, Y0 + D, 6], [0.66, Y0 + D, 8]]) chong(0.32, y, z, 0.36, 0.3, Array.from({ length: n }, (_, i) => ['vaiTrang', 'vaiKem', 'vaiXam', 'vaiDat'][(i + n) % 4]), { trong: tr });
    chong(0.32, 2.078, 0.45, 0.42, 0.62, ['vaiKem', 'vaiTrang', 'vaiKem'], { h: 0.085, trong: tr }); }
  thung('T', 2 * L, 3 * L, Y0, YT, S, { dot: [2.06] }); canh('T', 2 * L, 2.5 * L, Y0, YT, S, 0, 'tu'); tayDung('T', 2.5 * L - 0.045, 0.95, 1.5, S); canh('T', 2.5 * L, 3 * L, Y0, YT, S, 1, 'tu'); tayDung('T', 2.5 * L + 0.045, 0.95, 1.5, S);
  { const [a, b] = dai(2 * L), tr = 1; thanhTreo(a, b, 1.98, tr); for (let i = 0; i < 8; i++) ao(0.3, 1.97, a + 0.09 + i * 0.095, 0.2 + ngau() * 0.2, 1.1 + ngau() * 0.25, ['vaiDat', 'vaiTrang', 'vaiKem', 'vaiNau'][i % 4], { trong: tr });
    dinh(nem(0.24, 0.46, 0.66, 0.045, { o: 0.09 }), 'vaiXam', { x: 0.3, y: Y0 + D, z: a + 0.42, trong: tr }); chong(0.32, 2.078, 2 * L + 0.45, 0.42, 0.62, ['vaiXam', 'vaiTrang'], { h: 0.1, trong: tr }); }
  function thanhTreo(a, b, y, trong) { const g = new T.CylinderGeometry(0.0125, 0.0125, b - a, 14, 12); dinh(g, 'tayNam', { x: 0.3, y, z: (a + b) / 2, rx: Math.PI / 2, trong }); }
  // khoang 2 cánh kính: lòng vân gỗ, đèn dưới từng đợt, hai hộc kéo
  { const a = L, b = 2 * L, [a1, b1] = dai(L), m = (a + b) / 2, w = S - 0.05;
    thung('T', a, b, Y0, YT, S - 0.012, { ho: true, vl: 'tu', dot: [0.5, 0.86, 2.06] });
    for (const [y0, y1] of [[Y0 + D + 0.003, 0.296], [0.3, 0.497]]) for (const [p, q] of [[a1 + 0.002, m - 0.002], [m + 0.002, b1 - 0.002]]) { hop(V.T(p, q, y0, y1, 0.1, w), 'tu', { van: 2, bo: 0.0014 }); hop(V.T((p + q) / 2 - 0.07, (p + q) / 2 + 0.07, y1 - 0.022, y1 - 0.004, w - 0.001, w + 0.0012), 'tayNam', { net: 40 }); }
    for (const y of [0.86, 2.06, YT - D]) hop(V.T(a1 + 0.02, b1 - 0.02, y - 0.0075, y - 0.0005, w - 0.045, w - 0.032), 'led');
    thanhTreo(a1, b1, 1.94, 0); ['vaiTrang', 'vaiTrang', 'vaiKem', 'vaiXam', 'vaiNau', 'vaiTrang', 'vaiKem', 'vaiKem', 'vaiDat'].forEach((vl, i) => ao(0.3, 1.93, a1 + 0.075 + i * 0.088, 0.42 + ngau() * 0.16, 0.7 + (i % 3) * 0.05 + ngau() * 0.05, vl));
    chong(0.33, 0.518, a + 0.24, 0.34, 0.3, ['vaiXam', 'vaiXam', 'vaiTrang', 'vaiKem', 'vaiKem']); chong(0.33, 0.518, a + 0.66, 0.34, 0.3, ['vaiKem', 'vaiDat', 'vaiTrang', 'vaiTrang']);
    chong(0.33, 0.878, a + 0.24, 0.34, 0.28, ['vaiNau', 'vaiKem', 'vaiTrang'], { h: 0.03 }); chong(0.33, 0.878, a + 0.66, 0.34, 0.28, ['vaiXam', 'vaiTrang'], { h: 0.03 });
    hop([0.12, 0.46, 2.078, 2.3, a + 0.1, a + 0.42], 'suXam', { bo: 0.006 }); hop([0.115, 0.465, 2.27, 2.315, a + 0.095, a + 0.425], 'suXam', { bo: 0.006 }); chong(0.3, 2.078, a + 0.66, 0.36, 0.32, ['vaiKem', 'vaiTrang', 'vaiKem', 'vaiTrang'], { h: 0.055 });
    canhKinh('T', a, m, Y0, YT, S, 0); tayDung('T', m - 0.014, 1.0, 1.5, S); canhKinh('T', m, b, Y0, YT, S, 1); tayDung('T', m + 0.014, 1.0, 1.5, S); }

  // ───── GIƯỜNG 1M6: khung ván, đầu giường bọc nệm chia múi ─────
  const G = { x: 2.135, z0: 0.13, z1: 2.2, w: 0.82 };
  hop([G.x - G.w + 0.05, G.x + G.w - 0.05, 0, 0.1, G.z0, G.z1 - 0.07], 'nhom', { bo_mat: [3, 2] });
  hop([G.x - G.w, G.x + G.w, 0.1, 0.34, G.z0, G.z1], 'giuong', { bo: 0.005, van: 0, net: 84 });
  { const n = 10, W = 1.7, w = W / n; dinh(nem(W, 0.82, 0.05, 0.02), 'vaiDau', { x: G.x, y: 0.32, z: 0.049 }); for (let i = 0; i < n; i++) dinh(nem(w + 0.004, 0.84, 0.075, 0.034, { o: 0.05 }), 'vaiDau', { x: G.x - W / 2 + w * (i + 0.5), y: 0.31, z: 0.092 }); }
  dinh(nem(1.58, 0.215, 2.0, 0.045), 'vaiTrang', { x: G.x, y: 0.335, z: 1.155 });
  // chăn: phủ theo nệm, buông ba bên, nếp gợn dày dần về lai
  const a = 0.785, zc = 2.165, r = 0.055, LL = r * Math.PI / 2, yT = 0.565;
  const chan = (x, z) => {
    const qx = Math.min(a, Math.max(-a, x)), qz = Math.min(zc, z), dx = x - qx, dz = z - qz, t = Math.hypot(dx, dz), sx = Math.sign(dx || 1);
    let y = yT + 0.005 * Math.sin(x * 5.1 + z * 2.3) * Math.sin(z * 4.2 - x) + 0.0035 * Math.sin(x * 13 - z * 8) * Math.sin(z * 11 + x * 3), h = 0, v = 0; const nx = t ? dx / t : 0, nz = t ? dz / t : 0;
    if (t < LL) { h = r * Math.sin(t / r); v = r * (1 - Math.cos(t / r)); } else { h = r + (t - LL) * 0.07; v = r + (t - LL); }
    const g = Math.atan2(dz, Math.abs(dx)), s = sx * (dz > 0 ? (Math.abs(dx) > 0 ? zc + g * 0.16 : zc + 0.25 + (a - Math.abs(qx))) : qz), k = Math.min(1, Math.max(0, (t - 0.04) / 0.2));
    h += k * (0.013 * Math.sin(s * 19 + sx) + 0.008 * Math.sin(s * 33 + sx * 2 + v * 5)) + k * 0.018;
    return [G.x + qx + nx * h, y - v, qz + nz * h];
  };
  const noi = (x, z, d) => { const e = 0.004, P = chan(x, z), A = chan(x + e, z), B = chan(x, z + e), u = A.map((q, i) => q - P[i]), w = B.map((q, i) => q - P[i]), n = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], l = Math.hypot(...n) || 1; return P.map((q, i) => q + n[i] / l * d); };
  const W = a + LL + 0.23, ZE = zc + LL + 0.23;
  dinh(mat((u, v) => noi(-W + 2 * W * u, 0.62 + (ZE - 0.62) * v, 0.004 + 0.012 * Math.min(1, v * 14)), 74, 72), 'vaiTrang');
  const dai2 = (z0, z1, day, vl, nu, nv, lech = 0, gon = 0) => { const w2 = W - 0.004 + lech; dinh(mat((u, v) => { const q = 2 * v - 1; return noi(-w2 + 2 * w2 * u, z0 + (z1 - z0) * v + gon * Math.sin(u * 9), 0.016 + day * Math.sqrt(Math.max(0, 1 - q ** 6)) + (gon ? 0.0035 * Math.sin(v * 24 + Math.sin(u * 7) * 1.4) : 0)); }, nu, nv), vl); };
  dai2(0.6, 0.86, 0.02, 'vaiKem', 70, 10); // mép chăn gấp lại
  dai2(1.36, 1.84, 0.014, 'vaiDat', 78, 30, -0.03, 0.012); // khăn vắt cuối giường
  { const w2 = W - 0.034, gs = []; for (const s of [-1, 1]) for (let i = 0; i < 34; i++) { const z = 1.38 + (i / 33) * 0.44, P = noi(s * (w2 - 0.004), z, 0.022), Q = noi(s * (w2 + 0.05), z + (ngau() - 0.5) * 0.012, 0.024); gs.push(chanGhe(P, Q, 0.0016, 0.0024)); } dinh(K.gop(gs), 'vaiDat'); }
  // gối
  const dat = (w, h, d, x, z, ng, vl, rz = 0, ry = 0) => { const g = goi(w, h, d); g.rotateZ(rz); dinh(g, vl, { x: G.x + x, y: 0.55 + (h / 2) * Math.cos(ng) * 0.96 + 0.01, z, rx: -ng, ry }); };
  dat(0.7, 0.46, 0.19, -0.38, 0.29, 0.42, 'vaiTrang', 0.02); dat(0.7, 0.46, 0.19, 0.38, 0.29, 0.42, 'vaiTrang', -0.03);
  dat(0.45, 0.45, 0.17, -0.3, 0.46, 0.5, 'vaiDat', 0.05, 0.08); dat(0.45, 0.45, 0.17, 0.32, 0.47, 0.5, 'vaiDat', -0.06, -0.06); dat(0.5, 0.3, 0.15, 0.02, 0.61, 0.56, 'vaiKem', 0.02);

  // ───── HAI TAB: 440 × 400, hai hộc ─────
  const tab = (x0) => { const x1 = x0 + 0.42, S2 = 0.36;
    hop([x0 + 0.02, x1 - 0.02, 0, 0.07, 0.04, S2 - 0.03], 'nhom', { bo_mat: [3] }); thung('S', x0, x1, 0.07, 0.48, S2, { hongT: 'giuong', hongP: 'giuong', nocHo: true });
    hop([x0 - 0.004, x1 + 0.004, 0.48, 0.5, 0.022, S2 + D + 0.004], 'giuong', { van: 0, bo: 0.0016, net: 100 }); hop([x0 + 0.02, x1 - 0.02, 0.462, 0.48, S2 - 0.03, S2 - 0.004], 'nhom', { net: 40 });
    hoc('S', x0, x1, 0.07, 0.262, S2, 'giuong', 0.24); hoc('S', x0, x1, 0.262, 0.456, S2, 'giuong', 0.2); };
  tab(0.83); tab(3.02);
  for (const { x, z } of DEN) { // đèn bàn: thân sứ, chụp vải
    tien([[0.001, 0], [0.056, 0], [0.058, 0.01], [0.05, 0.02], [0.036, 0.03], [0.036, 0.15], [0.03, 0.158], [0.008, 0.162], [0.008, 0.22], [0.001, 0.22]], 'suDat', { x, y: 0.5, z }, 40);
    tien([[0.112, 0], [0.114, 0], [0.1, 0.17], [0.098, 0.17], [0.112, 0]], 'chupVai', { x, y: 0.735, z }, 48); dinh(new T.SphereGeometry(0.03, 18, 12), 'bong', { x, y: 0.835, z }); }
  hop([0.86, 1.0, 0.5, 0.522, 0.27, 0.365], 'suTrang', { bo: 0.002 }); hop([0.865, 0.99, 0.522, 0.54, 0.275, 0.36], 'vaiDat', { bo: 0.002 }); tien(binhBau, 'suTrang', { x: 1.165, y: 0.5, z: 0.28, s: 0.5 }, 36); canhHoa(1.165, 0.605, 0.28, 11, 0.2, 0.1, 'la', 0.0045);
  lo(0.026, 0.07, 3.12, 0.5, 0.3, 'suXam', 'go'); hop([3.27, 3.4, 0.5, 0.518, 0.27, 0.36], 'suDat', { bo: 0.002 });

  // ───── BÀN TRANG ĐIỂM TREO + GƯƠNG TRÒN + GHẾ ĐÔN ─────
  { const z0 = 2.84, z1 = 3.6, zm = (z0 + z1) / 2, S2 = 0.38;
    thung('T', z0, z1, 0.58, 0.735, S2, { hongT: 'giuong', hongP: 'giuong', nocHo: true }); hop(V.T(z0 - 0.004, z1 + 0.004, 0.735, 0.757, 0.002, S2 + D + 0.004), 'giuong', { van: 2, bo: 0.0016, net: 95 });
    hoc('T', z0, zm, 0.58, 0.714, S2, 'giuong', 0.24); hoc('T', zm, z1, 0.58, 0.714, S2, 'giuong', 0.24); hop(V.T(z0 + 0.02, z1 - 0.02, 0.716, 0.735, S2 - 0.03, S2 - 0.004), 'nhom', { net: 40 });
    const q = { x: 0.03, y: 1.32, z: zm, rz: -Math.PI / 2 }; dinh(new T.CylinderGeometry(0.3, 0.3, 0.02, 72, 2), 'guong', q); dinh(new T.TorusGeometry(0.302, 0.009, 10, 72), 'tayNam', { x: 0.034, y: 1.32, z: zm, ry: Math.PI / 2 });
    lo(0.022, 0.075, 0.13, 0.757, z0 + 0.12, 'suDat', 'go'); lo(0.018, 0.1, 0.12, 0.757, z0 + 0.19, 'suXam', 'goDam'); lo(0.03, 0.045, 0.2, 0.757, z0 + 0.16, 'suTrang', 'go'); tien(binhBau, 'suTrang', { x: 0.14, y: 0.757, z: z1 - 0.15, s: 0.62 }, 40); canhHoa(0.14, 0.885, z1 - 0.15, 14, 0.22, 0.11, 'hoa', 0.006);
    const gx = 0.68, gz = zm + 0.02; dinh(new T.CylinderGeometry(0.175, 0.175, 0.02, 48, 1), 'go', { x: gx, y: 0.35, z: gz }); { const g = new T.LatheGeometry([[0.001, 0], [0.165, 0], [0.182, 0.012], [0.188, 0.035], [0.182, 0.062], [0.165, 0.076], [0.1, 0.084], [0.001, 0.087]].map(([x, y]) => new T.Vector2(x, y)), 44); dinh(g, 'vaiDau', { x: gx, y: 0.36, z: gz }); }
    for (let i = 0; i < 4; i++) { const g = i * Math.PI / 2 + Math.PI / 4; dinh(chanGhe([gx + Math.cos(g) * 0.175, 0, gz + Math.sin(g) * 0.175], [gx + Math.cos(g) * 0.13, 0.345, gz + Math.sin(g) * 0.13], 0.0095, 0.0145), 'go'); } }

  // ───── THẢM ─────
  hop([0.98, 3.3, 0, 0.014, 0.95, 2.86], 'tham', { bo: 0.005, bo_mat: [3], van: 0, lien: true, net: 78 });
  for (const b of K.dong) if (b.kieu === 'canh') b.goc = 1.5;
  return xong();
}
