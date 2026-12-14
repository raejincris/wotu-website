// Bộ vẽ isometric dùng chung cho hình minh hoạ trang chủ (gen-anh-bam.mjs, gen-buoc.mjs).
// Toạ độ phòng: x chạy dọc tường phải, y dọc tường trái, z lên trên; 1 đơn vị ~ 30 cm.
const C = Math.cos(Math.PI / 6), S = 0.5;

function hex(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
export function shade(h, f) { // f>0 sáng hơn, f<0 tối hơn
  const [r, g, b] = hex(h).map((v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)));
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}

export function room(W, D, H) {
  const items = []; // {z: thứ tự, svg}
  const raw = []; // hình theo toạ độ phòng, chiếu sau khi biết tỉ lệ
  const spots = [];
  const api = {
    poly(pts, fill, extra = '') { raw.push({ t: 'poly', pts, fill, extra }); },
    line(a, b, stroke, w = 1.4, extra = '') { raw.push({ t: 'line', pts: [a, b], stroke, w, extra }); },
    ell(cx, cy, z, r, fill, extra = '') { raw.push({ t: 'ell', c: [cx, cy, z], r, fill, extra }); },
    raw(svg) { raw.push({ t: 'raw', svg }); },
    shadow(x0, x1, y0, y1, o = 0.13) {
      const g = 0.18;
      raw.push({ t: 'poly', pts: [[x0 - g, y0 - g, 0.01], [x1 + g + 0.35, y0 - g, 0.01], [x1 + g + 0.35, y1 + g + 0.35, 0.01], [x0 - g, y1 + g + 0.35, 0.01]], fill: `rgba(70,45,25,${o})`, extra: 'filter="url(#blur)"' });
    },
    box(x0, x1, y0, y1, z0, z1, col, o = {}) {
      const top = o.top ?? shade(col, 0.1), fy = o.fy ?? col, fx = o.fx ?? shade(col, -0.12);
      if (!o.noY) api.poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], fy);
      if (!o.noX) api.poly([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], fx);
      if (!o.noTop) api.poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], top);
    },
    cyl(cx, cy, z0, z1, r, col) {
      const top = shade(col, 0.12);
      raw.push({ t: 'cyl', c: [cx, cy], z0, z1, r, col, top });
    },
    spot(name, p) { spots.push({ name, p }); },
  };
  // sàn + tường
  return { api, W, D, H, raw, spots };
}

