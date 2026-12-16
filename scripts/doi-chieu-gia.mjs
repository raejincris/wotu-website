/**
 * Đối chiếu giá công bố trên web với giá trên app quản lý. CHỈ ĐỌC, không sửa gì ở cả hai bên.
 *   node scripts/doi-chieu-gia.mjs         so giá trong code (máy phải có thư mục WOTU APP và đã đăng nhập railway)
 *   node scripts/doi-chieu-gia.mjs --live  so giá khách đang thấy trên wotu.vn
 * Chạy hằng ngày và báo anh Cris: scripts/bao-gia-lech.mjs. File này không tự sửa giá, anh duyệt mới đổi.
 * Anh Cris chốt 15/12/2026: giá trên app làm chuẩn. Thấy dòng LỆCH thì sửa src/data/nhom.yml hoặc bao-gia-nhanh.yml,
 * rồi chạy `npx playwright test bao-gia-nhanh`: test sẽ chỉ ra bài viết, trang dịch vụ nào còn ghi giá cũ.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP = process.env.WOTU_APP ?? resolve(SITE, '../../WOTU APP');

// Đuôi "?" = app chưa có giá cũng không tính là lệch, có giá thì so luôn.
// món web . lựa chọn → "mẫu app : tổ hợp" (bảng giá mẫu) hoặc "~tên dòng" (bộ mẫu theo phòng; * 0.6 = giá sau chiết khấu Garis 40%).
const NOI = {
  'tu-bep-tren': { _: 'tu-bep-tren', mel: 'mdf|mdf-mel', macr: 'mdf|mdf-acr', ply: 'ply|ply-mel', kinh: 'mdf|kinh', pacr: 'ply|ply-acr', nhua: 'nhua|nhua', inox: 'inox|kinh' },
  'tu-bep-duoi': { _: 'tu-bep-duoi', mel: 'mdf|mdf-mel', macr: 'mdf|mdf-acr', ply: 'ply|ply-mel', kinh: 'mdf|kinh', pacr: 'ply|ply-acr', nhua: 'nhua|nhua', nkinh: 'nhua|kinh', inox: 'inox|kinh' },
  'tu-ao': { _: 'tu-ao', mel: 'mdf|mdf-mel', ply: 'ply|ply-mel', kinh: 'mdf|kinh', acr: 'mdf|mdf-acr?' },
  giuong: { _: 'giuong', '1m4': '1m4|mdf', '1m6': '1m6|mdf', '1m8': '1m8|mdf', '2m': '2m|mdf', '1m6p': '1m6|ply', '1m8p': '1m8|ply' },
  tab: { _: 'tab-dau-giuong', mel: 'mdf|mdf-mel' },
  'ke-tv': { san: 'ke-tv-dat-dat:mdf|mdf-mel', treo: 'ke-tv-treo:mdf|mdf-mel' },
  'ban-trang-diem': { _: 'ban-trang-diem', mel: 'mdf|mdf-mel', ply: 'mdf|ply-mel' },
  'ban-lam-viec': { _: 'ban-lam-viec', mel: 'mdf|mdf-mel', ply: 'ply|mdf-mel', nhua: 'nhua|mdf-mel' },
  'ban-hoc': { _: 'ban-hoc', mel: 'mdf|mdf-mel' }, 'tu-giay': { _: 'tu-giay', mel: 'mdf|mdf-mel' }, 'tu-sach': { _: 'tu-sach', mel: 'mdf|mdf-mel' },
  'tu-trang-tri': { _: 'tu-trang-tri', mel: 'mdf|mdf-mel', kinh: 'mdf|kinh' }, 'tu-ruou': { _: 'tu-ruou', kinh: 'mdf|kinh', pkinh: 'ply|kinh' },
  'tu-kho': { _: 'tu-kho', ply: 'ply|ply-mel' }, 'khung-tu-lanh': { _: 'khung-tu-lanh', ply: 'ply|ply-mel' }, 'tu-dao': { _: 'tu-dao-bep', ply: 'ply|ply-mel' },
  'da-bep': { a: '~đá mặt bếp' }, 'kinh-bep': { a: '~kính ốp bếp' }, led: { a: '~hệ led' }, 'nem-dau-giuong': { a: '~mút nệm đầu giường' },
  'op-tv': { phang: '~ốp vách trơn đầu giường', tre: '~vách ốp than tre sau kệ tv', lam: '~ốp vách lam sóng nhỏ' }, 'op-cnc': { a: '~ốp vách thờ - cnc theo mẫu' },
  'gia-xoong': { a: '~giá xoong nồi garis*0.6' }, 'gia-bat': { a: '~giá bát đĩa garis*0.6' }, 'gia-dao': { a: '~giá dao thớt gia vị chai lọ garis*0.6' }, 'gia-nang': { a: '~giá bát đĩa nâng hạ garis*0.6' },
};

const LIVE = process.argv.includes('--live');
const tam = mkdtempSync(join(tmpdir(), 'gia-'));
let app;
try {
  const doc = join(tam, 'doc.cjs');
  writeFileSync(doc, `const { Client } = require(require.resolve('pg', { paths: [process.argv[2]] }));
(async () => { const c = new Client({ connectionString: process.env.DATABASE_PUBLIC_URL || process.env.DATABASE_URL }); await c.connect();
await c.query('BEGIN TRANSACTION READ ONLY');
const p = (await c.query('select slug, prices from item_presets')).rows, t = (await c.query('select name, items from quote_templates')).rows;
await c.query('ROLLBACK'); await c.end(); process.stdout.write('@@' + JSON.stringify({ p, t })); })().catch((e) => { console.error(e.message); process.exit(1); });`);
  // Đường dẫn có dấu cách nên bọc ngoặc kép; shell cần thiết vì railway trên Windows là file .cmd.
  const ra = execFileSync(`railway run --service Postgres -- node "${doc}" "${APP}"`, { cwd: APP, shell: true, encoding: 'utf8', maxBuffer: 5e7 });
  app = JSON.parse(ra.slice(ra.indexOf('@@') + 2));
} finally { rmSync(tam, { recursive: true, force: true }); }

const bang = Object.fromEntries(app.p.map((x) => [x.slug, x.prices]));
const dong = app.t.flatMap((t) => (typeof t.items === 'string' ? JSON.parse(t.items) : t.items));
const chuan = (s) => String(s ?? '').normalize('NFC').toLowerCase().trim();
/** Giá trong bộ mẫu: các bộ ghi khác nhau thì lấy mức gặp nhiều nhất. */
const trongMau = (ma) => {
  const [x, he = '1'] = ma.split('*'), [ten, to] = x.split('@'), dem = new Map();
  for (const d of dong) if (chuan(d.name) === ten && (!to || d.config?.comboKey === to)) dem.set(d.unitPrice, (dem.get(d.unitPrice) ?? 0) + 1);
  const g = [...dem].sort((a, b) => b[1] - a[1])[0]?.[0];
  return g && Math.round(g * Number(he));
};

