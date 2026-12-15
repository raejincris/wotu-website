/**
 * gen-og.mjs: ảnh hiện ra khi chia sẻ trang lên Zalo, Facebook (1200×630).
 * Mỗi trang chính một ảnh nhà thật + tên trang + logo → public/og/<khoá>.jpg; layout tự chọn theo đường dẫn
 * (src/lib/og.ts). public/og.png là ảnh chung cho trang không có ảnh riêng (chính sách, tìm kiếm).
 * Trang công trình, bài viết, nhóm sản phẩm đã có ảnh riêng qua prop ogImage, không cần ở đây.
 *
 * Chạy lại khi đổi ảnh hoặc chữ:  node scripts/gen-og.mjs
 * Chữ chỉ nêu tên trang, không ghi giá hay cam kết (ảnh bị Zalo, Facebook lưu lại rất lâu).
 */
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pub = (p) => resolve(root, 'public', p);
const b64 = (p, mime) => `data:${mime};base64,${readFileSync(pub(p)).toString('base64')}`;
const P = 'uploads/projects/', X = 'uploads/xuong/';

// khoá = đường dẫn trang, bỏ / hai đầu, / giữa thành -. [ảnh, vị trí ảnh, chữ (<em> là chỗ nhấn)]
const TRANG = {
  'trang-chu': [P + 'nha-anh-phuc-phu-tai-phong-khach-tong-the.webp', '50% 45%', 'Thiết kế, thi công<br>nội thất <em>trọn gói</em>'],
  'san-pham': [P + 'noi-that-mau-be-quy-nhon-phong-ngu-lon.webp', '50% 50%', 'Đồ đã đóng,<br><em>chụp tại nhà khách</em>'],
  'studio': [X + 'wotu-may-dan-canh.webp', '50% 55%', 'Người làm nội thất<br><em>ở Quy Nhơn</em>'],
  'studio-projects': [P + 'can-ho-flc-quy-nhon-phong-khach-indochine.webp', '50% 45%', 'Công trình<br><em>đã bàn giao</em>'],
  'studio-dich-vu': [P + 'can-ho-studio-tms-quy-nhon-ke-tv-mang-xanh.webp', '50% 55%', 'Thiết kế, xây dựng<br><em>và nội thất</em>'],
  'studio-dich-vu-thiet-ke-noi-that': [P + 'noi-that-trang-nau-quy-nhon-3d-phong-khach.webp', '50% 45%', 'Thiết kế nội thất<br><em>tại Quy Nhơn</em>'],
  'studio-dich-vu-thi-cong-noi-that': [P + 'noi-that-trang-nau-quy-nhon-goc-lam-viec.webp', '50% 50%', 'Thi công nội thất<br><em>tại Quy Nhơn</em>'],
  'studio-dich-vu-xay-dung': [P + 'nha-anh-phuc-phu-tai-cau-thang-da-den.webp', '50% 50%', 'Xây dựng<br><em>và cải tạo</em>'],
  'studio-dich-vu-tu-bep-quy-nhon': [P + 'nha-anh-phuc-phu-tai-bep-trang-da-den.webp', '50% 50%', 'Đóng tủ bếp<br>theo <em>kích thước</em>'],
  'studio-dich-vu-xuong-noi-that-quy-nhon': [X + 'wotu-may-cnc.webp', '50% 50%', 'Xưởng nội thất<br><em>tại Quy Nhơn</em>'],
  'studio-dich-vu-noi-that-chung-cu-quy-nhon': [P + 'can-ho-studio-tms-quy-nhon-tong-the-goc-an.webp', '50% 45%', 'Nội thất chung cư<br><em>tại Quy Nhơn</em>'],
  'studio-blog': [P + 'can-ho-studio-tms-quy-nhon-vach-lam-go-den-hat.webp', '50% 40%', 'Nhật ký <em>làm nhà</em>'],
  'noi-that-quy-nhon': [P + 'nha-anh-phuc-phu-tai-bep-ban-an.webp', '50% 55%', 'Nội thất Quy Nhơn:<br><em>từ xưởng</em> WOTU'],
  'bao-gia': [P + 'can-ho-flc-quy-nhon-phong-khach-sofa.webp', '50% 50%', 'Báo giá<br><em>từng dòng</em>'],
  'tuyen-dung': [X + 'wotu-xuong-tho.webp', '50% 45%', 'Làm nghề tử tế,<br><em>cùng WOTU</em>'],
};

const font = (ten, f, w, st = 'normal') => ['vn', 'latin'].map((s) =>
  `@font-face{font-family:'${ten}';font-weight:${w};font-style:${st};src:url(${b64(`fonts/${f}-${s}.woff2`, 'font/woff2')});unicode-range:${s === 'vn' ? 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9' : 'U+0000-00FF,U+2000-206F'}}`).join('');
const FONTS = font('BVP', 'bevietnam-500', 500) + font('CG', 'cormorant-italic', 500, 'italic');
const LOGO = readFileSync(pub('logo-light.svg'), 'utf8');

const html = (img, pos, chu) => `<!doctype html><html lang="vi"><meta charset="utf-8"><style>${FONTS}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;position:relative;overflow:hidden;background:#1B1714;color:#FBF7F0}
.a{position:absolute;inset:0 0 0 400px;background:url(${img}) ${pos}/cover}
.a::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#1B1714 0,rgba(27,23,20,.72) 26%,rgba(27,23,20,0) 62%)}
.t{position:absolute;left:72px;right:72px;top:64px;bottom:60px;display:flex;flex-direction:column;justify-content:space-between}
.l svg{height:84px;width:auto;display:block}
h1{font:500 72px/1.12 BVP;letter-spacing:-.035em;text-shadow:0 2px 24px rgba(27,23,20,.55)}em{font:italic 500 1.16em/1 CG;letter-spacing:0;color:#E9B79F}
p{font:500 26px/1 BVP;color:#D3C9BC;margin-top:30px;letter-spacing:-.01em}</style>
<div class="a"></div><div class="t"><div class="l">${LOGO}</div><div><h1>${chu}</h1><p>wotu.vn</p></div></div></html>`;

mkdirSync(pub('og'), { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
const chup = async (img, pos, chu, out) => {
  await p.setContent(html(b64(img, 'image/webp'), pos, chu));
  await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(120);
  const s = sharp(await p.screenshot());
  await (out.endsWith('.png') ? s.png({ palette: true, quality: 85 }) : s.jpeg({ quality: 84, mozjpeg: true })).toFile(pub(out));
};
for (const [k, [img, pos, chu]] of Object.entries(TRANG)) await chup(img, pos, chu, `og/${k}.jpg`);
await chup(...TRANG['trang-chu'], 'og.png');
await b.close();
console.log(Object.keys(TRANG).length, 'ảnh → public/og/ + public/og.png');
