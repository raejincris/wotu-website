/**
 * editors/trang-chu.js — Trang chủ mới (src/data/trang-chu.yml, từ 12/2026).
 * Sửa chữ, số, ảnh của 10 khối. Số mục mỗi danh sách cố định theo file (thêm bớt mục: báo dev).
 * KHÔNG sửa ở đây: video (đường dẫn file), giá theo phòng (bảng giá chung nhom.yml), ảnh bấm được
 * (mục "Ảnh bấm được" riêng). Lưu = nháp; "Đăng lên web" mới commit.
 */
import { getFile, putFile } from '../github.js';
import { imageSlot, attachAllImages, uploadPendingImages } from '../lib/imagefield.js';

const FILE = 'src/data/trang-chu.yml';
const BODY = 'editor-trang-chu-body';
const FOOTER = 'editor-trang-chu-footer';
const yaml = () => window.jsyaml;
const escVal = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escTxt = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const EM = 'Dùng &lt;em&gt;…&lt;/em&gt; cho chữ nghiêng màu đất.';

/** [đường dẫn, nhãn, kiểu (text|area|num|img), gợi ý] */
const CARDS = [
  { t: 'Video trên cùng', f: [
    ['hero.title', 'Tiêu đề lớn', 'text', EM], ['hero.sub', 'Câu dưới tiêu đề', 'area'],
    ['hero.cta1.label', 'Nút 1 (tới công cụ tính)', 'text'], ['hero.cta2.label', 'Nút 2 (tới công trình)', 'text'],
    ['hero.poster', 'Ảnh hiện trước khi video chạy', 'img'], ['hero.posterM', 'Ảnh đó, bản dọc cho điện thoại', 'img'], ['hero.posterAlt', 'Mô tả ảnh đó', 'text'],
  ], lists: [{ p: 'hero.stats', t: 'Con số', f: [['so', 'Số', 'num'], ['hau', 'Chữ ngay sau số (vd "+", " năm")', 'text'], ['label', 'Nhãn dưới số', 'text']] }] },
  { t: 'Dải chữ chạy + câu slogan', f: [['slogan', 'Câu slogan (sáng dần từng từ)', 'area']], strs: [{ p: 'marquee', t: 'Cụm chữ trong dải chạy' }] },
  { t: 'Câu chuyện 5 bước', f: [['story.label', 'Nhãn nhỏ trên số', 'text']],
    lists: [{ p: 'story.steps', t: 'Bước', f: [['t', 'Tiêu đề', 'text'], ['d', 'Mô tả', 'area'], ['anh', 'Ảnh', 'img'], ['alt', 'Mô tả ảnh', 'text']] }] },
  { t: 'So bản vẽ 3D với nhà thật', f: [
    ['soSanh.heading', 'Tiêu đề', 'text', EM], ['soSanh.desc', 'Mô tả', 'area'], ['soSanh.note', 'Ghi chú nhỏ', 'text'],
    ['soSanh.truoc.anh', 'Ảnh bản vẽ 3D', 'img', 'Hai ảnh phải cùng góc chụp và cùng tỉ lệ khung.'], ['soSanh.truoc.nhan', 'Nhãn ảnh 3D', 'text'], ['soSanh.truoc.alt', 'Mô tả ảnh 3D', 'text'],
    ['soSanh.sau.anh', 'Ảnh nhà thật', 'img'], ['soSanh.sau.nhan', 'Nhãn ảnh thật', 'text'], ['soSanh.sau.alt', 'Mô tả ảnh thật', 'text'],
  ] },
  { t: 'Bay qua theo tay cuộn', f: [['bayQua.posterAlt', 'Mô tả ảnh chờ video', 'text'], ['bayQua.ghiChu', 'Dòng nhỏ góc phải', 'text']],
    lists: [{ p: 'bayQua.caps', t: 'Chú thích', f: [['t', 'Tiêu đề', 'text', EM], ['d', 'Một câu', 'text']] }] },
  { t: 'Tính chi phí', note: 'Giá theo phòng lấy từ bảng giá chung (nhom.yml → phong), không sửa ở đây.', f: [
    ['tinh.heading', 'Tiêu đề', 'text', EM], ['tinh.desc', 'Mô tả', 'area'], ['tinh.gui', 'Chữ trên nút gửi', 'text'], ['tinh.luuY', 'Lưu ý dưới nút', 'area'],
  ], lists: [{ p: 'tinh.muc', t: 'Mức đầu tư', f: [['ten', 'Tên mức', 'text'], ['note', 'Giải thích', 'text']] }] },
  { t: 'Công trình', f: [['congTrinh.heading', 'Tiêu đề', 'text', EM], ['congTrinh.desc', 'Mô tả', 'area'], ['congTrinh.xem', 'Chữ trên nút xem', 'text']],
    lists: [{ p: 'congTrinh.ds', t: 'Công trình', f: [['ten', 'Tên', 'text'], ['info', 'Một câu', 'text'], ['gia', 'Chi phí (chữ hiện ra)', 'text', 'Để trống nếu chưa công bố.'], ['giaSo', 'Chi phí bằng số (triệu, để gợi ý ở công cụ tính)', 'num'], ['anh', 'Ảnh', 'img'], ['alt', 'Mô tả ảnh', 'text']] }],
    imgs: [{ p: 'congTrinh.tuong', t: 'Tường ảnh tự trôi' }] },
  { t: 'Liên hệ (form 3 bước)', f: [['lienHe.heading', 'Tiêu đề', 'text', EM], ['lienHe.desc', 'Mô tả', 'area'], ['lienHe.submit', 'Chữ nút gửi', 'text'], ['lienHe.note', 'Ghi chú dưới form', 'text']],
    strs: [{ p: 'lienHe.needs', t: 'Lựa chọn nhu cầu' }] },
];

