/**
 * Bếp mẫu WOTU (sa bàn): dựng toàn bộ hình khối. Dùng chung cho trang web và cho bộ nướng ánh sáng
 * (scripts/bep3d/nuong.html), nên hình ở hai nơi luôn khớp nhau. SỬA HÌNH LÀ PHẢI NƯỚNG LẠI.
 *
 * Đơn vị mét. Góc chữ L ở gốc toạ độ: vế sau chạy theo x (mặt quay ra +z), vế trái chạy theo z (mặt quay ra +x), y hướng lên.
 * Hai kiểu lưới:
 *  - 'o' (ô): hộp phẳng, mỗi mặt là một mảnh trên ảnh ánh sáng (lightmap).
 *  - 'd' (đỉnh): đồ cong, ánh sáng ghi thẳng vào từng đỉnh.
 */
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const LM = 2048; // cạnh ảnh ánh sáng
export const TRAN = 4, RONG_DINH = 512; // trần độ sáng khi lưu ảnh, bề ngang ảnh ánh sáng của đỉnh
export const PHONG = 3.7, CAO = 2.62; // lòng phòng, cao tường
/** Mã màu dùng khi nướng (cho ánh sáng dội) và cũng là màu mặc định của vật liệu không đổi được. sRGB. */
export const MAU = {
  duoi: '#c2a27c', tren: '#fbf8f0', da: '#efece6', kinh: '#cedbde', thung: '#ece6da', tuong: '#f1e9dc', khung: '#4a4d49', de: '#3b3d3a',
  san: '#b98f63', go: '#b98d61', goDam: '#8f6038', thep: '#c4bdb5', thepSang: '#d8d6d3', den: '#1b1b1d', nhom: '#3a332d', suTrang: '#f4f0e8', suDat: '#9d6753', chup: '#a0634d', chupGo: '#b98d61', day: '#3a332d', vong: '#6d6b69',
  vai: '#eee5d6', la: '#66764a', hoa: '#e9dcc0', than: '#6b4d35', choc: '#c9a877', trang: '#ffffff', dat: '#ffffff', suXam: '#a9a394',
};

let hat = 11;
const ngau = () => ((hat = (hat * 16807) % 2147483647) / 2147483647);
const MAT = [ // 6 mặt hộp: trục pháp tuyến, dấu, trục U, trục V (U × V = pháp tuyến)
  [0, 1, 1, 2], [0, -1, 2, 1], [1, 1, 2, 0], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 1, 0],
];

