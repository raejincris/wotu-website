/**
 * Mỗi ngày một lần (Task Scheduler "WOTU-doi-chieu-gia", máy nhà): so giá khách thấy trên wotu.vn với giá trên app,
 * có món lệch thì báo anh Cris qua chuông app + điện thoại. KHÔNG tự sửa web: anh duyệt rồi mới đổi (anh chốt 16/12/2026).
 *   node scripts/bao-gia-lech.mjs          chạy thật
 *   node scripts/bao-gia-lech.mjs --thu    chỉ in ra, không báo, không ghi trạng thái
 * Chuyện đã báo thì 3 ngày sau mới nhắc lại. Trạng thái và nhật ký nằm ngoài repo: ../_doi-chieu-gia/
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const APP = process.env.WOTU_APP ?? resolve(SITE, '../../WOTU APP');
const KHO = resolve(SITE, '../_doi-chieu-gia'), TT = join(KHO, 'trang-thai.json');
const THU = process.argv.includes('--thu');
const NHAC_LAI = 3 * 86400e3 - 3600e3;

mkdirSync(KHO, { recursive: true });
const ghi = (s) => {
  const d = `${new Date().toLocaleString('sv-SE')}  ${s}`;
  console.log(d);
  if (!THU) appendFileSync(join(KHO, 'nhat-ky.txt'), d + '\n');
};
const tt = existsSync(TT) ? JSON.parse(readFileSync(TT, 'utf8')) : {};
const luu = (x) => { if (!THU) writeFileSync(TT, JSON.stringify({ ...tt, ...x }, null, 1)); };
const cho = (ms) => new Promise((r) => setTimeout(r, ms));

/** Chuông app + điện thoại, dùng chung đường với bộ chạy điều phối. Trả true khi gửi được. */
const baoAnh = (title, message) => {
  if (THU) { console.log(`[thử] ${title}\n${message}`); return true; }
  // railway là file .cmd nên cần shell; chữ đi qua biến môi trường, không qua dòng lệnh.
  const r = spawnSync('railway run --service wotu-app -- railway run --service Postgres -- npx tsx scripts/dieu-phoi/bao-anh.ts',
    { cwd: APP, shell: true, encoding: 'utf8', timeout: 180e3, windowsHide: true, env: { ...process.env, BAO_TITLE: title, BAO_MESSAGE: message } });
  const ok = r.status === 0;
  ghi(`báo "${title}": ${ok ? r.stdout.trim().split('\n').at(-1) : `LỖI ${(r.stderr || r.stdout || r.error?.message || '').trim().slice(-200)}`}`);
  return ok;
};

/** Máy vừa bật có thể chưa có mạng: thử 3 lần, cách nhau 2 phút. */
const doc = async () => {
  let loi = '';
  for (let i = 0; i < 3; i++) {
    if (i) await cho(120e3);
    const r = spawnSync(process.execPath, [join(SITE, 'scripts/doi-chieu-gia.mjs'), '--live', '--json'], { cwd: SITE, encoding: 'utf8', timeout: 120e3, windowsHide: true });
    const j = r.stdout?.split('@@')[1];
    if (r.status === 0 && j) return JSON.parse(j);
    loi = (r.stderr || r.error?.message || 'không rõ').trim().slice(-300);
    if (THU) break;
  }
  throw new Error(loi);
};

try {
  const k = await doc();
  const tien = (n) => (n == null ? 'không còn giá' : `${n.toLocaleString('vi-VN')}đ`);
  const dong = k.lech.map((l) => {
    const la = l.app && (l.app / l.web > 1.5 || l.app / l.web < 0.67);
    return `${l.ten}: web ${tien(l.web)}, app ${tien(l.app)}${la ? ' (lệch nhiều, anh xem có gõ nhầm không)' : ''}`;
  });
  const mauMoi = tt.mau ? k.mau.filter((s) => !tt.mau.includes(s)) : [];
  const dau = dong.join('\n');
  ghi(`so ${k.so} món, lệch ${dong.length}${dau ? `: ${dong.join(' | ')}` : ''}${mauMoi.length ? `, mẫu mới trên app: ${mauMoi.join(', ')}` : ''}`);

  const canBao = dong.length && (dau !== tt.daBao || Date.now() - (tt.luc ?? 0) > NHAC_LAI);
  const moi = { loi: 0, mau: tt.mau ?? k.mau, daBao: dong.length ? tt.daBao : '' };
  if (canBao || mauMoi.length) {
    const xem = dong.slice(0, 6);
    if (dong.length > 6) xem.push(`và ${dong.length - 6} món nữa`);
    if (mauMoi.length) xem.push(`App có mẫu mới, web chưa dùng: ${mauMoi.join(', ')}`);
    xem.push('Web chưa đổi. Anh nhắn Claude "đối chiếu giá" để cập nhật.');
    if (baoAnh(dong.length ? `Giá web lệch app: ${dong.length} món` : 'App có mẫu giá mới', xem.join('\n'))) Object.assign(moi, { daBao: dau, luc: Date.now(), mau: k.mau });
  } else if (!tt.mau) moi.mau = k.mau;
  luu(moi);
} catch (e) {
  const loi = (tt.loi ?? 0) + 1;
  ghi(`KHÔNG ĐỌC ĐƯỢC (lần thứ ${loi} liên tiếp): ${e.message}`);
  // Hỏng 2 ngày liền thì báo, rồi cứ 7 lần nhắc lại: im lặng mãi thì tưởng là giá vẫn khớp.
  if (loi % 7 === 2) baoAnh('Không dò được giá web và app', `Đã hỏng ${loi} ngày liền. Anh nhắn Claude "đối chiếu giá" để kiểm tra.`);
  luu({ loi });
  process.exitCode = 1;
}
