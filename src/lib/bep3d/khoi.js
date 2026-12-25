/**
 * Bộ dựng hình dùng chung cho các phòng mẫu 3D (bếp, phòng ngủ, phòng khách): vỏ phòng, thùng tủ, cánh, ngăn kéo, nệm, đồ bày.
 * Chạy ở cả trang web lẫn bộ nướng ánh sáng (scripts/bep3d/nuong.mjs) nên hình hai nơi luôn khớp. SỬA HÌNH LÀ PHẢI NƯỚNG LẠI.
 *
 * Đơn vị mét. Góc phòng ở gốc toạ độ: vế S chạy theo x (mặt quay ra +z), vế T chạy theo z (mặt quay ra +x), y hướng lên.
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
  tu: '#c2a27c', op: '#c2a27c', giuong: '#c2a27c', vaiDau: '#e0d3c0', ke: '#c2a27c', sofa: '#e6dccb', kinhTrong: '#ffffff',
  vaiTrang: '#f3eee5', vaiKem: '#e4d9c8', vaiDat: '#9c5b43', vaiNau: '#7a5c45', vaiXam: '#9b9992', tham: '#e3dac9', rem: '#d9cbb6', voan: '#f6f1e8', chupVai: '#f0e2cb', guong: '#c9cdce', tayNam: '#24211f', manHinh: '#1b1b1d', bepTu: '#1b1b1d', kinhDen: '#1b1b1d', soLed: '#1b1b1d',
};

let hat = 11;
const ngau = () => ((hat = (hat * 16807) % 2147483647) / 2147483647);
const MAT = [ // 6 mặt hộp: trục pháp tuyến, dấu, trục U, trục V (U × V = pháp tuyến)
  [0, 1, 1, 2], [0, -1, 2, 1], [1, 1, 2, 0], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 1, 0],
];

export function taoKhoi() {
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
  function dinh(g, vl, { x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1, nhom = -1, van = 1, trong = 0 } = {}) {
    g = g.clone();
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(s, s, s)));
    const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = ngau(), c = [0, 2, 1].filter((k) => k !== van);
    for (let i = 0; i < p.count; i++) { const P = [p.getX(i), p.getY(i), p.getZ(i)]; uv[2 * i] = P[van] / 2.44 + a; uv[2 * i + 1] = (P[c[0]] + P[c[1]]) / 1.22 + a; }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.morphAttributes = {};
    lay(d, `${vl}|${nhom}|${trong}`, () => ({ vl, nhom, trong, gs: [] })).gs.push(g);
  }

  // ───── hệ toạ độ theo vế: u dọc theo vế, v cao, w từ tường ra ─────
  const V = { S: (u0, u1, v0, v1, w0, w1) => [u0, u1, v0, v1, w0, w1], T: (u0, u1, v0, v1, w0, w1) => [w0, w1, v0, v1, u0, u1] };
  const docVe = { S: 0, T: 2 }, sauVe = { S: 2, T: 0 };
  const D = 0.018, KHE = 0.0016; // dày ván, nửa khe giữa hai cánh
  const trongTu = (khoang) => (b, vl, o = {}) => hop(b, vl, { ...o, khoang });
  const matNgoai = { S: 4, T: 0 };
  /** Thùng tủ: hông, đáy, nóc, hậu, đợt. */
  function thung(ve, u0, u1, v0, v1, sau, { dot = [], vl = 'thung', hongT = vl, hongP = vl, nocHo = false, ho = false } = {}) {
    const h = V[ve], hopT = ho ? hop : trongTu(++kh);
    const lo2 = ve === 'S' ? [1, 0] : [5, 4]; // hông lộ ra ngoài (vật liệu khác lòng tủ) thì mặt ngoài không tối theo lòng tủ
    hopT(h(u0, u0 + D, v0, v1, 0.002, sau), hongT, { van: 1, ngoai: hongT === vl ? null : lo2[0] }); hopT(h(u1 - D, u1, v0, v1, 0.002, sau), hongP, { van: 1, ngoai: hongP === vl ? null : lo2[1] });
    hopT(h(u0 + D, u1 - D, v0, v0 + D, 0.002, sau), vl, { van: docVe[ve] }); if (!nocHo) hopT(h(u0 + D, u1 - D, v1 - D, v1, 0.002, sau), vl, { van: docVe[ve] });
    hopT(h(u0 + D, u1 - D, v0 + D, v1 - (nocHo ? 0 : D), 0.002, 0.012), vl, { van: 1 });
    for (const v of dot) hopT(h(u0 + D, u1 - D, v, v + D, 0.012, sau - 0.02), vl, { van: docVe[ve] });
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
  // ───── VỎ PHÒNG: sàn, hai tường, khung than, đế, len chân tường ─────
  const R = PHONG;
  function vo() {
    const t = 0.13;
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
  }

  // ───── HÌNH CONG ─────
  const chanGhe = (a, b, r0, r1) => { const P = new T.Vector3(...a), Q = new T.Vector3(...b), g = new T.CylinderGeometry(r1, r0, P.distanceTo(Q), 14, 5); g.translate(0, P.distanceTo(Q) / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), Q.clone().sub(P).normalize())); g.translate(...a); return g; };
  const cung = (R1, day, cao, goc) => { const s = new T.Shape(); s.absarc(0, 0, R1, Math.PI / 2 - goc, Math.PI / 2 + goc, false); s.absarc(0, 0, R1 - day, Math.PI / 2 + goc, Math.PI / 2 - goc, true); const g = new T.ExtrudeGeometry(s, { depth: cao, bevelThickness: 0.006, bevelSize: 0.006, bevelOffset: -0.006, bevelSegments: 2, curveSegments: 20, steps: 2 }); g.rotateX(-Math.PI / 2); return g; };
  const demGoc = (w, dd, h, bo) => { // nệm: hộp bo tròn, lưới mịn để bóng mềm
    const g = new T.BoxGeometry(w, h, dd, 20, 6, 20), p = g.attributes.position, n = g.attributes.normal, a = new T.Vector3(), b = new T.Vector3(), H2 = [w / 2, h / 2, dd / 2], rr = Math.min(bo, h * 0.46);
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const thu = 1 - 0.07 * (a.z / dd + 0.5); b.set(...['x', 'y', 'z'].map((k, q) => T.MathUtils.clamp(a[k], -H2[q] + rr, H2[q] - rr))); a.sub(b).normalize(); n.setXYZ(i, a.x, a.y, a.z); b.addScaledVector(a, rr); const u = 1 - (2 * b.x / w) ** 2, v = 1 - (2 * b.z / dd) ** 2; p.setXYZ(i, b.x * thu, b.y + h / 2 + (a.y > 0 ? 0.01 * u * v : 0), b.z); }
    return g; };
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

  // ───── ĐỒ VẢI ─────
  /** Nệm: hộp bo tròn mọi cạnh, lưới dày thêm ở chỗ bo. Gốc ở giữa đáy. phong: độ phồng mặt trên (m); o: cỡ ô lưới (m). */
  function nem(w, h, dd, r, { phong = 0, o = 0.06 } = {}) {
    r = Math.min(r, w * 0.49, h * 0.49, dd * 0.49);
    const truc = (s) => { const c = [], k = 3, n = Math.max(1, Math.round((s - 2 * r) / o)); for (let i = 0; i < k; i++) c.push(-s / 2 + r * (1 - Math.cos((i / k) * Math.PI / 2))); for (let i = 0; i <= n; i++) c.push(-s / 2 + r + (s - 2 * r) * i / n); for (let i = k - 1; i >= 0; i--) c.push(s / 2 - r * (1 - Math.cos((i / k) * Math.PI / 2))); return c; };
    const cx = truc(w), cy = truc(h), cz = truc(dd), g = new T.BoxGeometry(1, 1, 1, cx.length - 1, cy.length - 1, cz.length - 1), p = g.attributes.position, n = g.attributes.normal, S = [w / 2, h / 2, dd / 2], C = [cx, cy, cz];
    for (let i = 0; i < p.count; i++) {
      const P = [p.getX(i), p.getY(i), p.getZ(i)].map((v, k) => C[k][Math.round((v + 0.5) * (C[k].length - 1))]), L = P.map((v, k) => Math.min(S[k] - r, Math.max(-S[k] + r, v))), D2 = P.map((v, k) => v - L[k]), l = Math.hypot(...D2) || 1;
      const u = 1 - (P[0] / S[0]) ** 2, v = 1 - (P[2] / S[2]) ** 2, len = P[1] > 0 ? phong * Math.sqrt(Math.max(0, u * v)) : 0;
      p.setXYZ(i, L[0] + D2[0] / l * r, L[1] + D2[1] / l * r + h / 2 + len, L[2] + D2[2] / l * r); n.setXYZ(i, D2[0] / l, D2[1] / l, D2[2] / l);
    }
    return g;
  }
  /** Gối: hai mặt phồng, góc nhọn, mép thắt vào giữa. Đứng trong mặt phẳng XY, gốc ở giữa. */
  function goi(w, h, day, { n = 22, nhau = 0.006 } = {}) {
    const gs = [], f0 = ngau() * 9;
    for (const mat of [1, -1]) {
      const g = new T.PlaneGeometry(2, 2, n, n), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const e = (t) => Math.sin(t * Math.PI / 2), u = e(p.getX(i)), v = e(p.getY(i)), t = Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), 0.55);
        const nh = nhau * (Math.sin(u * 7 + v * 3 + f0) + Math.sin(v * 9 - u * 4 + f0 * 2)) * t * (Math.abs(u) + Math.abs(v)) * 0.6;
        p.setXYZ(i, u * w / 2 * (1 - 0.07 * (1 - v * v)), v * h / 2 * (1 - 0.07 * (1 - u * u)), mat * (day / 2 * t + nh)); }
      if (mat < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } }
      g.computeVertexNormals(); gs.push(g);
    }
    return gop(gs);
  }
  /** Mặt vải bất kỳ: ham(u, v) → [x, y, z], u và v từ 0 tới 1. dao = true thì lật mặt. */
  function mat(ham, nu, nv, dao = false) {
    const g = new T.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...ham(p.getX(i) + 0.5, 0.5 - p.getY(i)));
    if (dao) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } }
    g.computeVertexNormals(); return g;
  }
  /** Rèm treo dọc vế S: từ x0 tới x1, cao y0 → y1, cách tường w. */
  function rem(x0, x1, y0, y1, w, vl, { song = 0.11, bien = 0.032 } = {}) {
    const n = Math.round((x1 - x0) / song), f = ngau() * 6;
    dinh(mat((u, v) => { const a = u * n * Math.PI * 2, k = 0.72 + 0.28 * v; return [x0 + (x1 - x0) * u + 0.012 * Math.sin(a * 2) * k, y1 - (y1 - y0) * v, w + bien * k * (Math.sin(a) + 0.22 * Math.sin(a * 0.5 + f + v * 0.8))]; }, n * 10, 16, false), vl);
  }
  /** Đồ xếp gọn: chồng n tấm vải gấp. */
  function chong(x, y, z, w, dd, vls, { ry = 0, h = 0.034, trong = 0 } = {}) { vls.forEach((vl, i) => dinh(nem(w - ngau() * 0.02, h, dd - ngau() * 0.02, h * 0.42, { o: 0.09 }), vl, { x: x + (ngau() - 0.5) * 0.01, y: y + i * h, z: z + (ngau() - 0.5) * 0.01, ry, trong })); return y + vls.length * h; }
  /** Áo treo móc: mặt cắt bầu dục đổi dần từ vai xuống lai. Gốc ở móc, buông xuống. */
  function ao(x, y, z, ry, dai, vl, { rong = 0.21, trong = 0 } = {}) {
    const f = ngau() * 6, N = 26;
    const ham = (u, v) => { const a = -u * Math.PI * 2, t = v * dai, vai = Math.min(1, t / 0.075), r = t < 0.075 ? 0.035 + (rong - 0.035) * Math.sqrt(vai) : rong * (1 - 0.1 * Math.sin(Math.min(1, (t - 0.075) / (dai - 0.075)) * Math.PI)), dy = 0.016 + 0.02 * Math.min(1, t / 0.3), g = 0.011 * v * Math.sin(a * 5 + f) + 0.006 * v * Math.sin(a * 9 + f * 2); return [Math.cos(a) * (r + g), -0.075 - t, Math.sin(a) * (dy + g)]; };
    dinh(mat(ham, N, 16), vl, { x, y, z, ry, trong });
    dinh(new T.TorusGeometry(0.019, 0.0022, 6, 14, Math.PI * 1.4), 'thepSang', { x, y: y - 0.004, z, ry, trong }); dinh(new T.CylinderGeometry(0.0022, 0.0022, 0.06, 6), 'thepSang', { x, y: y - 0.05, z, ry, trong });
  }
  /** Cánh kính khung nhôm đen. */
  function canhKinh(ve, u0, u1, v0, v1, w, ben) {
    const nhom = dong.length, u = ben ? u1 : u0, dau = (ben ? 1 : -1) * (ve === 'S' ? 1 : -1), h = V[ve], k = 0.028, a = u0 + KHE, b = u1 - KHE, c = v0 + KHE, e = v1 - KHE, q = { nhom, bo: 0.0016 };
    dong.push({ kieu: 'canh', truc: ve === 'S' ? [u, 0, w] : [w, 0, u], dau, khoang: -2 });
    hop(h(a, a + k, c, e, w, w + D), 'tayNam', q); hop(h(b - k, b, c, e, w, w + D), 'tayNam', q); hop(h(a + k, b - k, c, c + k, w, w + D), 'tayNam', q); hop(h(a + k, b - k, e - k, e, w, w + D), 'tayNam', q);
    hop(h(a + k, b - k, c + k, e - k, w + 0.007, w + 0.011), 'kinhTrong', { nhom, net: 6 });
  }
  /** Tay nắm thanh đứng gắn lên cánh vừa dựng xong. */
  function tayDung(ve, u, v0, v1, w) { const nhom = dong.length - 1, h = V[ve]; hop(h(u - 0.007, u + 0.007, v0, v1, w + D + 0.018, w + D + 0.032), 'tayNam', { nhom, bo: 0.003, net: 50 }); for (const v of [v0 + 0.04, v1 - 0.05]) hop(h(u - 0.005, u + 0.005, v, v + 0.01, w + D, w + D + 0.018), 'tayNam', { nhom, net: 30 }); }

  /** Cây ô liu trong chậu. */
  function cay(x, z) { tien([[0.001, 0], [0.1, 0], [0.13, 0.03], [0.168, 0.14], [0.172, 0.24], [0.15, 0.33], [0.142, 0.345], [0.13, 0.345], [0.136, 0.325], [0.13, 0.3], [0.001, 0.3]], 'suTrang', { x, z }, 56); tien([[0.13, 0], [0.001, 0]], 'than', { x, y: 0.303, z }, 24);
    const than = [], gs = [], moc = (P, h, l, r, bac) => { const Q = P.clone().addScaledVector(h, l); const c = new T.QuadraticBezierCurve3(P, P.clone().addScaledVector(h, l * 0.5).add(new T.Vector3((ngau() - 0.5) * l * 0.18, 0, (ngau() - 0.5) * l * 0.18)), Q), g = new T.TubeGeometry(c, 6, r, 7), p = g.attributes.position; for (let i = 0; i <= 6; i++) { const C = c.getPoint(i / 6), k = 1 - 0.4 * (i / 6); for (let j = 0; j <= 7; j++) { const q = i * 8 + j; p.setXYZ(q, C.x + (p.getX(q) - C.x) * k, C.y + (p.getY(q) - C.y) * k, C.z + (p.getZ(q) - C.z) * k); } } than.push(g);
      if (bac >= 2) for (let i = 0; i < 15; i++) { const C = c.getPoint(0.15 + 0.85 * ngau()), a = ngau() * 6.283, f = la1(0.05 + ngau() * 0.028, 0.0095); f.rotateX(-0.75 + ngau() * 1.2); f.rotateY(a); f.translate(C.x, C.y, C.z); gs.push(f); }
      if (bac < 4) { const n = bac === 0 ? 4 : 3; for (let i = 0; i < n; i++) { const a = i * (6.283 / n) + ngau() * 1.2, toa = bac === 0 ? 0.62 : 0.75, H = new T.Vector3(Math.cos(a) * toa, 0.85, Math.sin(a) * toa).lerp(h, 0.42).normalize(); moc(bac === 0 ? c.getPoint(0.72 + 0.28 * (i / (n - 1))) : c.getPoint(0.5 + 0.5 * (i / (n - 1))), H, l * (bac === 0 ? 0.42 : 0.74) * (0.8 + ngau() * 0.35), r * 0.55, bac + 1); } } };
    moc(new T.Vector3(0, 0, 0), new T.Vector3(0.05, 1, 0.04).normalize(), 0.72, 0.0135, 0); dinh(gop(than), 'than', { x, y: 0.29, z }); dinh(gop(gs), 'la', { x, y: 0.29, z }); }
  // nền quanh sa bàn, chỉ để hứng bóng
  function xong() {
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
    const dRa = [...d.values()].map((K) => { const g = mergeGeometries(K.gs); const r = { kieu: 'd', vl: K.vl, nhom: K.nhom, khoang: -1, trong: K.trong, g, tu: bat0 }; bat0 += g.attributes.position.count; return r; });
    return { luoi: [...oRa, ...dRa], manh, dong, caoDung, soDinh: bat0 };
  }
  return { hop, dinh, thung, canh, hoc, vo, xong, dong, V, D, KHE, ngau, chanGhe, cung, demGoc, tien, binhBau, cocCo, lo, canhHoa, la1, gop, cay, nem, goi, mat, rem, chong, ao, canhKinh, tayDung };
}

export const GOC_MO = 1.65;
/** Ma trận của một bộ phận động khi mở k (0 → 1). */
export function maTran(b, k, m = new T.Matrix4()) {
  if (b.kieu === 'hoc') return m.makeTranslation(b.huong[0] * b.xa * k, 0, b.huong[2] * b.xa * k);
  const [x, , z] = b.truc; return m.makeTranslation(x, 0, z).multiply(new T.Matrix4().makeRotationY(b.dau * (b.goc ?? GOC_MO) * k)).multiply(new T.Matrix4().makeTranslation(-x, 0, -z));
}
