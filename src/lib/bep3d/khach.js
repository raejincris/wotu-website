/** Phòng khách mẫu WOTU (sa bàn): kệ TV treo, mảng ốp phẳng và lam sóng, tủ kệ trang trí, sofa góc. SỬA HÌNH LÀ PHẢI NƯỚNG LẠI. */
import * as T from 'three';
import { taoKhoi, PHONG as R, CAO } from './khoi.js';

const DC = { x: 3.38, y: 1.46, z: 0.52 }; // đèn cây
export const BONG = [{ ...DC, y: DC.y + 0.11, r: 0.035, k: 1.7 }], ledK = (y) => (y > 2.3 ? 0.85 : y < 0.4 ? 0.6 : 0.3), VOM = [2.0, 1.3, 2.2];
export const GOC_NHIN = {
  tong: { t: [1.72, 0.86, 1.72], az: 45, po: 57, d: 15.2 },
  tv: { t: [0.2, 1.1, 1.95], az: 70, po: 70, d: 6.6 },
  ke: { t: [0.2, 1.3, 0.55], az: 58, po: 72, d: 4.6 },
  sofa: { t: [2.6, 0.45, 1.9], az: 14, po: 58, d: 6.8 },
};

export function dung() {
  const K = taoKhoi(), { hop, dinh, thung, canh, hoc, vo, xong, V, D, ngau, tien, lo, canhHoa, chanGhe, nem, goi, rem, cay, binhBau, cocCo } = K;
  vo();
  const Z0 = 0.96, Z1 = 3.12, ZL = 2.6, OY = 2.4;

  // ───── MẢNG ỐP SAU TIVI: ba tấm phẳng + lam sóng, hộp trần có đèn hắt ─────
  hop(V.T(Z0, Z1, 0, OY, 0.0005, 0.004), 'tayNam', { bo_mat: [1], net: 10 });
  for (let i = 0, w = (ZL - Z0) / 2; i < 2; i++) hop(V.T(Z0 + i * w + (i ? 0.0025 : 0), Z0 + (i + 1) * w - 0.0025, 0, OY, 0.004, 0.022), 'op', { van: 1, bo: 0.0012, bo_mat: [1, 3], net: 66 });
  { const n = 11, b = (Z1 - ZL) / n, g = new T.CylinderGeometry(b / 2 - 0.0012, b / 2 - 0.0012, OY, 7, 40, true, 0, Math.PI); g.scale(1.1, 1, 1); for (let i = 0; i < n; i++) dinh(g, 'op', { x: 0.012, y: OY / 2, z: ZL + b * (i + 0.5) }); hop(V.T(ZL, Z1, 0, OY, 0.004, 0.0125), 'op', { bo_mat: [1, 3], net: 40, van: 1 }); }
  hop(V.T(Z0, Z1 + 0.05, OY + 0.02, CAO, 0, 0.14), 'tuong', { bo_mat: [1], net: 60 }); hop(V.T(Z0 + 0.05, Z1 - 0.03, OY + 0.012, OY + 0.0195, 0.088, 0.102), 'led');

  // ───── KỆ TV TREO: dài 2,12, bốn hộc, đèn hắt sàn ─────
  const K0 = 0.98, K1 = 3.1, S = 0.38, KY = 0.27, KT = 0.55, kw = (K1 - K0) / 4;
  for (let i = 0; i < 4; i++) { const a = K0 + i * kw; thung('T', a, a + kw, KY, KT, S, { hongT: i ? 'thung' : 'ke', hongP: i < 3 ? 'thung' : 'ke', nocHo: true }); hoc('T', a, a + kw, KY, KT - 0.024, S, 'ke', 0.27); }
  hop(V.T(K0, K1, KT - 0.02, KT, S - 0.03, S - 0.004), 'nhom', { net: 40 }); hop(V.T(K0 - 0.004, K1 + 0.004, KT, KT + 0.022, 0.022, S + D + 0.006), 'ke', { van: 2, bo: 0.0016, net: 95 });
  hop(V.T(K0 + 0.03, K1 - 0.03, KY - 0.0075, KY - 0.0005, 0.12, 0.133), 'led');
  // tivi 65 inch treo tường
  { const c = 1.8; hop(V.T(c - 0.5, c + 0.5, 1.05, 1.5, 0.022, 0.05), 'tayNam', { net: 30 }); hop(V.T(c - 0.725, c + 0.725, 0.86, 1.69, 0.05, 0.078), 'manHinh', { bo: 0.004, net: 60 }); hop(V.T(c - 0.72, c + 0.72, 0.866, 1.684, 0.0781, 0.0786), 'kinhDen', { net: 60, bo_mat: [1, 2, 3, 4, 5] });
    hop(V.T(c - 0.46, c + 0.46, KT + 0.022, KT + 0.08, 0.17, 0.26), 'tayNam', { bo: 0.012, net: 60 }); }
  const yk = KT + 0.022; tien(binhBau, 'suDat', { x: 0.2, y: yk, z: 2.83, s: 0.92 }, 44); canhHoa(0.2, yk + 0.19, 2.83, 16, 0.34, 0.16, 'hoa', 0.0075); hop(V.T(1.03, 1.24, yk, yk + 0.026, 0.12, 0.28), 'suTrang', { bo: 0.002 }); hop(V.T(1.04, 1.23, yk + 0.026, yk + 0.048, 0.13, 0.275), 'suDat', { bo: 0.002 }); tien(cocCo(0.045, 0.06), 'suXam', { x: 0.2, y: yk + 0.048, z: 1.13 }, 36);

  // ───── TỦ KỆ TRANG TRÍ KỊCH TRẦN: rộng 900, sâu 340, dưới cánh, trên ô hở ─────
  { const a = 0.004, b = 0.93, m = (a + b) / 2, S2 = 0.32, w = S2 + D, T0 = 0.08, TM = 0.8, TT = 2.58;
    hop(V.T(a, b, 0, T0, 0.02, S2 - 0.03), 'nhom', { bo_mat: [3] }); thung('T', a, b - D, T0, TM, S2, { dot: [0.42] }); canh('T', a, m, T0, TM - 0.004, S2, 0, 'tu'); canh('T', m, b - D, T0, TM - 0.004, S2, 1, 'tu');
    const g = (p, o = {}) => hop(p, 'tu', { bo: 0.0014, net: 100, ...o });
    g(V.T(b - D, b, 0, TT + D, 0.002, w), { van: 1 }); g(V.T(a, a + D, TM, TT, 0.002, w), { van: 1 }); g(V.T(m - D / 2, m + D / 2, TM + D, TT, 0.012, w - 0.004), { van: 1 }); g(V.T(a, b - D, TT, TT + D, 0.002, w), { van: 2 }); g(V.T(a + D, b - D, TM, TM + D, 0.002, w), { van: 2 }); hop(V.T(a + D, b - D, TM + D, TT, 0.002, 0.012), 'tu', { van: 1, net: 90 });
    const h = (TT - TM - D) / 4, yo = (i) => TM + D + i * h; for (let i = 1; i < 4; i++) for (const [p, q] of [[a + D, m - D / 2], [m + D / 2, b - D]]) g(V.T(p, q, yo(i) - D, yo(i), 0.012, w - 0.006), { van: 2 });
    for (const i of [2, 4]) for (const [p, q] of [[a + D, m - D / 2], [m + D / 2, b - D]]) hop(V.T(p + 0.02, q - 0.02, yo(i) - D - (i === 4 ? -D : 0) - 0.0075, yo(i) - D - (i === 4 ? -D : 0) - 0.0005, w - 0.07, w - 0.058), 'led');
    const sach = (z, y, n, bang) => { for (let i = 0; i < n; i++) { const d = 0.018 + ngau() * 0.018, c = 0.19 + ngau() * 0.08; hop(V.T(z, z + d - 0.001, y, y + c, 0.05, 0.05 + 0.15 + ngau() * 0.03), bang[i % bang.length], { bo: 0.0015 }); z += d; } return z; };
    const zt = a + D + 0.02, zp = m + 0.03;
    sach(zt, yo(0), 9, ['suTrang', 'vaiKem', 'suXam', 'vaiDat']); lo(0.05, 0.15, 0.17, yo(0), zp + 0.1, 'suXam'); lo(0.04, 0.1, 0.18, yo(0), zp + 0.24, 'suTrang', 'go');
    tien(binhBau, 'suTrang', { x: 0.17, y: yo(1), z: zt + 0.2, s: 1.15 }, 44); sach(zp, yo(1), 7, ['vaiNau', 'suTrang', 'vaiKem']); dinh(new T.TorusGeometry(0.07, 0.02, 14, 40), 'go', { x: 0.18, y: yo(1) + 0.09, z: zp + 0.3, ry: 0.9 });
    hop(V.T(zt + 0.02, zt + 0.24, yo(2), yo(2) + 0.03, 0.08, 0.24), 'vaiDat', { bo: 0.002 }); hop(V.T(zt + 0.03, zt + 0.23, yo(2) + 0.03, yo(2) + 0.055, 0.09, 0.235), 'suTrang', { bo: 0.002 }); tien(cocCo(0.05, 0.07), 'suDat', { x: 0.17, y: yo(2) + 0.055, z: zt + 0.13 }, 36); lo(0.055, 0.2, 0.17, yo(2), zp + 0.2, 'suDat');
    sach(zp + 0.1, yo(3), 10, ['suTrang', 'suXam', 'vaiKem', 'vaiNau']); tien(binhBau, 'suXam', { x: 0.17, y: yo(3), z: zt + 0.12, s: 0.85 }, 40); lo(0.045, 0.09, 0.17, yo(3), zt + 0.29, 'suTrang', 'go'); }

  // ───── RÈM: hộp rèm, voan giữa, hai cánh rèm dày ─────
  hop([0.342, R, 2.5, CAO, 0, 0.2], 'tuong', { bo_mat: [1, 5], net: 60 });
  rem(1.05, 2.95, 0.015, 2.52, 0.07, 'voan', { song: 0.1, bien: 0.022 }); rem(0.5, 1.22, 0.012, 2.52, 0.135, 'rem', { song: 0.115, bien: 0.034 }); rem(2.8, 3.52, 0.012, 2.52, 0.135, 'rem', { song: 0.115, bien: 0.034 });

  // ───── SOFA GÓC ─────
  { const x1 = 3.56, sau = 0.94, z0 = 0.98, z1 = 3.2, x0 = x1 - sau, xc = 1.98, zc = z0 + 0.92, day = 0.2, q = (g, x, y, z, o = {}) => dinh(g, 'sofa', { x, y, z, ...o });
    for (const [x, z] of [[xc + 0.08, z0 + 0.08], [xc + 0.08, zc - 0.08], [x1 - 0.08, z0 + 0.08], [x1 - 0.08, z1 - 0.08], [x0 + 0.08, z1 - 0.08]]) dinh(new T.CylinderGeometry(0.018, 0.014, 0.09, 16), 'goDam', { x, y: 0.045, z });
    q(nem(sau, 0.2, z1 - z0, 0.03), (x0 + x1) / 2, 0.085, (z0 + z1) / 2); q(nem(x0 - xc + 0.06, 0.2, zc - z0, 0.03), (xc + x0 + 0.06) / 2, 0.085, (z0 + zc) / 2); // đế
    q(nem(day, 0.44, z1 - z0, 0.06), x1 - day / 2, 0.26, (z0 + z1) / 2); // lưng
    q(nem(sau - 0.04, 0.32, 0.19, 0.06), (x0 + x1) / 2 + 0.01, 0.26, z1 - 0.095); // tay
    const zz = [zc, (zc + z1 - 0.19) / 2, z1 - 0.19]; q(nem(x1 - day - xc, 0.17, zc - z0, 0.055, { phong: 0.02 }), (xc + x1 - day) / 2, 0.275, (z0 + zc) / 2); for (let i = 0; i < 2; i++) q(nem(sau - day, 0.17, zz[i + 1] - zz[i] - 0.004, 0.055, { phong: 0.02 }), (x0 + x1 - day) / 2, 0.275, (zz[i] + zz[i + 1]) / 2);
    const lung = [[z0 + 0.02, zc], [zz[0], zz[1]], [zz[1], zz[2]]]; for (const [a, b] of lung) q(nem(0.17, 0.42, b - a - 0.012, 0.075, { phong: 0.015 }), x1 - day - 0.075, 0.44, (a + b) / 2, { rz: -0.14 });
    const gd = (w, h, d, x, y, z, ry, ng, vl, rz = 0) => { const g = goi(w, h, d); g.rotateZ(rz); g.rotateX(-ng); dinh(g, vl, { x, y, z, ry }); };
    gd(0.46, 0.46, 0.17, x1 - 0.46, 0.665, z1 - 0.42, -Math.PI / 2 - 0.25, 0.34, 'vaiDat', 0.06); gd(0.5, 0.32, 0.15, x1 - 0.5, 0.61, zc + 0.3, -Math.PI / 2 + 0.12, 0.42, 'vaiKem'); gd(0.46, 0.46, 0.17, x1 - 0.45, 0.665, z0 + 0.32, -Math.PI / 2 + 0.3, 0.34, 'vaiNau', -0.05);
    // khăn vắt trên ghế dài
    dinh(K.mat((u, v) => { const s = (u - 0.5) * 1.42, L = (zc - z0) / 2 - 0.03, t = Math.max(0, Math.abs(s) - L), r = 0.05, LL = r * Math.PI / 2, h = t < LL ? r * Math.sin(t / r) : r + 0.006 * Math.sin(v * 20), w = t < LL ? r * (1 - Math.cos(t / r)) : r + t - LL; return [xc + 0.16 + 0.42 * v + 0.012 * Math.sin(s * 6), 0.468 + 0.018 * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(s) / L) ** 4)) + 0.004 * Math.sin(v * 22 + s * 3) - w, (z0 + zc) / 2 + Math.sign(s) * (Math.min(L, Math.abs(s)) + h + 0.006)]; }, 54, 22, true), 'vaiKem'); }

  // ───── BÀN TRÀ TRÒN, GHẾ ĐƠN, THẢM, ĐÈN CÂY, CÂY ─────
  hop([0.92, 3.2, 0, 0.014, 0.72, 3.3], 'tham', { bo: 0.005, bo_mat: [3], van: 0, lien: true, net: 78 });
  { const x = 1.5, z = 2.36, y = 0.36, r = 0.42; tien([[0.001, 0], [r - 0.02, 0], [r - 0.004, 0.006], [r, 0.018], [r, 0.03], [r - 0.006, 0.04], [r - 0.02, 0.044], [0.001, 0.044]], 'goDam', { x, y: y - 0.044, z }, 84); for (let i = 0; i < 3; i++) { const g = i * 2.094 + 0.5; dinh(new T.CylinderGeometry(0.062, 0.062, y - 0.056, 30, 8), 'goDam', { x: x + Math.cos(g) * 0.24, y: 0.013 + (y - 0.056) / 2, z: z + Math.sin(g) * 0.24 }); }
    hop([x - 0.27, x - 0.03, y, y + 0.024, z + 0.02, z + 0.2], 'suTrang', { bo: 0.002 }); hop([x - 0.255, x - 0.045, y + 0.024, y + 0.044, z + 0.03, z + 0.185], 'vaiDat', { bo: 0.002 }); tien([[0.001, 0], [0.04, 0], [0.072, 0.03], [0.078, 0.05], [0.073, 0.05], [0.066, 0.032], [0.036, 0.008], [0.001, 0.008]], 'suXam', { x: x - 0.15, y: y + 0.044, z: z + 0.11 }, 44);
    tien(binhBau, 'suTrang', { x: x + 0.14, y, z: z - 0.13, s: 0.95 }, 48); canhHoa(x + 0.14, y + 0.2, z - 0.13, 18, 0.27, 0.16, 'hoa'); }
  { // Ghế đơn khung gỗ, mặt ghế nhìn về +z của riêng nó. Mặt ngồi dốc 0,12 rad, lưng ngả NG rad; nệm lưng tì lên nệm ngồi và áp sát khung lưng.
    const q = { x: 1.28, z: 3.17, ry: 2.55 }, G = (g, vl) => dinh(g, vl, q), c = (a, b, r = 0.014, r1 = r) => G(chanGhe(a, b, r, r1), 'goDam');
    const NG = 0.363, ray = (z) => 0.2664 + 0.12 * z, L0 = [ray(-0.215), -0.215], lung = (s, n = 0) => [L0[0] + s * Math.cos(NG) + n * Math.sin(NG), L0[1] - s * Math.sin(NG) + n * Math.cos(NG)];
    for (const s of [-1, 1]) {
      c([s * 0.325, 0.012, 0.31], [s * 0.325, 0.552, 0.27], 0.017, 0.013); c([s * 0.325, 0.012, -0.4], [s * 0.325, 0.546, -0.27], 0.017, 0.013); // chân
      { const g = nem(0.058, 0.024, 0.69, 0.011, { phong: 0, o: 0.05 }); g.rotateX(-0.02); g.translate(s * 0.325, 0.546, -0.012); G(g, 'goDam'); } // tay vịn
      c([s * 0.296, ray(0.3), 0.3], [s * 0.296, ray(-0.345), -0.345]); c([s * 0.296, ...lung(0)], [s * 0.296, ...lung(0.612)], 0.013, 0.015); // thanh hông, trụ lưng
    }
    for (const z of [0.285, 0.1, -0.08, -0.25]) c([-0.31, ray(z), z], [0.31, ray(z), z], z === 0.285 ? 0.0145 : 0.011);
    for (const d of [0.3, 0.45, 0.6]) c([-0.306, ...lung(d)], [0.306, ...lung(d)], d === 0.6 ? 0.0145 : 0.01);
    { const g = nem(0.55, 0.12, 0.56, 0.045, { phong: 0.016 }); g.rotateX(-0.12); g.translate(0, ray(0.02) + 0.0145, 0.02); G(g, 'vaiKem'); }
    { const g = nem(0.55, 0.115, 0.5, 0.045, { phong: 0.016 }); g.rotateX(Math.PI / 2 - NG); g.translate(0, ...lung(0.13 + 0.25, 0.0145)); G(g, 'vaiKem'); } }
  { const { x, y, z } = DC; tien([[0.001, 0], [0.13, 0], [0.132, 0.006], [0.128, 0.014], [0.02, 0.02], [0.001, 0.02]], 'tayNam', { x, z }, 44); dinh(new T.CylinderGeometry(0.009, 0.009, y + 0.06, 12, 30), 'tayNam', { x, y: (y + 0.06) / 2, z }); tien([[0.165, 0], [0.167, 0], [0.135, 0.23], [0.133, 0.23], [0.165, 0]], 'chupVai', { x, y, z }, 56); dinh(new T.SphereGeometry(0.035, 18, 12), 'bong', { x, y: y + 0.11, z }); }
  cay(0.36, 3.42);
  for (const b of K.dong) if (b.kieu === 'canh') b.goc = 1.5;
  return xong();
}
