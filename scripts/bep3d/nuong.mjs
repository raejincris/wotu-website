/**
 * Nướng ánh sáng cho phòng mẫu: dò tia bằng CPU (nhiều luồng), không đụng card đồ hoạ.
 * Chạy: node scripts/bep3d/nuong.mjs <canh | ngu | khach> <file ra .raw> [số tia mỗi điểm = 64] [số luồng]
 * Hai lớp ghi riêng: ban ngày (trời + nắng) và đèn (dây LED + bóng đèn), nên trang web bật tắt đèn được.
 * Hai cảnh: cánh ĐÓNG cho mặt ngoài, cánh MỞ cho lòng tủ và mặt trong cánh (mảnh có trong = 1).
 * Cây BVH và cách lấy mẫu theo lối của three-mesh-bvh / three-gpu-pathtracer (MIT), viết gọn lại cho Node.
 */
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { writeFileSync } from 'node:fs';
import os from 'node:os';
import * as T from 'three';
import { maTran, LM, MAU } from '../../src/lib/bep3d/khoi.js';

const PHONG = isMainThread ? process.argv[2] : workerData.phong;
if (!['canh', 'ngu', 'khach'].includes(PHONG)) throw new Error('Phòng phải là canh, ngu hoặc khach.');
const { dung, BONG: BONGS, ledK } = await import(`../../src/lib/bep3d/${PHONG}.js`);

const lin = (h) => { const c = new T.Color(h); return [c.r, c.g, c.b].map((v) => Math.min(v, 0.86)); };
const C = dung(), H = Math.ceil(C.caoDung), SO = LM * H + C.soDinh; // ô ảnh rồi tới đỉnh