export function dungCanh() {
  hat = 11;
  const o = new Map(), d = new Map(), manh = [], dong = []; let kh = -1; // kh: khoang tủ đang dựng
  const lay = (m, k, tao) => { if (!m.has(k)) m.set(k, tao()); return m.get(k); };

  // khoang: hộp thuộc lòng khoang tủ nào (ánh sáng nướng lúc cánh mở, đóng cánh thì tối lại); ngoai: mặt vẫn tính là mặt ngoài.
  /** Hộp [x0,x1,y0,y1,z0,z1]. vl: vật liệu; nhom: chỉ số bộ phận động (-1 = đứng yên); bo: vát mép (m); van: trục vân; mat: độ nét ảnh ánh sáng (điểm/m); bo_mat: mặt bỏ qua. */
  function hop(b, vl, { nhom = -1, bo = 0, van = null, net = 78, bo_mat = [], lien = false, khoang = -1, ngoai = null } = {}) {
    const lo = [b[0], b[2], b[4]], hi = [b[1], b[3], b[5]], s = hi.map((v, i) => v - lo[i]);
    const doc = van ?? s.indexOf(Math.max(...s)), r = Math.min(bo, ...s.map((v) => v / 2.2)), a0 = lien ? 0 : ngau() * 2, b0 = lien ? 0 : ngau() * 2;
    const K = lay(o, `${vl}|${nhom}|${khoang}`, () => ({ vl, nhom, khoang, p: [], n: [], uv: [], l: [] }));
    const uvOf = (P, n) => { const c = [0, 1, 2].filter((k) => k !== n), g = c.includes(doc) ? doc : c[0]; return [P[g] / 2.44 + a0, P[c.find((k) => k !== g)] / 1.22 + b0]; };
    const day = (P, N, L, truc) => { K.p.push(...P); K.n.push(...N); K.uv.push(...uvOf(P, truc)); K.l.push(...L); };
    MAT.forEach(([tr, dau, U, V], f) => {
      if (bo_mat.includes(f)) return;
      const nu = Math.max(2, Math.round(s[U] * net)), nv = Math.max(2, Math.round(s[V] * net));
      const m = { id: manh.length, nu, nv, nhom, trong: khoang >= 0 && !(ngoai !== null && ngoai === f) ? 1 : 0, tr, dau, U, V, lo, s, w: dau > 0 ? hi[tr] : lo[tr] };
      manh.push(m);
      const N = [0, 0, 0]; N[tr] = dau;
      const pt = (u, v, ru, rv) => { const P = [0, 0, 0]; P[tr] = m.w; P[U] = lo[U] + s[U] * u + ru; P[V] = lo[V] + s[V] * v + rv; return P; };
      const c = [[0, 0, r, r], [1, 0, -r, r], [1, 1, -r, -r], [0, 1, r, -r]].map((q) => [pt(...q), [m.id, (q[0] * s[U] + q[2]) / s[U], (q[1] * s[V] + q[3]) / s[V]]]);
      for (const i of [0, 1, 2, 0, 2, 3]) day(c[i][0], N, c[i][1], tr);
      if (!r) return;
      // Mép vát: mỗi mặt lo nửa mép của mình (từ mép phẳng ra tới giữa cung), pháp tuyến xoay dần nên bắt sáng như mép dán nẹp thật.
      const g = r * (1 - Math.SQRT1_2);
      [[0, 1, V, -1], [1, 2, U, 1], [2, 3, V, 1], [3, 0, U, -1]].forEach(([i, j, tk, dk]) => {
        const N2 = [0, 0, 0]; N2[tr] = dau * Math.SQRT1_2; N2[tk] = dk * Math.SQRT1_2;
        const keo = (P) => { const Q = [...P]; Q[tr] = m.w - dau * g; Q[tk] += dk * (r - g); return Q; };
        const A = c[i], B = c[j], A2 = keo(A[0]), B2 = keo(B[0]);
        day(A2, N2, A[1], tr); day(B2, N2, B[1], tr); day(B[0], N, B[1], tr); day(A2, N2, A[1], tr); day(B[0], N, B[1], tr); day(A[0], N, A[1], tr);
      });
    });
  }
  /** Đồ cong: thêm hình bất kỳ, ánh sáng ghi theo đỉnh. */
  function dinh(g, vl, { x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1, nhom = -1, van = 1 } = {}) {
    g = g.clone();
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, s, s)));
    const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = ngau(), c = [0, 2, 1].filter((k) => k !== van);
    for (let i = 0; i < p.count; i++) { const P = [p.getX(i), p.getY(i), p.getZ(i)]; uv[2 * i] = P[van] / 2.44 + a; uv[2 * i + 1] = (P[c[0]] + P[c[1]]) / 1.22 + a; }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.morphAttributes = {};
    lay(d, `${vl}|${nhom}`, () => ({ vl, nhom, gs: [] })).gs.push(g);
  }

  // ───── hệ toạ độ theo vế: u dọc theo vế, v cao, w từ tường ra ─────
  const V = { S: (u0, u1, v0, v1, w0, w1) => [u0, u1, v0, v1, w0, w1], T: (u0, u1, v0, v1, w0, w1) => [w0, w1, v0, v1, u0, u1] };
  const docVe = { S: 0, T: 2 }, sauVe = { S: 2, T: 0 };
  const D = 0.018, KHE = 0.0016; // dày ván, nửa khe giữa hai cánh
  const trongTu = (khoang) => (b, vl, o = {}) => hop(b, vl, { ...o, khoang });
  const matNgoai = { S: 4, T: 0 };
  /** Thùng tủ: hông, đáy, nóc, hậu, đợt. */
  function thung(ve, u0, u1, v0, v1, sau, { dot = [], vl = 'thung', hongT = vl, hongP = vl, nocHo = false } = {}) {
    const h = V[ve], hop = trongTu(++kh);
    hop(h(u0, u0 + D, v0, v1, 0.002, sau), hongT, { van: 1 }); hop(h(u1 - D, u1, v0, v1, 0.002, sau), hongP, { van: 1 });
    hop(h(u0 + D, u1 - D, v0, v0 + D, 0.002, sau), vl, { van: docVe[ve] }); if (!nocHo) hop(h(u0 + D, u1 - D, v1 - D, v1, 0.002, sau), vl, { van: docVe[ve] });
    hop(h(u0 + D, u1 - D, v0 + D, v1 - (nocHo ? 0 : D), 0.002, 0.012), vl, { van: 1 });
    for (const v of dot) hop(h(u0 + D, u1 - D, v, v + D, 0.012, sau - 0.02), vl, { van: docVe[ve] });
  }
  /** Cánh mở bản lề. ben: 0 = bản lề ở đầu u nhỏ, 1 = đầu u lớn. */
  function canh(ve, u0, u1, v0, v1, w, ben, vl) {
    const nhom = dong.length, u = ben ? u1 : u0, dau = (ben ? 1 : -1) * (ve === 'S' ? 1 : -1);
    dong.push({ kieu: 'canh', truc: ve === 'S' ? [u, 0, w] : [w, 0, u], dau, khoang: kh });
    hop(V[ve](u0 + KHE, u1 - KHE, v0 + KHE, v1 - KHE, w, w + D), vl, { nhom, khoang: kh, ngoai: matNgoai[ve], bo: 0.0016, van: 1, net: 95 });
  }
  /** Ngăn kéo: mặt hộc + thành + đáy. */
  function hoc(ve, u0, u1, v0, v1, w, vl, xa) {
    const nhom = dong.length, h = V[ve], a = u0 + 0.032, b = u1 - 0.032, c = v0 + 0.03, e = v1 - 0.06, s = 0.045, t = 0.014;
    dong.push({ kieu: 'hoc', huong: ve === 'S' ? [0, 0, 1] : [1, 0, 0], xa, khoang: kh });
    hop(h(u0 + KHE, u1 - KHE, v0 + KHE, v1 - KHE, w, w + D), vl, { nhom, khoang: kh, ngoai: matNgoai[ve], bo: 0.0016, van: docVe[ve], net: 95 });
    hop(h(a, a + t, c, e, s, w), 'thung', { nhom, khoang: kh }); hop(h(b - t, b, c, e, s, w), 'thung', { nhom, khoang: kh }); hop(h(a + t, b - t, c, e, s, s + t), 'thung', { nhom, khoang: kh }); hop(h(a + t, b - t, c + 0.008, c + 0.018, s + t, w), 'thung', { nhom, khoang: kh });
  }

  // ───── VỎ PHÒNG ─────
  const R = PHONG, t = 0.13;
  hop([-0.004, R, -0.02, 0, -0.004, R], 'san', { net: 82, van: 0, lien: true, bo_mat: [1, 3, 5] });
  hop([-t, R, 0, CAO, -t, 0], 'tuong', { net: 70, bo_mat: [0, 1, 2, 3, 5] }); hop([-t, 0, 0, CAO, 0, R], 'tuong', { net: 70, bo_mat: [1, 2, 3, 4, 5] });
  // khung than bọc ngoài tường và mép cắt
  hop([-t, R, 0, CAO + 0.05, -t, -0.001], 'khung', { net: 14, bo_mat: [4, 3] }); hop([-t, -0.001, 0, CAO + 0.05, 0, R], 'khung', { net: 14, bo_mat: [0, 3, 5] });
  hop([-0.001, R, CAO, CAO + 0.05, -0.001, 0.0], 'khung', { net: 40, bo_mat: [0, 1, 2, 3, 5] }); hop([-0.001, 0, CAO, CAO + 0.05, 0, R], 'khung', { net: 40, bo_mat: [1, 2, 3, 4, 5] });
  hop([R, R + 0.07, 0, CAO + 0.05, -t, 0.03], 'khung', { net: 24, bo: 0.004, bo_mat: [3] }); hop([-t, 0.03, 0, CAO + 0.05, R, R + 0.07], 'khung', { net: 24, bo: 0.004, bo_mat: [3] });
  hop([R, R + 0.07, -0.1, 0, -t, R + 0.07], 'khung', { net: 24, bo_mat: [3] }); hop([-t, R, -0.1, 0, R, R + 0.07], 'khung', { net: 24, bo_mat: [0, 3] });
  // đế bo góc
  { const a = -t - 0.13, b = R + 0.2, r = 0.16, s = new T.Shape();
    s.moveTo(a + r, a); s.lineTo(b - r, a); s.absarc(b - r, a + r, r, -Math.PI / 2, 0); s.lineTo(b, b - r); s.absarc(b - r, b - r, r, 0, Math.PI / 2); s.lineTo(a + r, b); s.absarc(a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(a, a + r); s.absarc(a + r, a + r, r, Math.PI, Math.PI * 1.5);
    const g = new T.ExtrudeGeometry(s, { depth: 0.22, bevelThickness: 0.014, bevelSize: 0.014, bevelOffset: -0.014, bevelSegments: 3, curveSegments: 14 }); g.rotateX(Math.PI / 2); dinh(g, 'de', { y: -0.1 }); }
  // len chân tường chỗ hở, hộp trần nối tủ trên
  hop([0.012, R, 0, 0.07, 0, 0.012], 'suTrang', { bo_mat: [1, 3, 5] }); hop([0, 0.012, 0, 0.07, 0.012, R], 'suTrang', { bo_mat: [1, 3, 5] });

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
  const chanGhe = (a, b, r0, r1) => { const P = new T.Vector3(...a), Q = new T.Vector3(...b), g = new T.CylinderGeometry(r1, r0, P.distanceTo(Q), 14, 5); g.translate(0, P.distanceTo(Q) / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), Q.clone().sub(P).normalize())); g.translate(...a); return g; };
  const cung = (R1, day, cao, goc) => { const s = new T.Shape(); s.absarc(0, 0, R1, Math.PI / 2 - goc, Math.PI / 2 + goc, false); s.absarc(0, 0, R1 - day, Math.PI / 2 + goc, Math.PI / 2 - goc, true); const g = new T.ExtrudeGeometry(s, { depth: cao, bevelThickness: 0.006, bevelSize: 0.006, bevelOffset: -0.006, bevelSegments: 2, curveSegments: 20, steps: 2 }); g.rotateX(-Math.PI / 2); return g; };
  const demGoc = (w, dd, h, bo) => { // nệm: hộp bo tròn, lưới mịn để bóng mềm
    const g = new T.BoxGeometry(w, h, dd, 20, 6, 20), p = g.attributes.position, n = g.attributes.normal, a = new T.Vector3(), b = new T.Vector3(), H2 = [w / 2, h / 2, dd / 2], rr = Math.min(bo, h * 0.46);
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const thu = 1 - 0.07 * (a.z / dd + 0.5); b.set(...['x', 'y', 'z'].map((k, q) => T.MathUtils.clamp(a[k], -H2[q] + rr, H2[q] - rr))); a.sub(b).normalize(); n.setXYZ(i, a.x, a.y, a.z); b.addScaledVector(a, rr); const u = 1 - (2 * b.x / w) ** 2, v = 1 - (2 * b.z / dd) ** 2; p.setXYZ(i, b.x * thu, b.y + h / 2 + (a.y > 0 ? 0.01 * u * v : 0), b.z); }
    return g; };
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
  const tien = (ds, vl, q, n = 40) => { // mịn thêm theo chiều cao để ánh sáng theo đỉnh không gãy
    const c = []; ds.forEach((p, i) => { if (i) { const a = ds[i - 1], k = Math.max(1, Math.round(Math.hypot(p[0] - a[0], p[1] - a[1]) / 0.03)); for (let j = 1; j < k; j++) c.push([a[0] + (p[0] - a[0]) * j / k, a[1] + (p[1] - a[1]) * j / k]); } c.push(p); });
    dinh(new T.LatheGeometry(c.map(([a, b]) => new T.Vector2(a, b)), n), vl, q); };
  const binhBau = [[0.001, 0], [0.045, 0], [0.062, 0.02], [0.082, 0.075], [0.08, 0.12], [0.055, 0.165], [0.034, 0.185], [0.034, 0.215], [0.041, 0.225], [0.036, 0.225], [0.029, 0.212], [0.029, 0.185], [0.001, 0.18]];
  const cocCo = (r, h) => [[0.001, 0], [r * 0.92, 0], [r, 0.008], [r, h], [r - 0.005, h], [r - 0.005, 0.012], [0.001, 0.012]];
  const lo = (r, h, x, y, z, vl, nap) => { tien([[0.001, 0], [r * 0.9, 0], [r, 0.01], [r, h - 0.012], [r * 0.9, h], [0.001, h]], vl, { x, y, z }, 32); if (nap) tien([[0.001, 0], [r * 0.95, 0], [r * 0.97, 0.004], [r * 0.97, 0.014], [r * 0.9, 0.018], [0.001, 0.018]], nap, { x, y: y + h, z }, 32); };
  /** Cành hoa khô: thân cong + chùm hạt tròn nhỏ. */
  function canhHoa(x, y, z, n, cao, toa, vlHoa, r = 0.0075) {
    const hs = [], cs = [], bi = new T.IcosahedronGeometry(1, 1); bi.deleteAttribute('uv');
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + ngau(), k = toa * (0.35 + ngau() * 0.65), h = cao * (0.7 + ngau() * 0.3), E = new T.Vector3(Math.cos(a) * k, h, Math.sin(a) * k);
      const c = new T.QuadraticBezierCurve3(new T.Vector3(), new T.Vector3(E.x * 0.25, h * 0.6, E.z * 0.25), E); cs.push(new T.TubeGeometry(c, 7, 0.0012, 4));
      for (let j = 0; j < 11; j++) { const P = c.getPoint(0.5 + 0.5 * (j / 10)), g = bi.clone(), q = 0.03 * (1.25 - j / 10); g.scale(r * (0.7 + ngau() * 0.6), r * (0.7 + ngau() * 0.6), r * (0.7 + ngau() * 0.6)); g.translate(P.x + (ngau() - 0.5) * q * 2, P.y + (ngau() - 0.5) * q, P.z + (ngau() - 0.5) * q * 2); hs.push(g.index ? g : g); }
    }
    dinh(gop(cs), 'la', { x, y, z }); dinh(gop(hs), vlHoa, { x, y, z });
  }
  /** Lá: hai cánh gập nhẹ theo sống lá, 6 đỉnh. */
  const la1 = (l, w) => { const g = new T.BufferGeometry(), h = w * 0.35; g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, -w, h, l * 0.45, 0, 0, l * 0.5, w, h, l * 0.45, 0, -h * 0.3, l], 3)); g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]); g.computeVertexNormals(); return g; };
  const gop = (gs) => mergeGeometries(gs.map((g) => { g = g.clone(); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; }));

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
  // cây ô liu trong chậu
  { const x = 3.34, z = 0.42; tien([[0.001, 0], [0.1, 0], [0.13, 0.03], [0.168, 0.14], [0.172, 0.24], [0.15, 0.33], [0.142, 0.345], [0.13, 0.345], [0.136, 0.325], [0.13, 0.3], [0.001, 0.3]], 'suTrang', { x, z }, 56); tien([[0.13, 0], [0.001, 0]], 'than', { x, y: 0.303, z }, 24);
    const than = [], gs = [], moc = (P, h, l, r, bac) => { const Q = P.clone().addScaledVector(h, l); const c = new T.QuadraticBezierCurve3(P, P.clone().addScaledVector(h, l * 0.5).add(new T.Vector3((ngau() - 0.5) * l * 0.18, 0, (ngau() - 0.5) * l * 0.18)), Q), g = new T.TubeGeometry(c, 6, r, 7), p = g.attributes.position; for (let i = 0; i <= 6; i++) { const C = c.getPoint(i / 6), k = 1 - 0.4 * (i / 6); for (let j = 0; j <= 7; j++) { const q = i * 8 + j; p.setXYZ(q, C.x + (p.getX(q) - C.x) * k, C.y + (p.getY(q) - C.y) * k, C.z + (p.getZ(q) - C.z) * k); } } than.push(g);
      if (bac >= 2) for (let i = 0; i < 15; i++) { const C = c.getPoint(0.15 + 0.85 * ngau()), a = ngau() * 6.283, f = la1(0.05 + ngau() * 0.028, 0.0095); f.rotateX(-0.75 + ngau() * 1.2); f.rotateY(a); f.translate(C.x, C.y, C.z); gs.push(f); }
      if (bac < 4) { const n = bac === 0 ? 4 : 3; for (let i = 0; i < n; i++) { const a = i * (6.283 / n) + ngau() * 1.2, toa = bac === 0 ? 0.62 : 0.75, H = new T.Vector3(Math.cos(a) * toa, 0.85, Math.sin(a) * toa).lerp(h, 0.42).normalize(); moc(bac === 0 ? c.getPoint(0.72 + 0.28 * (i / (n - 1))) : c.getPoint(0.5 + 0.5 * (i / (n - 1))), H, l * (bac === 0 ? 0.42 : 0.74) * (0.8 + ngau() * 0.35), r * 0.55, bac + 1); } } };
    moc(new T.Vector3(0, 0, 0), new T.Vector3(0.05, 1, 0.04).normalize(), 0.72, 0.0135, 0); dinh(gop(than), 'than', { x, y: 0.29, z }); dinh(gop(gs), 'la', { x, y: 0.29, z }); }
  // nền quanh sa bàn, chỉ để hứng bóng
  hop([-2.4, R + 2.4, -0.34, -0.335, -2.4, R + 2.4], 'dat', { net: 15, bo_mat: [0, 1, 3, 4, 5], lien: true });

  // ───── xếp mảnh vào ảnh ánh sáng ─────
  const xep = [...manh].sort((a, b) => b.nv - a.nv || b.nu - a.nu); let X = 0, Y = 0, H = 0;
  for (const m of xep) { const w = m.nu + 2, h = m.nv + 2; if (X + w > LM) { X = 0; Y += H; H = 0; } m.X = X + 1; m.Y = Y + 1; X += w; H = Math.max(H, h); }
  const caoDung = Math.ceil(Y + H);
  const oRa = [...o.values()].map((K) => {
    const g = new T.BufferGeometry(), l = new Float32Array(K.l.length);
    for (let i = 0; i < l.length; i += 3) { const m = manh[K.l[i]]; l[i] = (m.X + K.l[i + 1] * m.nu) / LM; l[i + 1] = (m.Y + K.l[i + 2] * m.nv) / caoDung; l[i + 2] = m.trong; }
    g.setAttribute('position', new T.Float32BufferAttribute(K.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(K.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(K.uv, 2)); g.setAttribute('uvs', new T.BufferAttribute(l, 3));
    return { kieu: 'o', vl: K.vl, nhom: K.nhom, khoang: K.khoang, g };
  });
  let bat0 = 0;
  const dRa = [...d.values()].map((K) => { const g = mergeGeometries(K.gs); const r = { kieu: 'd', vl: K.vl, nhom: K.nhom, khoang: -1, g, tu: bat0 }; bat0 += g.attributes.position.count; return r; });
  return { luoi: [...oRa, ...dRa], manh, dong, caoDung, soDinh: bat0 };
}

export const GOC_MO = 1.65;
/** Ma trận của một bộ phận động khi mở k (0 → 1). */
export function maTran(b, k, m = new T.Matrix4()) {
  if (b.kieu === 'hoc') return m.makeTranslation(b.huong[0] * b.xa * k, 0, b.huong[2] * b.xa * k);
  const [x, , z] = b.truc; return m.makeTranslation(x, 0, z).multiply(new T.Matrix4().makeRotationY(b.dau * GOC_MO * k)).multiply(new T.Matrix4().makeTranslation(-x, 0, -z));
}
