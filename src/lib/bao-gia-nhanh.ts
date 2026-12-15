/**
 * Báo giá nhanh (/bao-gia-nhanh/): phần TÍNH và phần DỰNG HTML, không đụng DOM nên dùng chung
 * lúc build (dựng sẵn bảng mặc định) và trên máy khách (component home/BaoGiaNhanh.astro).
 * Dữ liệu: src/data/bao-gia-nhanh.yml, giá công bố lấy từ nhom.yml qua `theo` (lib/bao-gia-data.ts).
 * Mọi số từng dòng làm tròn 100.000đ RỒI MỚI cộng, để tổng luôn bằng tổng các dòng khách nhìn thấy.
 */
export type Tinh = 'm2' | 'md' | 'cai' | 'mau';
export interface Chon { k: string; ten: string; gia: number; muc?: string; co?: string; }
export interface Mon { k: string; ten: string; tinh: Tinh; ngang?: number; cao?: number; chung?: boolean; phu?: boolean; nhom?: string; chon: Chon[]; }
export interface Phong { k: string; ten: string; thuong?: [number, number]; dai?: { nhan: string; v: number; min: number; max: number }; mon: string[]; them: string[]; }
export interface DuLieu {
  vatLieu: { k: string; ten: string; note: string }[];
  nha: { k: string; ten: string; phong: string[]; macDinh?: boolean }[];
  phong: Phong[]; mon: Mon[];
  congTrinh: { id: string; ten: string; gia: string; so: number }[];
}
export interface Dong { m: string; c: string; a: number; b: number; n: number; }
export interface PhongChon { k: string; ds: Dong[]; mo?: boolean; }
export interface TrangThai { nha: string; phong: PhongChon[]; ns: number; }