if (isMainThread) {
  const [ra, tia = '64', luong = String(Math.max(2, os.cpus().length - 3))] = process.argv.slice(3);
  const out = new SharedArrayBuffer(SO * 6 * 4), dem = new SharedArrayBuffer(8), t = Date.now();
  os.setPriority(10); // nhường máy cho việc khác
  // danh sách điểm phải tính
  const ds = []; for (const m of C.manh) for (let j = 0; j < m.nv; j++) ds.push([m.id, j]);
  const viec = ds.length + Math.ceil(C.soDinh / 256);
  let xong = 0;
  for (let i = 0; i < +luong; i++) new Worker(new URL(import.meta.url), { workerData: { phong: PHONG, out, dem, tia: +tia, viec, soHang: ds.length } })
    .on('error', (e) => { console.error(e); process.exit(1); }).on('exit', () => {
      if (++xong < +luong) return;
      const F = new Float32Array(out); va(F); writeFileSync(ra, Buffer.from(out));
      console.log(`xong ${SO} điểm, ${tia} tia, ${((Date.now() - t) / 1000).toFixed(0)} giây → ${ra}`);
    });
  // vá điểm nằm lọt trong vật khác (giá trị -1) bằng điểm hàng xóm
  function va(F) {
    for (const m of C.manh) {
      const id = (x, y) => ((m.Y + y) * LM + m.X + x) * 6;
      for (let v = 0; v < 400; v++) { const them = []; let con = 0;
        for (let y = 0; y < m.nv; y++) for (let x = 0; x < m.nu; x++) if (F[id(x, y)] < 0) { con++; const s = [0, 0, 0, 0, 0, 0]; let n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= m.nu || Y >= m.nv) continue; const q = id(X, Y); if (F[q] < 0) continue; n++; for (let k = 0; k < 6; k++) s[k] += F[q + k]; } if (n) them.push([id(x, y), s.map((q) => q / n)]); }
        if (!con) break; if (!them.length) { for (let y = 0; y < m.nv; y++) for (let x = 0; x < m.nu; x++) F.fill(0, id(x, y), id(x, y) + 6); break; }
        for (const [q, s] of them) F.set(s, q); }
      for (let y = -1; y <= m.nv; y++) for (let x = -1; x <= m.nu; x++) if (x < 0 || y < 0 || x === m.nu || y === m.nv) { const q = id(Math.min(Math.max(x, 0), m.nu - 1), Math.min(Math.max(y, 0), m.nv - 1)); F.copyWithin(id(x, y), q, q + 6); }
    }
    let hong = 0; for (const l of C.luoi) if (l.kieu === 'd') { const ix = l.g.index.array, g0 = LM * H + l.tu;
      for (let v = 0; v < 12; v++) { let doi = 0; for (let i = 0; i < ix.length; i += 3) { const t3 = [ix[i], ix[i + 1], ix[i + 2]].map((q) => (g0 + q) * 6), ok = t3.filter((q) => F[q] >= 0); if (!ok.length || ok.length === 3) continue; for (const q of t3) if (F[q] < 0) { doi++; for (let k = 5; k >= 0; k--) F[q + k] = ok.reduce((s, z) => s + F[z + k], 0) / ok.length; } } if (!doi) break; }
      const p = l.g.attributes.position, n = p.count, con = []; for (let i = 0; i < n; i++) { const q = (g0 + i) * 6; if (F[q] < 0) { hong++; con.push(i); } }
      const co = []; if (con.length) for (let i = 0; i < n; i++) if (F[(g0 + i) * 6] >= 0) co.push(i);
      const gan = con.map((i) => { let d = 1e9, k = -1; for (const j of co) { const e = (p.getX(i) - p.getX(j)) ** 2 + (p.getY(i) - p.getY(j)) ** 2 + (p.getZ(i) - p.getZ(j)) ** 2; if (e < d) { d = e; k = j; } } return k; });
      con.forEach((i, z) => { const q = (g0 + i) * 6; if (gan[z] < 0) F.fill(0, q, q + 6); else F.copyWithin(q, (g0 + gan[z]) * 6, (g0 + gan[z]) * 6 + 6); }); }
    console.log('đỉnh nằm khuất hẳn:', hong);
  }
} else {
  const { out, dem, tia, viec, soHang } = workerData, F = new Float32Array(out), D = new Int32Array(dem);
  const AL = Object.fromEntries(Object.entries(MAU).map(([k, v]) => [k, lin(v)])); const BO = new Set(['led', 'bong', 'kinhTrong']), CO_HAI = { la: 1, chupVai: 2 }; // 1: hai mặt, 2: hai mặt và cho nửa ánh đèn xuyên qua
  const den = []; // nguồn đèn dạng thanh: lấy từ hộp 'led'
  const canhBVH = (mo) => {
    const P = [], A = [], hai = [], m4 = new T.Matrix4(), v = new T.Vector3();
    for (const l of C.luoi) {
      if (BO.has(l.vl)) continue;
      const p = l.g.attributes.position, ix = l.g.index ? l.g.index.array : null, n = ix ? ix.length : p.count, al = AL[l.vl]; if (!al) throw new Error('thiếu màu ' + l.vl);
      if (l.nhom >= 0) maTran(C.dong[l.nhom], mo, m4); else m4.identity();
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, ix ? ix[i] : i).applyMatrix4(m4); P.push(v.x, v.y, v.z); if (i % 3 === 0) { A.push(...al); hai.push(CO_HAI[l.vl] ?? 0); } }
    }
    return bvh(new Float64Array(P), new Float32Array(A), new Uint8Array(hai));
  };
  function bvh(P, A, hai) {
    const n = P.length / 9, lo = new Float64Array(n * 3), hi = new Float64Array(n * 3), id = new Uint32Array(n);
    for (let i = 0; i < n; i++) { id[i] = i; for (let k = 0; k < 3; k++) { const a = P[9 * i + k], b = P[9 * i + 3 + k], c = P[9 * i + 6 + k]; lo[3 * i + k] = Math.min(a, b, c); hi[3 * i + k] = Math.max(a, b, c); } }
    const B = new Float64Array(n * 12), N = new Int32Array(n * 4); let so = 1; // N: [con trái | -1-bắt đầu, số tam giác, trục]
    const nua = (a) => { const [x, y, z, X, Y, Z] = a, p = X - x, q = Y - y, r = Z - z; return p < 0 ? 0 : p * q + q * r + r * p; };
    const chia = (o, s, e) => {
      const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (let i = s; i < e; i++) for (let k = 0; k < 3; k++) { const q = 3 * id[i] + k, m = (lo[q] + hi[q]) / 2; b[k] = Math.min(b[k], lo[q]); b[k + 3] = Math.max(b[k + 3], hi[q]); c[k] = Math.min(c[k], m); c[k + 3] = Math.max(c[k + 3], m); }
      B.set(b, o * 6); let tot = Infinity, tk = -1, tv = 0; const BIN = 16;
      if (e - s > 3) for (let k = 0; k < 3; k++) { const w = c[k + 3] - c[k]; if (w < 1e-7) continue; const bb = Array.from({ length: BIN }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0]);
        for (let i = s; i < e; i++) { const q = 3 * id[i], j = Math.min(BIN - 1, Math.floor(((lo[q + k] + hi[q + k]) / 2 - c[k]) / w * BIN)), t = bb[j]; for (let z = 0; z < 3; z++) { t[z] = Math.min(t[z], lo[q + z]); t[z + 3] = Math.max(t[z + 3], hi[q + z]); } t[6]++; }
        const R = [], g = (a, t) => { for (let z = 0; z < 3; z++) { a[z] = Math.min(a[z], t[z]); a[z + 3] = Math.max(a[z + 3], t[z + 3]); } a[6] += t[6]; }; let a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0]; for (let j = BIN - 1; j > 0; j--) { g(a, bb[j]); R[j] = nua(a) * a[6]; }
        a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0]; for (let j = 0; j < BIN - 1; j++) { g(a, bb[j]); const f = nua(a) * a[6] + R[j + 1]; if (f < tot && a[6] && a[6] < e - s) { tot = f; tk = k; tv = j; } } }
      if (tk < 0 || (tot >= nua(b) * (e - s) && e - s < 9)) { N[4 * o] = -1 - s; N[4 * o + 1] = e - s; return; }
      const w = c[tk + 3] - c[tk]; let i = s, j = e - 1; while (i <= j) { const q = 3 * id[i] + tk; if (Math.min(BIN - 1, Math.floor(((lo[q] + hi[q]) / 2 - c[tk]) / w * BIN)) <= tv) i++; else { const t = id[i]; id[i] = id[j]; id[j--] = t; } }
      const L = so; so += 2; N[4 * o] = L; N[4 * o + 2] = tk; chia(L, s, i); chia(L + 1, i, e);
    };
    chia(0, 0, n);
    const Tr = new Float64Array(n * 12); // v0, e1, e2, pháp tuyến
    for (let i = 0; i < n; i++) { const q = 9 * id[i], [a, b, c] = [0, 3, 6].map((z) => [P[q + z], P[q + z + 1], P[q + z + 2]]), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); let nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...nn) || 1; Tr.set([...a, ...u, ...w, ...nn.map((v) => v / l)], 12 * i); }
    return { B, N, Tr, id, A, hai };
  }
  const nx = new Int32Array(96); let trT = 0, trI = -1; // kết quả tia
  function ban(S, ox, oy, oz, dx, dy, dz, xa, batKy) {
    const { B, N, Tr, id, hai } = S, ix = 1 / (dx || 1e-12), iy = 1 / (dy || 1e-12), iz = 1 / (dz || 1e-12); let sp = 0, o = 0; trT = xa; trI = -1;
    for (;;) {
      const L = N[4 * o];
      if (L < 0) { for (let i = -1 - L, e = i + N[4 * o + 1]; i < e; i++) { const q = 12 * i, ax = Tr[q + 3], ay = Tr[q + 4], az = Tr[q + 5], bx = Tr[q + 6], by = Tr[q + 7], bz = Tr[q + 8], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det > -1e-14 && det < 1e-14) continue; const f = 1 / det, sx = ox - Tr[q], sy = oy - Tr[q + 1], sz = oz - Tr[q + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue; const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue; const t = (bx * qx + by * qy + bz * qz) * f; if (t > 1e-6 && t < trT) { if (batKy === 2 && hai[id[i]] === 2 && rnd() < 0.5) continue; trT = t; trI = i; if (batKy) return true; } } }
      else { let g = -1, h = -1, tg = 0; for (let c = L; c < L + 2; c++) { const b = 6 * c; let a0 = (B[b] - ox) * ix, a1 = (B[b + 3] - ox) * ix, lo = a0 < a1 ? a0 : a1, hi = a0 < a1 ? a1 : a0; a0 = (B[b + 1] - oy) * iy; a1 = (B[b + 4] - oy) * iy; if (a0 > a1) { const z = a0; a0 = a1; a1 = z; } if (a0 > lo) lo = a0; if (a1 < hi) hi = a1; a0 = (B[b + 2] - oz) * iz; a1 = (B[b + 5] - oz) * iz; if (a0 > a1) { const z = a0; a0 = a1; a1 = z; } if (a0 > lo) lo = a0; if (a1 < hi) hi = a1; if (hi < lo - 1e-9 || hi < 0 || lo > trT) continue; if (g < 0) { g = c; tg = lo; } else if (lo < tg) { h = g; g = c; } else h = c; }
        if (g >= 0) { if (h >= 0) nx[sp++] = h; o = g; continue; } }
      if (!sp) return trI >= 0; o = nx[--sp];
    }
  }
  // ── nguồn sáng ──
  for (const l of C.luoi) if (l.vl === 'led') { const p = l.g.attributes.position; for (let i = 0; i < p.count; i += 36) { const b = new T.Box3(); for (let j = i; j < i + 36; j++) b.expandByPoint(new T.Vector3().fromBufferAttribute(p, j)); const s = b.getSize(new T.Vector3()), tr = s.x > s.z ? 0 : 2; den.push({ tr, a: tr ? b.min.z : b.min.x, b: tr ? b.max.z : b.max.x, y: b.min.y - 0.001, k: tr ? (b.min.x + b.max.x) / 2 : (b.min.z + b.max.z) / 2, w: ledK(b.min.y) }); } }
  const LED = [1, 0.79, 0.56].map((v) => v * 0.32), BONG = [1, 0.76, 0.51].map((v) => v * 1.5), SD = den.length, NG = SD + BONGS.length;
  const N0 = new T.Vector3(0.34, 1.15, 0.92).normalize(), NX = new T.Vector3(1, 0, 0).cross(N0).normalize(), NY = N0.clone().cross(NX), NANG = [1, 0.925, 0.82].map((v) => v * 1.25), RN = 0.085;
  const troi = (dx, dy, dz) => { if (dy < 0) return 0.35; return 0.6 + 0.28 * dy + 0.1 * Math.max(0, dz * 0.8 + dx * 0.6); }; const TR = [0.985, 0.985, 1];
  let hatR = 1; const rnd = () => { hatR = (hatR + 0x6D2B79F5) | 0; let t = Math.imul(hatR ^ (hatR >>> 15), 1 | hatR); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const g = new Float64Array(6), trong = new Float64Array(NG);
  /** Sáng trực tiếp (nắng + đèn) tại điểm, cộng vào g theo hệ số thr. */
  function truc(S, x, y, z, a, b, c, t0, t1, t2) {
    const r = RN * Math.sqrt(rnd()), f = 6.283185 * rnd(), q = r * Math.cos(f), w = r * Math.sin(f); let dx = N0.x + NX.x * q + NY.x * w, dy = N0.y + NX.y * q + NY.y * w, dz = N0.z + NX.z * q + NY.z * w; let l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; let cs = a * dx + b * dy + c * dz;
    if (cs > 0 && !ban(S, x, y, z, dx, dy, dz, 50, true)) { g[0] += t0 * NANG[0] * cs; g[1] += t1 * NANG[1] * cs; g[2] += t2 * NANG[2] * cs; }
    let tg = 0; for (let i = 0; i < den.length; i++) { const e = den[i], u = e.tr ? z : x, v = (e.tr ? x : z) - e.k, h = e.y - y; let p = 0; if (h > 0) { const d = u < e.a ? e.a - u : u > e.b ? u - e.b : 0; p = e.w * h / ((d * d + v * v + h * h) * Math.sqrt(v * v + h * h) + 0.002); } tg += p; trong[i] = p; }
    for (let j = SD; j < NG; j++) { const e = BONGS[j - SD]; tg += trong[j] = 0.35 * e.k / ((x - e.x) ** 2 + (y - e.y) ** 2 + (z - e.z) ** 2 + 0.05); } let k = rnd() * tg, i = 0; while (i < NG - 1 && (k -= trong[i]) >= 0) i++;
    let mx, my, mz, he, mau;
    if (i < SD) { const e = den[i], u = e.tr ? z : x, v = (e.tr ? x : z) - e.k, h = e.y - y, dd = Math.sqrt(v * v + h * h), A = Math.atan((e.a - u) / dd), Bb = Math.atan((e.b - u) / dd), s = u + dd * Math.tan(A + (Bb - A) * rnd()); mx = e.tr ? e.k : s; mz = e.tr ? s : e.k; my = e.y; const r2 = dd * dd + (s - u) ** 2; he = e.w * (h / Math.sqrt(r2)) / r2 / (dd / ((Bb - A) * r2)) * tg / trong[i]; if (!(trong[i] > 0)) return; mau = LED; }
    else { const { x: BX, y: BY, z: BZ, r: BR, k: bk } = BONGS[i - SD], cz = 2 * rnd() - 1, sz = Math.sqrt(1 - cz * cz), ph = 6.283185 * rnd(); mx = BX + BR * sz * Math.cos(ph); my = BY + BR * cz; mz = BZ + BR * sz * Math.sin(ph); const r2 = (mx - x) ** 2 + (my - y) ** 2 + (mz - z) ** 2; he = 0.42 * bk / (r2 + 0.004) * tg / trong[i]; mau = BONG; }
    dx = mx - x; dy = my - y; dz = mz - z; l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; cs = a * dx + b * dy + c * dz; if (cs <= 0) return;
    if (!ban(S, x, y, z, dx, dy, dz, l - 0.002, 2)) { he *= cs; if (t0 !== 1 || t1 !== 1) he = Math.min(he, (i < SD ? 2.5 : 1.3) / Math.max(t0, t1, t2)); g[3] += t0 * mau[0] * he; g[4] += t1 * mau[1] * he; g[5] += t2 * mau[2] * he; }
  }
  /** Một đường đi từ điểm (x,y,z) pháp tuyến (a,b,c). Trả false nếu điểm nằm lọt trong vật. */
  function duong(S, x, y, z, a, b, c, u1, u2) {
    let t0 = 1, t1 = 1, t2 = 1; const s0 = g[0], s1 = g[1], s2 = g[2], s3 = g[3], s4 = g[4], s5 = g[5];
    truc(S, x, y, z, a, b, c, 1, 1, 1);
    for (let n = 0; n < 6; n++) {
      if (n) { u1 = rnd(); u2 = rnd(); } const r = Math.sqrt(u1), f = 6.283185 * u2, p = r * Math.cos(f), q = r * Math.sin(f), h = Math.sqrt(1 - u1), sg = c >= 0 ? 1 : -1, aa = -1 / (sg + c), bb = a * b * aa;
      const dx = p * (1 + sg * a * a * aa) + q * bb + h * a, dy = p * sg * bb + q * (sg + b * b * aa) + h * b, dz = -p * sg * a - q * b + h * c;
      if (!ban(S, x, y, z, dx, dy, dz, 60, false)) { const k = troi(dx, dy, dz); g[0] += t0 * TR[0] * k; g[1] += t1 * TR[1] * k; g[2] += t2 * TR[2] * k; return true; }
      const i = trI, t = trT, Q = 12 * i; a = S.Tr[Q + 9]; b = S.Tr[Q + 10]; c = S.Tr[Q + 11]; const goc = S.id[i];
      if (a * dx + b * dy + c * dz > 0) { if (!S.hai[goc]) { if (n === 0) { g[0] = s0; g[1] = s1; g[2] = s2; g[3] = s3; g[4] = s4; g[5] = s5; return false; } return true; } a = -a; b = -b; c = -c; }
      x += dx * t + a * 2e-4; y += dy * t + b * 2e-4; z += dz * t + c * 2e-4; t0 *= S.A[3 * goc]; t1 *= S.A[3 * goc + 1]; t2 *= S.A[3 * goc + 2];
      if (n > 1) { const p = Math.min(0.95, Math.max(t0, t1, t2)); if (rnd() > p) return true; t0 /= p; t1 /= p; t2 /= p; }
      truc(S, x, y, z, a, b, c, t0, t1, t2);
    }
    return true;
  }
  const S0 = canhBVH(0), S1 = canhBVH(1), P = new T.Vector3(), N = new T.Vector3(), m4 = new T.Matrix4();
  const ghi = (q, ok, n) => { if (ok < n * 0.3) { F[q] = -1; return; } for (let k = 0; k < 6; k++) F[q + k] = g[k] / ok; };
  const hang = []; for (const m of C.manh) for (let j = 0; j < m.nv; j++) hang.push([m, j]);
  for (;;) {
    const v = Atomics.add(D, 0, 1); if (v >= viec) break;
    if (v < soHang) {
      const [m, j] = hang[v], S = m.trong ? S1 : S0, c = [0, 0, 0]; const dong = m.trong && m.nhom >= 0; if (dong) maTran(C.dong[m.nhom], 1, m4);
      const nen = m.nu > 0 && C.manh[m.id].s[0] > 7, n = nen ? Math.max(16, tia >> 1) : tia;
      for (let i = 0; i < m.nu; i++) {
        const q = ((m.Y + j) * LM + m.X + i) * 6; hatR = q * 7919 + 13; g.fill(0); let ok = 0; const r0 = rnd(), r1 = rnd(), r2 = rnd(), r3 = rnd();
        for (let k = 0; k < n; k++) {
          c[m.tr] = m.w + m.dau * 3e-4; c[m.U] = m.lo[m.U] + m.s[m.U] * (i + (r2 + k * 0.7548776662) % 1) / m.nu; c[m.V] = m.lo[m.V] + m.s[m.V] * (j + (r3 + k * 0.5698402910) % 1) / m.nv; P.set(c[0], c[1], c[2]); N.set(0, 0, 0).setComponent(m.tr, m.dau);
          if (dong) { P.applyMatrix4(m4); N.transformDirection(m4); }
          if (duong(S, P.x, P.y, P.z, N.x, N.y, N.z, (r0 + (k + 0.5) / n) % 1, (r1 + k * 0.6180339887) % 1)) ok++;
        }
        ghi(q, ok, n);
      }
    } else {
      const tu = (v - soHang) * 256; for (const l of C.luoi) { if (l.kieu !== 'd') continue; const p = l.g.attributes.position, nn = l.g.attributes.normal, e = Math.min(p.count, tu + 256 - l.tu), hai = l.vl === 'la', S = l.trong ? S1 : S0;
        for (let i = Math.max(0, tu - l.tu); i < e; i++) { const q = (LM * H + l.tu + i) * 6; hatR = q * 7919 + 13; g.fill(0); let ok = 0; const r0 = rnd(), r1 = rnd(), n = tia;
          for (let k = 0; k < n; k++) { const s = hai && k % 2 ? -1 : 1, a = nn.getX(i) * s, b = nn.getY(i) * s, c = nn.getZ(i) * s; if (duong(S, p.getX(i) + a * 6e-4, p.getY(i) + b * 6e-4, p.getZ(i) + c * 6e-4, a, b, c, (r0 + (k + 0.5) / n) % 1, (r1 + k * 0.6180339887) % 1)) ok++; }
          ghi(q, ok, n); } }
    }
  }
  parentPort.postMessage(1);
}