const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
function set(o, p, v) {
  const ks = p.split('.'); let a = o;
  for (let i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null) a[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[ks[i]]; }
  a[ks[ks.length - 1]] = v;
}
const idOf = (p) => 'tc-' + p.replace(/[^a-zA-Z0-9]/g, '-');

function fieldHtml(path, label, kind, hint, val) {
  if (kind === 'img') return imageSlot(path, val ?? '', label);
  const id = idOf(path);
  const h = hint ? `<p class="form-hint">${hint}</p>` : '';
  const input = kind === 'area'
    ? `<textarea class="form-input form-textarea" id="${id}" data-path="${path}" rows="3" autocomplete="off">${escTxt(val)}</textarea>`
    : `<input class="form-input" id="${id}" data-path="${path}"${kind === 'num' ? ' data-num inputmode="decimal"' : ''} type="text" value="${escVal(val)}" autocomplete="off" />`;
  return `<div class="form-row"><label class="form-label" for="${id}">${label}</label>${input}${h}</div>`;
}

export async function init({ token, showToast, setLoading }) {
  const body = document.getElementById(BODY);
  const footer = document.getElementById(FOOTER);
  body.innerHTML = '<div class="editor-loading"><div class="spinner"></div><span>Đang tải…</span></div>';
  footer.hidden = true;

  let obj;
  try { obj = yaml().load((await getFile(token, FILE)).yamlString) || {}; }
  catch (e) { body.innerHTML = `<div class="editor-error">Không tải được file: ${escTxt(e.message)}</div>`; return; }

  body.innerHTML = `
    <div class="form-card"><p class="form-card-title">Trang chủ — <code>/</code></p>
      <p class="form-hint">Sửa chữ, số và ảnh của trang chủ mới. Mọi con số phải đúng thật (không ghi số chưa có nguồn). Ảnh bấm được sửa ở mục riêng "Ảnh bấm được".</p></div>
    ${CARDS.map((c) => `
      <div class="form-card"><p class="form-card-title">${c.t}</p>
        ${c.note ? `<p class="form-hint">${c.note}</p>` : ''}
        ${c.f.map(([p, l, k, h]) => fieldHtml(p, l, k, h, get(obj, p))).join('')}
        ${(c.strs || []).map((s) => `<p class="form-label" style="margin-top:8px;">${s.t}</p>${(get(obj, s.p) || []).map((v, i) => fieldHtml(`${s.p}.${i}`, `${s.t} ${i + 1}`, 'text', '', v)).join('')}`).join('')}
        ${(c.lists || []).map((L) => (get(obj, L.p) || []).map((it, i) => `
          <div class="form-card" style="background:var(--bone-dark,#f1ebe0);"><p class="form-card-title">${L.t} ${i + 1}</p>
            ${L.f.map(([k, l, kind, h]) => fieldHtml(`${L.p}.${i}.${k}`, l, kind, h, it?.[k])).join('')}</div>`).join('')).join('')}
        ${(c.imgs || []).map((g) => `<p class="form-label" style="margin-top:8px;">${g.t}</p><div class="tc-grid">${(get(obj, g.p) || []).map((v, i) => imageSlot(`${g.p}.${i}`, v, `Ảnh ${i + 1}`)).join('')}</div>`).join('')}
      </div>`).join('')}`;

  const p2 = (n) => String(n).padStart(2, '0'); const now = new Date();
  const defaultMsg = `quan-tri: cập nhật trang chủ — ${p2(now.getHours())}:${p2(now.getMinutes())} ${p2(now.getDate())}/${p2(now.getMonth() + 1)}`;
  footer.innerHTML = `<input class="form-input" id="commit-msg-trang-chu" value="${escVal(defaultMsg)}" style="flex:1;font-size:13px;" placeholder="Commit message…" />
    <button class="btn btn-primary" id="save-trang-chu">💾 Lưu &amp; cập nhật</button>`;
  footer.hidden = false;

  const saveBtn = footer.querySelector('#save-trang-chu');
  const inputs = () => [...body.querySelectorAll('[data-path], input[data-photo]')];
  const orig = new Map(inputs().map((i) => [i, i.value]));
  let imgDirty = false;
  const checkDirty = () => {
    const d = imgDirty || inputs().some((i) => i.value !== orig.get(i));
    saveBtn.disabled = !d; window.__adminSetDirty?.(d);
  };
  body.addEventListener('input', checkDirty);
  attachAllImages(body, () => { imgDirty = true; checkDirty(); });
  checkDirty();
  window.__adminSaveFn = () => { if (!saveBtn.disabled) saveBtn.click(); };

  saveBtn.addEventListener('click', async () => {
    // Số phải là số; tiêu đề, nút không được trống.
    for (const i of body.querySelectorAll('[data-num]')) {
      const v = i.value.trim().replace(',', '.');
      if (v && !Number.isFinite(Number(v))) { showToast(`❌ "${escTxt(i.value)}" không phải số.`, 'error'); i.focus(); return; }
    }
    for (const i of body.querySelectorAll('[data-path]')) {
      const p = i.dataset.path;
      if (!i.value.trim() && !/\.(gia|giaSo|hau|note)$|^soSanh\.note$/.test(p)) { showToast('❌ Còn ô trống: ' + escTxt(i.closest('.form-row')?.querySelector('label')?.textContent || p), 'error'); i.focus(); return; }
    }
    setLoading(true); saveBtn.disabled = true;
    try {
      const msg = footer.querySelector('#commit-msg-trang-chu').value.trim() || defaultMsg;
      await uploadPendingImages({ token, scope: body, area: 'trang-chu', msg, onStatus: (s) => showToast(s, 'info', 2500) });
      for (const i of body.querySelectorAll('[data-path]')) {
        const v = i.value.trim();
        set(obj, i.dataset.path, i.hasAttribute('data-num') ? (v === '' ? undefined : Number(v.replace(',', '.'))) : v);
      }
      for (const i of body.querySelectorAll('input[data-photo]')) set(obj, i.dataset.field, i.value);
      // Ô số bỏ trống: xoá hẳn khoá (vd công trình chưa công bố chi phí).
      for (const it of obj.congTrinh?.ds || []) { if (it.giaSo === undefined) delete it.giaSo; if (!it.gia) delete it.gia; }
      const { sha } = await getFile(token, FILE);
      const { commitUrl } = await putFile(token, FILE, yaml().dump(obj, { lineWidth: -1, noRefs: true, quotingType: '"' }), sha, msg);
      showToast(`✅ Đã lưu! Website sẽ cập nhật trong ~1 phút. <a href="${commitUrl}" target="_blank">Xem commit →</a>`, 'success');
      inputs().forEach((i) => orig.set(i, i.value)); imgDirty = false; checkDirty();
    } catch (e) {
      const m = e.message === 'FILE_CONFLICT' ? 'File đã được cập nhật bởi người khác. Tải lại trang và thử lại.' : `Không thể lưu: ${escTxt(e.message)}`;
      showToast(`❌ ${m}`, 'error'); saveBtn.disabled = false;
    } finally { setLoading(false); }
  });
}
