/**
 * editors/anh-bam.js — Khối "Ảnh bấm được" trên trang chủ (src/data/anh-bam.yml).
 * Mỗi phòng: tên + ảnh + các chấm. Bấm lên ảnh để thêm chấm, kéo chấm để dời,
 * bấm chấm để sửa (nhóm sản phẩm, dòng giá, tên, mô tả). GIÁ KHÔNG NHẬP Ở ĐÂY:
 * site tự lấy từ nhom.yml theo nhóm + dòng giá đã chọn.
 * Lưu = nháp; "Đăng lên web" mới commit (giống các editor khác).
 */
import { getFile, putFile } from '../github.js';
import { imageSlot, attachImage, uploadPendingImages } from '../lib/imagefield.js';

const FILE = 'src/data/anh-bam.yml';
const NHOM_FILE = 'src/data/nhom.yml';
const BODY = 'editor-anh-bam-body';
const FOOTER = 'editor-anh-bam-footer';
const MAX_DOTS = 8;
const SO = ['ngang', 'cao', 'sl', 'khac']; // trường số của chấm, bỏ trống thì không ghi ra file

const yaml = () => window.jsyaml;
const escVal = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escTxt = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const vnd = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
const clamp = (v) => Math.max(1, Math.min(99, Math.round(v * 10) / 10));