export const GIOI_HAN = { phong: 12, dong: 16, a: [0.3, 15], b: [0.3, 5], n: [1, 20] } as const;
const kep = (v: number, [lo, hi]: readonly [number, number] | readonly number[], d: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const r2 = (n: number) => Math.round(n * 100) / 100;
export const so = (n: number) => String(r2(n)).replace('.', ',');
/** 12600000 → "12,6 triệu". */
export const trieu = (n: number) => `${so(Math.round(n / 1e5) / 10)} triệu`;
export const DON_VI: Record<Tinh, string> = { m2: 'm²', md: 'mét dài', cai: 'cái', mau: '' };

export const timMon = (D: DuLieu, k: string) => D.mon.find((m) => m.k === k);
export const timPhong = (D: DuLieu, k: string) => D.phong.find((p) => p.k === k);
export const timChon = (m: Mon, k: string) => m.chon.find((c) => c.k === k) ?? m.chon[0];

/** "giuong | 1m8 | 2.6 | 2.7 | 2" → một dòng, phần bỏ trống lấy mặc định của món. */
export function dongMoi(D: DuLieu, ma: string, dai?: number): Dong {
  const [k, c = '', a = '', b = '', n = ''] = ma.split('|').map((s) => s.trim());
  const m = timMon(D, k)!;
  return { m: k, c: timChon(m, c).k, a: m.chung && dai ? dai : Number(a) || m.ngang || 1, b: Number(b) || m.cao || 1, n: Number(n) || 1 };
}
export const phongMoi = (D: DuLieu, k: string): PhongChon => ({ k, ds: timPhong(D, k)!.mon.map((x) => dongMoi(D, x)) });

export function macDinh(D: DuLieu, nhaK?: string): TrangThai {
  const nha = D.nha.find((n) => n.k === nhaK) ?? D.nha.find((n) => n.macDinh) ?? D.nha[0];
  return { nha: nha.k, ns: 0, phong: nha.phong.map((k, i) => ({ ...phongMoi(D, k), mo: i === 0 })) };
}

export const khoiLuong = (m: Mon, d: Dong) => (m.tinh === 'm2' ? r2(d.a * d.b) : m.tinh === 'md' ? d.a : 1) * d.n;
export function tien(D: DuLieu, d: Dong, chonK = d.c): number {
  const m = timMon(D, d.m)!;
  return Math.round((khoiLuong(m, d) * timChon(m, chonK).gia) / 1e5) * 1e5;
}
export const tienPhong = (D: DuLieu, p: PhongChon) => p.ds.reduce((s, d) => s + tien(D, d), 0);
export const tong = (D: DuLieu, t: TrangThai) => t.phong.reduce((s, p) => s + tienPhong(D, p), 0);

/** Lựa chọn của món khi áp một mức vật liệu cho cả nhà. Món không có mức đó thì về melamine; món không chia mức thì giữ nguyên. */
export function chonTheoMuc(m: Mon, c: string, muc: string): string {
  if (!m.chon.some((x) => x.muc)) return c;
  const co = timChon(m, c).co;
  const tim = (u: string) => m.chon.find((x) => x.muc === u && x.co === co);
  return (tim(muc) ?? tim('mel') ?? timChon(m, c)).k;
}
export const tongTheoMuc = (D: DuLieu, t: TrangThai, muc: string) =>
  t.phong.reduce((s, p) => s + p.ds.reduce((x, d) => x + tien(D, d, chonTheoMuc(timMon(D, d.m)!, d.c, muc)), 0), 0);
export const dangMuc = (D: DuLieu, t: TrangThai) =>
  D.vatLieu.find((v) => t.phong.every((p) => p.ds.every((d) => chonTheoMuc(timMon(D, d.m)!, d.c, v.k) === d.c)))?.k ?? '';

/** "Phòng ngủ", "Phòng ngủ 2"… khi có nhiều phòng cùng loại. */
export function tenPhong(D: DuLieu, t: TrangThai, i: number): string {
  const k = t.phong[i].k, ten = timPhong(D, k)!.ten;
  const cung = t.phong.filter((p) => p.k === k).length;
  return cung < 2 ? ten : `${ten} ${t.phong.slice(0, i + 1).filter((p) => p.k === k).length}`;
}
export function kichThuoc(m: Mon, d: Dong): string {
  const x = d.n > 1 ? ` × ${d.n}` : '';
  if (m.tinh === 'm2') return `${so(d.a)} × ${so(d.b)}m = ${so(r2(d.a * d.b))}m²${x}`;
  if (m.tinh === 'md') return `${so(d.a)}m dài${x}`;
  return m.tinh === 'cai' ? `${d.n} cái` : '';
}

export interface GoiY { p: number; d: number; c?: string; ten: string; bot: number; }
/** Vượt ngân sách: các cách giảm, mỗi dòng một cách (đổi vật liệu trước, bỏ món phụ sau), bớt nhiều xếp trước. */
export function goiY(D: DuLieu, t: TrangThai, toiDa = 3): GoiY[] {
  const ra: GoiY[] = [];
  t.phong.forEach((p, i) => p.ds.forEach((d, j) => {
    const m = timMon(D, d.m)!, c = timChon(m, d.c), gia = tien(D, d), ph = tenPhong(D, t, i);
    const re = m.chon.filter((x) => x.gia < c.gia && x.co === c.co).sort((a, b) => a.gia - b.gia)[0];
    if (re) ra.push({ p: i, d: j, c: re.k, ten: `${ph}: ${m.ten.toLowerCase().replace('tv', 'TV')} đổi sang ${re.ten}`, bot: gia - tien(D, d, re.k) });
    else if (m.phu && gia > 0) ra.push({ p: i, d: j, ten: `${ph}: chưa làm ${m.ten.toLowerCase().replace('tv', 'TV').replace('led', 'LED')}`, bot: gia });
  }));
  return ra.filter((g) => g.bot > 0).sort((a, b) => b.bot - a.bot).slice(0, toiDa);
}

/* ---- Đường dẫn chia sẻ: chỉ dùng ký tự an toàn trong URL (Zalo không cắt link). phòng~phòng, dòng_dòng, trường.trường ---- */
const cm = (n: number) => Math.round(n * 100);
export function dongGoi(t: TrangThai): string {
  const ph = t.phong.map((p) => [p.k, ...p.ds.map((d) => [d.m, d.c, cm(d.a), cm(d.b), d.n].join('.'))].join('_'));
  return [`${t.nha || '0'}.${t.ns}`, ...ph].join('~');
}
export function moGoi(D: DuLieu, s: string): TrangThai | null {
  try {
    const [dau, ...ph] = s.split('~');
    const [nha, ns] = dau.split('.');
    const phong: PhongChon[] = [];
    for (const x of ph.slice(0, GIOI_HAN.phong)) {
      const [k, ...ds] = x.split('_');
      if (!timPhong(D, k)) continue;
      const dong: Dong[] = [];
      for (const y of ds.slice(0, GIOI_HAN.dong)) {
        const [m, c, a, b, n] = y.split('.');
        const mon = timMon(D, m);
        if (!mon) continue;
        dong.push({ m, c: timChon(mon, c).k, a: kep(Number(a) / 100, GIOI_HAN.a, mon.ngang ?? 1), b: kep(Number(b) / 100, GIOI_HAN.b, mon.cao ?? 1), n: Math.round(kep(Number(n), GIOI_HAN.n, 1)) });
      }
      phong.push({ k, ds: dong, mo: phong.length === 0 });
    }
    if (!phong.length) return null;
    return { nha: D.nha.some((z) => z.k === nha) ? nha : '', ns: Math.round(kep(Number(ns), [0, 5000], 0)), phong };
  } catch { return null; }
}

/** Bảng dạng chữ để gửi kèm form (thư + app). App cắt tin ở 3000 ký tự nên chừa chỗ, bảng dài thì rút phần đuôi. */
export function bangChu(D: DuLieu, t: TrangThai, link: string): string {
  const dau = `BÁO GIÁ NHANH TRÊN WEB: từ ${trieu(tong(D, t))} (giá khởi điểm, chưa VAT)${t.ns ? `\nNgân sách khách nhập: ${t.ns} triệu` : ''}`;
  const than: string[] = [];
  t.phong.forEach((p, i) => {
    than.push(`\n${tenPhong(D, t, i)}: ${trieu(tienPhong(D, p))}`);
    p.ds.forEach((d) => {
      const m = timMon(D, d.m)!;
      than.push(m.tinh === 'mau' ? `- ${m.ten}: báo theo mẫu` : `- ${m.ten}, ${timChon(m, d.c).ten}, ${kichThuoc(m, d)}: ${trieu(tien(D, d))}`);
    });
  });
  const cuoi = `\nMở lại bảng: ${link}`;
  const MAX = 2700;
  let s = than.join('\n');
  if (dau.length + s.length + cuoi.length > MAX) s = `${s.slice(0, Math.max(0, MAX - dau.length - cuoi.length)).replace(/\n[^\n]*$/, '')}\n(còn tiếp, xem trong đường dẫn)`;
  return `${dau}${s}\n${cuoi}`;
}

/* ---- Dựng HTML danh sách phòng. Mọi chữ lấy từ dữ liệu của site, số đã kẹp: không có chuỗi do khách gõ. ---- */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const o = (id: string, f: string, v: number, nhan: string, mon: string, [lo, hi]: readonly number[], step: number) =>
  `<label class="bg-o"><span>${nhan}</span><input type="number" inputmode="${step === 1 ? 'numeric' : 'decimal'}" data-f="${f}" data-id="${id}-${f}" value="${r2(v)}" min="${lo}" max="${hi}" step="${step}" aria-label="${esc(`${mon}: ${nhan.toLowerCase()}`)}" /></label>`;

export function htmlDong(D: DuLieu, d: Dong, i: number, j: number): string {
  const m = timMon(D, d.m)!, id = `${i}-${j}`, G = GIOI_HAN;
  const chon = m.chon.length > 1
    ? `<select data-f="c" data-id="${id}-c" aria-label="${esc(`${m.ten}: vật liệu`)}">${m.chon.map((c) => `<option value="${c.k}"${c.k === d.c ? ' selected' : ''}>${esc(c.ten)}</option>`).join('')}</select>`
    : `<span class="bg-vl">${esc(m.chon[0].ten)}</span>`;
  const dims = m.tinh === 'm2' ? o(id, 'a', d.a, 'Ngang (m)', m.ten, G.a, 0.1) + o(id, 'b', d.b, 'Cao (m)', m.ten, G.b, 0.1)
    : m.tinh === 'md' ? o(id, 'a', d.a, 'Dài (m)', m.ten, G.a, 0.1)
      : m.tinh === 'cai' ? o(id, 'n', d.n, 'Số lượng', m.ten, G.n, 1) : '';
  return `<li class="bg-mon" data-p="${i}" data-d="${j}">
<div class="bg-ten"><b>${esc(m.ten)}</b>${chon}</div>
<div class="bg-kt">${dims}</div>
<div class="bg-tien"><b data-tien>${m.tinh === 'mau' ? 'Báo theo mẫu' : trieu(tien(D, d))}</b><small data-kt>${donGia(m, d)}</small></div>
<button type="button" class="bg-x" data-act="bo" data-id="${id}-x" aria-label="${esc(`Bỏ ${m.ten}`)}"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg></button>
</li>`;
}
/** Dòng nhỏ dưới số tiền: khối lượng × đơn giá. */
export function donGia(m: Mon, d: Dong): string {
  if (m.tinh === 'mau') return 'Không cộng vào tổng';
  const g = `${so(timChon(m, d.c).gia / 1e6)} triệu`;
  return m.tinh === 'cai' ? `${d.n} × ${g}` : `${so(m.tinh === 'm2' ? r2(d.a * d.b) : d.a)}${m.tinh === 'm2' ? 'm²' : 'm'} × ${g}`;
}

export function htmlPhong(D: DuLieu, t: TrangThai, i: number): string {
  const p = t.phong[i], P = timPhong(D, p.k)!, ten = tenPhong(D, t, i);
  const co = new Set(p.ds.map((d) => d.m));
  const them = [...P.mon, ...P.them].filter((x, n, a) => { const k = x.split('|')[0].trim(); return !co.has(k) && a.findIndex((y) => y.split('|')[0].trim() === k) === n; });
  const dai = P.dai && p.ds.some((d) => timMon(D, d.m)!.chung);
  const daiV = dai ? p.ds.find((d) => timMon(D, d.m)!.chung)!.a : 0;
  return `<details class="bg-phong hm-panel" data-p="${i}"${p.mo ? ' open' : ''}>
<summary data-id="${i}-s"><span class="bg-pten">${esc(ten)}</span><span class="bg-pso">${p.ds.length} món</span><b class="bg-ptien" data-ptien>${trieu(tienPhong(D, p))}</b></summary>
<div class="bg-than">
${dai ? `<label class="bg-dai"><span>${esc(P.dai!.nhan)} <b data-dai>${so(daiV)}m</b></span><input type="range" data-f="dai" data-id="${i}-dai" min="${P.dai!.min}" max="${P.dai!.max}" step="0.1" value="${daiV}" style="--p:${phanTram(daiV, P.dai!.min, P.dai!.max)}" /></label>` : ''}
${p.ds.length ? `<ul class="bg-ds">${p.ds.map((d, j) => htmlDong(D, d, i, j)).join('')}</ul>` : '<p class="bg-trong">Phòng này chưa có món nào. Chọn món bên dưới để thêm.</p>'}
${them.length ? `<div class="bg-them" role="group" aria-label="${esc(`Thêm món cho ${ten}`)}"><span>Thêm món</span>${them.map((x) => { const m = timMon(D, x.split('|')[0].trim())!; return `<button type="button" class="hm-pill" data-act="them" data-ma="${esc(x)}" data-id="${i}-t-${m.k}">+ ${esc(m.ten)}</button>`; }).join('')}</div>` : ''}
<div class="bg-chan">${P.thuong ? `<p>Phòng loại này WOTU thường báo ${P.thuong[0]} đến ${P.thuong[1]} triệu.</p>` : '<p></p>'}<button type="button" class="bg-link" data-act="bo-phong" data-id="${i}-bp">Bỏ ${esc(ten.charAt(0).toLowerCase() + ten.slice(1))}</button></div>
</div></details>`;
}
export const phanTram = (v: number, lo: number, hi: number) => `${Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100)).toFixed(1)}%`;
export const htmlCacPhong = (D: DuLieu, t: TrangThai) => t.phong.map((_, i) => htmlPhong(D, t, i)).join('');
export const htmlTomTat = (D: DuLieu, t: TrangThai) => t.phong.map((p, i) => `<li><span>${esc(tenPhong(D, t, i))}</span><b>${trieu(tienPhong(D, p))}</b></li>`).join('');
export const gan = (D: DuLieu, v: number) => D.congTrinh.reduce((a, b) => (Math.abs(b.so - v) < Math.abs(a.so - v) ? b : a));