export function render(R, { w: CW = 1500, h: CH = 1200, bg = null, margin: M = 70, fit = 'room' } = {}) {
  // khung bao: 'room' = sàn + đỉnh tường; 'all' = mọi hình đã vẽ (cảnh không có tường)
  const pts = fit === 'room'
    ? [[-0.35, -0.35, 0], [R.W, -0.35, -0.4], [R.W, R.D, -0.4], [-0.35, R.D, -0.4], [-0.35, -0.35, R.H], [-0.35, R.D, R.H], [R.W, -0.35, R.H]]
    : R.raw.flatMap((s) => s.t === 'cyl' ? [[s.c[0] - s.r, s.c[1] - s.r, s.z0], [s.c[0] + s.r, s.c[1] + s.r, s.z0], [s.c[0] - s.r, s.c[1] + s.r, s.z1], [s.c[0] + s.r, s.c[1] - s.r, s.z1]]
      : s.t === 'ell' ? [[s.c[0] - s.r, s.c[1] - s.r, s.c[2]], [s.c[0] + s.r, s.c[1] + s.r, s.c[2]], [s.c[0] - s.r, s.c[1] + s.r, s.c[2]], [s.c[0] + s.r, s.c[1] - s.r, s.c[2]]]
      : s.pts && !String(s.extra).includes('blur') ? s.pts : []);
  const pr = (p, k = 1, ox = 0, oy = 0) => [ox + (p[0] - p[1]) * C * k, oy + (p[0] + p[1]) * S * k - p[2] * k];
  const xs = pts.map((p) => pr(p)[0]), ys = pts.map((p) => pr(p)[1]);
  const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
  const k = Math.min((CW - 2 * M) / bw, (CH - 2 * M) / bh);
  const ox = (CW - bw * k) / 2 - Math.min(...xs) * k, oy = (CH - bh * k) / 2 - Math.min(...ys) * k;
  const P = (p) => pr(p, k, ox, oy);
  const f = (n) => n.toFixed(1);
  let body = '';
  for (const s of R.raw) {
    if (s.t === 'poly') body += `<polygon points="${s.pts.map((p) => P(p).map(f).join(',')).join(' ')}" fill="${s.fill}" ${s.extra.includes('stroke=') ? '' : `stroke="${s.fill.startsWith('#') ? s.fill : 'none'}" stroke-width="0.8" stroke-linejoin="round"`} ${s.extra}/>`;
    else if (s.t === 'line') { const [a, b] = s.pts.map(P); body += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${s.stroke}" stroke-width="${s.w}" stroke-linecap="round" ${s.extra}/>`; }
    else if (s.t === 'ell') { const c = P(s.c); body += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(s.r * Math.SQRT2 * C * k)}" ry="${f(s.r * Math.SQRT2 * S * k)}" fill="${s.fill}" ${s.extra}/>`; }
    else if (s.t === 'cyl') {
      const rx = s.r * Math.SQRT2 * C * k, ry = s.r * Math.SQRT2 * S * k;
      const b = P([s.c[0], s.c[1], s.z0]), t = P([s.c[0], s.c[1], s.z1]);
      body += `<path d="M${f(b[0] - rx)},${f(t[1])} L${f(b[0] - rx)},${f(b[1])} A${f(rx)},${f(ry)} 0 0 0 ${f(b[0] + rx)},${f(b[1])} L${f(b[0] + rx)},${f(t[1])} Z" fill="${s.col}"/>`;
      body += `<ellipse cx="${f(t[0])}" cy="${f(t[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${s.top}"/>`;
    } else if (s.t === 'raw') body += s.svg;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}">
<defs><filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="7"/></filter></defs>
${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''}${body}</svg>`;
  const spots = R.spots.map((s) => { const p = P(s.p); return { name: s.name, x: +(p[0] / CW * 100).toFixed(1), y: +(p[1] / CH * 100).toFixed(1) }; });
  return { svg, spots, CW, CH };
}

// ---------- phần chung: sàn, tường ----------
export const WALL_L = '#EFE6D9', WALL_R = '#E7DCCC', CAP = '#D6C7B2';
export function shell(a, R, floor, planks = 'x') {
  const { W, D, H } = R;
  // sàn
  a.poly([[-0.35, R.D, -0.4], [W, R.D, -0.4], [W, R.D, 0], [-0.35, R.D, 0]], shade(floor, -0.22));
  a.poly([[W, -0.35, -0.4], [W, R.D, -0.4], [W, R.D, 0], [W, -0.35, 0]], shade(floor, -0.32));
  a.poly([[-0.35, -0.35, 0], [W, -0.35, 0], [W, R.D, 0], [-0.35, R.D, 0]], floor);
  const line = shade(floor, -0.07);
  if (planks === 'x') for (let y = 0.9; y < D; y += 0.9) a.line([0, y, 0], [W, y, 0], line, 1.1);
  if (planks === 'tile') {
    for (let y = 1.6; y < D; y += 1.6) a.line([0, y, 0], [W, y, 0], line, 1.1);
    for (let x = 1.6; x < W; x += 1.6) a.line([x, 0, 0], [x, D, 0], line, 1.1);
  }
  // tường trái (mặt phẳng x = 0) và tường phải (y = 0), dày 0.35
  a.poly([[0, 0, 0], [0, D, 0], [0, D, H], [0, 0, H]], WALL_L);
  a.poly([[-0.35, D, 0], [0, D, 0], [0, D, H], [-0.35, D, H]], shade(CAP, -0.05));
  a.poly([[-0.35, -0.35, H], [0, -0.35, H], [0, D, H], [-0.35, D, H]], CAP);
  a.poly([[0, 0, 0], [W, 0, 0], [W, 0, H], [0, 0, H]], WALL_R);
  a.poly([[W, -0.35, 0], [W, 0, 0], [W, 0, H], [W, -0.35, H]], shade(CAP, -0.15));
  a.poly([[-0.35, -0.35, H], [W, -0.35, H], [W, 0, H], [-0.35, 0, H]], CAP);
  // chân tường
  a.line([0, 0, 0.02], [0, D, 0.02], shade(WALL_L, -0.12), 1.2);
  a.line([0, 0, 0.02], [W, 0, 0.02], shade(WALL_R, -0.12), 1.2);
}

export const TERRA = '#BD6B4C', OAK = '#C9A27A', OAK_L = '#DCC2A0', INK = '#2B2521', GREEN = '#56735F';

export function plant(a, x, y, s = 1) {
  a.shadow(x - 0.45 * s, x + 0.45 * s, y - 0.45 * s, y + 0.45 * s, 0.1);
  a.cyl(x, y, 0, 0.9 * s, 0.42 * s, TERRA);
  const leaves = [[0, 0, 1.6, 0.7], [-0.35, 0.25, 1.35, 0.5], [0.3, -0.2, 1.45, 0.55], [0.1, 0.35, 2.05, 0.5], [-0.15, -0.3, 2.0, 0.45]];
  leaves.forEach(([dx, dy, z, r], i) => a.ell(x + dx * s, y + dy * s, z * s, r * s, i % 2 ? shade(GREEN, 0.12) : GREEN));
}