export async function init({ token, showToast, setLoading }) {
  const body = document.getElementById(BODY);
  const footer = document.getElementById(FOOTER);
  body.innerHTML = '<div class="editor-loading"><div class="spinner"></div><span>Đang tải…</span></div>';
  footer.hidden = true;

  let obj, nhom;
  try {
    const [a, b] = await Promise.all([getFile(token, FILE), getFile(token, NHOM_FILE)]);
    obj = yaml().load(a.yamlString) || {};
    nhom = (yaml().load(b.yamlString) || {}).nhom || [];
  } catch (e) {
    body.innerHTML = `<div class="editor-error">Không tải được dữ liệu: ${escTxt(e.message)}</div>`;
    return;
  }

  /** Trạng thái đang sửa. sel[i] = chấm đang chọn của phòng i (-1 = chưa chọn). */
  const rooms = (obj.phong || []).map((p) => ({ ten: p.ten || '', anh: p.anh || '', alt: p.alt || '', cham: (p.cham || []).map((c) => ({ ...c })) }));
  const sel = rooms.map(() => -1);
  let dirty = false;
  const markDirty = () => { dirty = true; saveBtn.disabled = false; window.__adminSetDirty?.(true); };

  const nhomOpts = (cur) => nhom.map((n) => `<option value="${escVal(n.slug)}"${n.slug === cur ? ' selected' : ''}>${escTxt(n.ten)}</option>`).join('');
  const loaiOpts = (slug, cur) => {
    const n = nhom.find((x) => x.slug === slug);
    return (n?.gia || []).map((g, i) => `<option value="${i}"${i === (cur ?? 0) ? ' selected' : ''}>${escTxt(g.loai)} · từ ${vnd(g.tu)}/${escTxt(g.donVi)}</option>`).join('');
  };

  /** Ô kích thước ví dụ, tuỳ đơn vị của dòng giá. Web tự nhân với giá ra dòng "Thử tính". */
  function thuTinhHtml(c, i) {
    const dv = nhom.find((x) => x.slug === c.nhom)?.gia?.[c.loai ?? 0]?.donVi;
    const o = (f, nhan) => `<div class="form-row"><label class="form-label" for="ab-${f}-${i}">${nhan}</label>
          <input class="form-input" id="ab-${f}-${i}" data-d="${f}" type="number" min="0" step="${f === 'sl' ? 1 : 0.1}" value="${escVal(c[f])}" autocomplete="off" /></div>`;
    if (dv === 'm²') return o('ngang', 'Thử tính: ngang (mét)') + o('cao', 'Thử tính: cao (mét)');
    if (dv === 'mét dài') return o('ngang', 'Thử tính: dài (mét)');
    if (dv === 'cái') return o('sl', 'Thử tính: số cái (từ 2 trở lên mới hiện)');
    return '';
  }

  function roomHtml(r, i) {
    const k = sel[i];
    const c = k >= 0 ? r.cham[k] : null;
    return `
    <div class="form-card ab-room" data-room="${i}">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;">
        <p class="form-card-title" style="margin:0;">Phòng ${i + 1}</p>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-ghost btn-sm" data-act="up"${i === 0 ? ' disabled' : ''}>↑ Lên</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="down"${i === rooms.length - 1 ? ' disabled' : ''}>↓ Xuống</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="del-room">Xoá phòng</button>
        </div>
      </div>
      <div class="form-row">
        <label class="form-label" for="ab-ten-${i}">Tên phòng (hiện trên nút chọn)</label>
        <input class="form-input" id="ab-ten-${i}" data-f="ten" type="text" value="${escVal(r.ten)}" autocomplete="off" />
      </div>
      ${imageSlot('anh', r.anh, 'Ảnh phòng (nên chụp ngang, thấy rõ từng món)')}
      <div class="form-row">
        <label class="form-label" for="ab-alt-${i}">Mô tả ảnh (cho Google và người dùng trình đọc màn hình)</label>
        <input class="form-input" id="ab-alt-${i}" data-f="alt" type="text" value="${escVal(r.alt)}" autocomplete="off" />
      </div>
      <p class="form-hint"><strong>Bấm lên ảnh</strong> để thêm chấm · <strong>kéo chấm</strong> để dời · <strong>bấm chấm</strong> để sửa. Mỗi phòng nên 3 đến 5 chấm, tối đa ${MAX_DOTS}. Ảnh cần nền trong suốt vì trên web không có khung nền.</p>
      <div class="ab-stage" data-stage>
        <img alt="" draggable="false" />
        ${r.cham.map((d, j) => `<button type="button" class="ab-dot${j === k ? ' on' : ''}" data-dot="${j}" style="left:${d.x}%;top:${d.y}%" aria-label="Chấm ${j + 1}">${j + 1}</button>`).join('')}
        <span class="ab-empty" hidden>Chưa có ảnh. Chọn ảnh ở trên trước.</span>
      </div>
      ${c ? `
      <div class="form-card" style="background:var(--bone-dark,#f1ebe0);margin-top:12px;">
        <p class="form-card-title">Chấm ${k + 1}</p>
        <div class="form-row"><label class="form-label" for="ab-nhom-${i}">Thuộc nhóm sản phẩm</label>
          <select class="form-input" id="ab-nhom-${i}" data-d="nhom">${nhomOpts(c.nhom)}</select></div>
        <div class="form-row"><label class="form-label" for="ab-loai-${i}">Dòng giá (giá tự lấy từ bảng giá chung)</label>
          <select class="form-input" id="ab-loai-${i}" data-d="loai">${loaiOpts(c.nhom, c.loai)}</select></div>
        <div class="form-row"><label class="form-label" for="ab-dten-${i}">Tên hiện ra (để trống = lấy tên dòng giá)</label>
          <input class="form-input" id="ab-dten-${i}" data-d="ten" type="text" value="${escVal(c.ten)}" autocomplete="off" /></div>
        <div class="form-row"><label class="form-label" for="ab-mota-${i}">Mô tả một câu (chỉ nói điều thấy trong ảnh)</label>
          <textarea class="form-input form-textarea" id="ab-mota-${i}" data-d="moTa" rows="2" autocomplete="off">${escTxt(c.moTa)}</textarea></div>
        <div class="form-row"><label class="form-label" for="ab-lambang-${i}">Làm bằng (vật liệu ứng với dòng giá đã chọn)</label>
          <input class="form-input" id="ab-lambang-${i}" data-d="lamBang" type="text" value="${escVal(c.lamBang)}" autocomplete="off" /></div>
        ${thuTinhHtml(c, i)}
        <div class="form-row"><label class="form-label" for="ab-khac-${i}">Đổi sang (giá tự lấy từ bảng giá chung)</label>
          <select class="form-input" id="ab-khac-${i}" data-d="khac"><option value="">Không hiện</option>${loaiOpts(c.nhom, c.khac ?? -1)}</select></div>
        <div class="form-row"><label class="form-label" for="ab-luuy-${i}">Lưu ý (một đến hai câu ngắn)</label>
          <textarea class="form-input form-textarea" id="ab-luuy-${i}" data-d="luuY" rows="2" autocomplete="off">${escTxt(c.luuY)}</textarea></div>
        <button type="button" class="btn btn-ghost btn-sm" data-act="del-dot">Xoá chấm này</button>
      </div>` : (r.cham.length ? '<p class="form-hint" style="margin-top:10px;">Bấm một chấm để sửa.</p>' : '')}
    </div>`;
  }

  function render() {
    // Giữ ảnh đang chờ tải lên qua các lần vẽ lại.
    const pend = [...body.querySelectorAll('.ab-room')].map((el) => { const s = el.querySelector('.img-slot'); return s ? { p: s.__pending, src: s.querySelector('.img-preview img')?.getAttribute('src') } : null; });
    body.innerHTML = `
      <div class="form-card">
        <p class="form-card-title">Ảnh bấm được (trang chủ)</p>
        <p class="form-hint">Khách chọn phòng rồi chạm chấm tròn để xem món đó là gì và giá từ bao nhiêu. Giá không nhập ở đây: mỗi chấm chọn một dòng trong bảng giá chung, đổi giá ở bảng giá là mọi chấm đổi theo.</p>
        <div class="form-row"><label class="form-label" for="ab-heading">Tiêu đề khối</label>
          <input class="form-input" id="ab-heading" type="text" value="${escVal(obj.heading)}" autocomplete="off" />
          <p class="form-hint">Dùng &lt;em&gt;…&lt;/em&gt; cho chữ nghiêng nhấn mạnh.</p></div>
        <div class="form-row"><label class="form-label" for="ab-desc">Câu dẫn</label>
          <textarea class="form-input form-textarea" id="ab-desc" rows="2" autocomplete="off">${escTxt(obj.desc)}</textarea></div>
      </div>
      ${rooms.map(roomHtml).join('')}
      <button type="button" class="btn btn-ghost" id="ab-add-room">+ Thêm phòng</button>`;
    body.querySelectorAll('.ab-room').forEach((el, i) => wireRoom(el, i, pend[i]));
    body.querySelector('#ab-heading').addEventListener('input', (e) => { obj.heading = e.target.value; markDirty(); });
    body.querySelector('#ab-desc').addEventListener('input', (e) => { obj.desc = e.target.value; markDirty(); });
    body.querySelector('#ab-add-room').addEventListener('click', () => { rooms.push({ ten: '', anh: '', alt: '', cham: [] }); sel.push(-1); markDirty(); render(); });
  }

  function wireRoom(el, i, kept) {
    const r = rooms[i];
    const slot = el.querySelector('.img-slot');
    const stage = el.querySelector('[data-stage]');
    const img = stage.querySelector('img');
    const empty = stage.querySelector('.ab-empty');
    const syncImg = () => {
      const src = slot.querySelector('.img-preview img')?.getAttribute('src') || '';
      if (src) { img.src = src; img.hidden = false; empty.hidden = true; } else { img.removeAttribute('src'); img.hidden = true; empty.hidden = false; }
    };
    attachImage(slot, () => { r.anh = slot.querySelector('input[data-photo]').value; markDirty(); syncImg(); });
    if (kept?.p) { // ảnh mới chọn nhưng chưa tải lên: gắn lại sau khi vẽ lại
      slot.__pending = kept.p;
      slot.querySelector('.img-preview').innerHTML = `<img src="${kept.src}" alt="" />`;
      slot.querySelector('.img-status').textContent = '✓ ảnh mới · tải lên khi Lưu';
    }
    syncImg();

    el.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('input', () => { r[inp.dataset.f] = inp.value; markDirty(); }));
    el.querySelectorAll('[data-d]').forEach((inp) => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
      const c = r.cham[sel[i]]; if (!c) return;
      const f = inp.dataset.d;
      if (f === 'loai') { c.loai = Number(inp.value); markDirty(); render(); return; } // đơn vị có thể đổi: vẽ lại ô thử tính
      else if (SO.includes(f)) { if (inp.value === '') delete c[f]; else c[f] = Number(inp.value); }
      else if (f === 'nhom') { c.nhom = inp.value; c.loai = 0; delete c.khac; markDirty(); render(); return; }
      else c[f] = inp.value;
      markDirty();
    }));

    el.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.act;
      if (a === 'del-dot') { r.cham.splice(sel[i], 1); sel[i] = -1; }
      else if (a === 'del-room') { rooms.splice(i, 1); sel.splice(i, 1); }
      else { const j = a === 'up' ? i - 1 : i + 1; [rooms[i], rooms[j]] = [rooms[j], rooms[i]]; [sel[i], sel[j]] = [sel[j], sel[i]]; }
      markDirty(); render();
    }));

    // Bấm lên ảnh = thêm chấm. Kéo chấm = dời. Bấm chấm = chọn.
    const pct = (e) => { const b = img.getBoundingClientRect(); return { x: clamp(((e.clientX - b.left) / b.width) * 100), y: clamp(((e.clientY - b.top) / b.height) * 100) }; };
    img.addEventListener('click', (e) => {
      if (!img.getAttribute('src')) return;
      if (r.cham.length >= MAX_DOTS) { showToast(`Mỗi phòng tối đa ${MAX_DOTS} chấm.`, 'info', 2500); return; }
      const p = pct(e);
      r.cham.push({ x: p.x, y: p.y, nhom: nhom[0]?.slug || '', loai: 0, ten: '', moTa: '' });
      sel[i] = r.cham.length - 1; markDirty(); render();
    });
    stage.querySelectorAll('[data-dot]').forEach((dot) => {
      const j = Number(dot.dataset.dot);
      let moved = false, down = false;
      dot.addEventListener('pointerdown', (e) => { down = true; moved = false; dot.setPointerCapture(e.pointerId); e.preventDefault(); });
      dot.addEventListener('pointermove', (e) => {
        if (!down) return;
        moved = true;
        const p = pct(e); r.cham[j].x = p.x; r.cham[j].y = p.y;
        dot.style.left = p.x + '%'; dot.style.top = p.y + '%';
      });
      dot.addEventListener('pointerup', () => {
        if (!down) return; down = false;
        if (moved) markDirty();
        if (sel[i] !== j) { sel[i] = j; render(); }
      });
      // Bàn phím: Enter/Space chọn, mũi tên dời 1%.
      dot.addEventListener('keydown', (e) => {
        const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (step) { e.preventDefault(); r.cham[j].x = clamp(r.cham[j].x + step[0]); r.cham[j].y = clamp(r.cham[j].y + step[1]); dot.style.left = r.cham[j].x + '%'; dot.style.top = r.cham[j].y + '%'; markDirty(); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel[i] = j; render(); }
      });
    });
  }

  const now = new Date();
  const p2 = (n) => String(n).padStart(2, '0');
  const defaultMsg = `quan-tri: cập nhật ảnh bấm được — ${p2(now.getHours())}:${p2(now.getMinutes())} ${p2(now.getDate())}/${p2(now.getMonth() + 1)}`;
  footer.innerHTML = `
    <input class="form-input" id="commit-msg-anh-bam" value="${escVal(defaultMsg)}" style="flex:1;font-size:13px;" placeholder="Commit message…" />
    <button class="btn btn-primary" id="save-anh-bam" disabled>💾 Lưu &amp; cập nhật</button>`;
  footer.hidden = false;
  const saveBtn = footer.querySelector('#save-anh-bam');
  window.__adminSetDirty?.(false);
  window.__adminSaveFn = () => { if (!saveBtn.disabled) saveBtn.click(); };
  render();

  /** Kiểm tra trước khi lưu: trả câu báo lỗi hoặc ''. */
  function problem() {
    for (let i = 0; i < rooms.length; i++) {
      const r = rooms[i], n = `Phòng ${i + 1}`;
      const slot = body.querySelectorAll('.ab-room')[i]?.querySelector('.img-slot');
      if (!r.ten.trim()) return `${n}: chưa có tên phòng.`;
      if (!r.anh && !slot?.__pending) return `${n} (${r.ten}): chưa có ảnh.`;
      if (!r.alt.trim()) return `${n} (${r.ten}): chưa có mô tả ảnh.`;
      if (!r.cham.length) return `${n} (${r.ten}): chưa có chấm nào.`;
      if (r.cham.some((c) => !nhom.some((x) => x.slug === c.nhom))) return `${n} (${r.ten}): có chấm chưa chọn nhóm sản phẩm.`;
    }
    return '';
  }

  saveBtn.addEventListener('click', async () => {
    const err = problem();
    if (err) { showToast(`❌ ${escTxt(err)}`, 'error'); return; }
    setLoading(true);
    saveBtn.disabled = true;
    try {
      const msg = footer.querySelector('#commit-msg-anh-bam').value.trim() || defaultMsg;
      await uploadPendingImages({ token, scope: body, area: 'anh-bam', msg, onStatus: (s) => showToast(s, 'info', 2500) });
      body.querySelectorAll('.ab-room').forEach((el, i) => { rooms[i].anh = el.querySelector('input[data-photo]').value; });
      const { sha: freshSha } = await getFile(token, FILE);
      const out = {
        ...obj,
        heading: (obj.heading || '').trim(),
        desc: (obj.desc || '').trim(),
        phong: rooms.map((r) => ({
          ten: r.ten.trim(), anh: r.anh, alt: r.alt.trim(),
          cham: r.cham.map((c) => ({ x: c.x, y: c.y, nhom: c.nhom, loai: c.loai ?? 0, ten: (c.ten || '').trim(), moTa: (c.moTa || '').trim(),
            ...(c.lamBang?.trim() ? { lamBang: c.lamBang.trim() } : {}),
            ...Object.fromEntries(SO.filter((f) => Number.isFinite(c[f])).map((f) => [f, c[f]])),
            ...(c.luuY?.trim() ? { luuY: c.luuY.trim() } : {}) })),
        })),
      };
      const newYaml = yaml().dump(out, { lineWidth: -1, noRefs: true, quotingType: '"' });
      const { commitUrl } = await putFile(token, FILE, newYaml, freshSha, msg);
      showToast(`✅ Đã lưu! Website sẽ cập nhật trong ~1 phút. <a href="${commitUrl}" target="_blank">Xem commit →</a>`, 'success');
      dirty = false;
      window.__adminSetDirty?.(false);
    } catch (e) {
      const m = e.message === 'FILE_CONFLICT' ? 'File đã được cập nhật bởi người khác. Tải lại trang và thử lại.' : `Không thể lưu: ${escTxt(e.message)}`;
      showToast(`❌ ${m}`, 'error');
      saveBtn.disabled = false;
    } finally {
      setLoading(false);
    }
  });
}