const doc = (f) => yaml.load(readFileSync(join(SITE, 'src/data', f), 'utf8'));
const nhom = doc('nhom.yml').nhom;
/** Giá khách đang thấy: trang báo giá nhanh nhúng sẵn bảng giá đã ghép. */
const monLive = async () => {
  const r = await fetch(`https://www.wotu.vn/bao-gia-nhanh/?doi-chieu=${Date.now()}`, { signal: AbortSignal.timeout(30000) });
  const j = (await r.text()).match(/data-bg-data[^>]*>([\s\S]*?)<\/script>/)?.[1];
  if (!r.ok || !j) throw new Error(`Không đọc được bảng giá trên wotu.vn (mã ${r.status})`);
  return JSON.parse(j).mon;
};
const mon = LIVE ? await monLive() : doc('bao-gia-nhanh.yml').mon;
const lech = [];
const chua = [];
let so = 0;
for (const m of mon) {
  if (m.tinh === 'mau') continue;
  for (const c of m.chon) {
    const [slug, loai] = (c.theo ?? '').split('|').map((s) => s.trim());
    const web = nhom.find((n) => n.slug === slug)?.gia.find((g) => g.loai === loai)?.tu ?? c.gia;
    const N = NOI[['op-sofa', 'op-dau-giuong'].includes(m.k) ? 'op-tv' : m.k], goc = N?.[c.k], ma = goc?.replace('?', '');
    if (!ma) { chua.push(`${m.ten}, ${c.ten}`); continue; }
    const [ms, to] = ma.includes(':') ? ma.split(':') : [N._, ma];
    const gia = ma[0] === '~' ? trongMau(ma.slice(1)) : bang[ms]?.[to]?.price;
    if (gia == null && goc.endsWith('?')) { chua.push(`${m.ten}, ${c.ten}`); continue; }
    so++;
    if (gia !== web) lech.push({ ten: `${m.ten}, ${c.ten}`, web, app: gia ?? null });
  }
}
if (!so) throw new Error('Không so được món nào, cấu trúc dữ liệu đã đổi');
const tien = (n) => (n == null ? 'không còn giá' : n.toLocaleString('vi-VN'));
// --json cho bao-gia-lech.mjs: luôn thoát mã 0, mã khác 0 nghĩa là không đọc được.
if (process.argv.includes('--json')) console.log('@@' + JSON.stringify({ so, lech, chua, mau: app.p.map((x) => x.slug).sort() }));
else {
  for (const l of lech) console.log(`LỆCH  ${l.ten}: web ${tien(l.web)} · app ${tien(l.app)}`);
  console.log(lech.length ? `\n${lech.length} dòng lệch trên ${so} món.` : `Giá trên web khớp app (${so} món).`);
  if (chua.length) console.log(`App chưa có giá mẫu, web dùng mức trong báo giá đã gửi: ${chua.join(' · ')}`);
  process.exitCode = lech.length ? 1 : 0;
}
