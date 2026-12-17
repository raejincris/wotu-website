/**
 * Tách nền trắng của ảnh dựng 3D thành nền trong suốt (khối "Bấm vào từng món" không có khung nền).
 *   node scripts/tach-nen-anh-bam.mjs <ảnh vào> <ảnh ra.webp> [--caro]
 * Loang từ mép ảnh vào, gặp viền tối của căn phòng thì dừng, nên tường trắng bên trong còn nguyên.
 * Bóng đổ dưới đế giữ lại dạng đen mờ dần. Ảnh vào đã trong suốt sẵn thì chỉ cắt và nén.
 * --caro: ChatGPT hay vẽ luôn ô caro xám trắng vào ảnh thay cho nền trong suốt. Khi đó cắt hẳn theo viền phòng
 * rồi tự thêm bóng đổ dưới đế cho giống các ảnh khác.
 * Chạy xong nhớ `npm run thumbs`.
 */
import sharp from 'sharp';

const caro = process.argv.includes('--caro');
const [vao, ra] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const RONG = 1200;
if (!vao || !ra) { console.error('Thiếu đường dẫn. Cách dùng: node scripts/tach-nen-anh-bam.mjs <vào> <ra.webp> [--caro]'); process.exit(1); }

const { data: d, info } = await sharp(vao).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: w, height: h } = info;
const goc = [0, w - 1, (h - 1) * w, h * w - 1];
const coNen = goc.some((i) => d[i * 4 + 3] > 10);

let anh = sharp(d, { raw: { width: w, height: h, channels: 4 } });
if (coNen) {
  const NGUONG = 125; // tối hơn mức này là viền, đế của căn phòng
  const sang = (i) => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  const tham = new Uint8Array(w * h);
  const q = [];
  const them = (i) => { if (!tham[i] && sang(i) > NGUONG) { tham[i] = 1; q.push(i); } };
  for (let x = 0; x < w; x++) { them(x); them((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { them(y * w); them(y * w + w - 1); }
  while (q.length) {
    const i = q.pop(), x = i % w;
    if (x > 0) them(i - 1);
    if (x < w - 1) them(i + 1);
    if (i >= w) them(i - w);
    if (i < (h - 1) * w) them(i + w);
  }
  if (caro) {
    // Làm nhoè mặt nạ rồi lấy mép lùi vào chừng 3px: hết viền sáng và răng cưa do ô caro.
    const m = await sharp(Buffer.from(tham.map((v) => (v ? 0 : 255))), { raw: { width: w, height: h, channels: 1 } }).blur(4).extractChannel(0).raw().toBuffer();
    for (let i = 0; i < w * h; i++) d[i * 4 + 3] = Math.round(Math.max(0, Math.min(1, (m[i] / 255 - 0.73) / 0.09)) * 255);
    // Bóng: lấy dáng căn phòng, hạ xuống, làm nhoè, nhuộm nâu đen.
    const LE = 24, W = w + LE * 2, H = h + LE * 2;
    const dang = Buffer.alloc(W * H);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const Y = y + LE + 8; if (Y < H) dang[Y * W + x + LE] = d[(y * w + x) * 4 + 3]; }
    const nhoe = await sharp(dang, { raw: { width: W, height: H, channels: 1 } }).blur(13).extractChannel(0).raw().toBuffer();
    const bong = Buffer.alloc(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, doc = Math.max(0, Math.min(1, (y / H - 0.6) / 0.15)); // chỉ có bóng ở phần đế
      bong[i * 4] = 42; bong[i * 4 + 1] = 37; bong[i * 4 + 2] = 32; bong[i * 4 + 3] = Math.round(nhoe[i] * 0.6 * doc);
    }
    const phong = await anh.png().toBuffer();
    anh = sharp(await sharp(bong, { raw: { width: W, height: H, channels: 4 } }).composite([{ input: phong, left: LE, top: LE }]).png().toBuffer());
  } else for (let i = 0; i < w * h; i++) {
    if (!tham[i]) continue;
    const s = Math.min(255, sang(i) + 4); // trắng gần tuyệt đối coi như trắng hẳn
    d[i * 4] = 42; d[i * 4 + 1] = 37; d[i * 4 + 2] = 32;
    // Bóng chạm mép ảnh thì mờ dần về 0, không để lộ vết cắt thẳng.
    const x = i % w, y = (i / w) | 0, mep = Math.min(1, Math.min(x, y, w - 1 - x, h - 1 - y) / (w * 0.035));
    d[i * 4 + 3] = Math.min(255, Math.round(((255 - s) / (255 - 36)) * 255 * mep));
  }
}

const out = await anh
  .resize({ width: RONG, withoutEnlargement: true })
  .webp({ quality: 84, alphaQuality: 90 })
  .toFile(ra);
console.log(`${ra}: ${out.width}×${out.height}, ${Math.round(out.size / 1024)}KB, ${coNen ? 'đã tách nền' : 'nền trong suốt sẵn'}`);
