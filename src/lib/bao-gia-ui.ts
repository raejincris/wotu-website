/** Phần bấm, gõ, lưu, chia sẻ, in của báo giá nhanh. Tính toán và dựng HTML nằm ở bao-gia-nhanh.ts. */
import * as B from './bao-gia-nhanh';
import { reduced } from './home-motion';
import { toast } from './toast';

const KHO = 'wotu-bao-gia';
type Truong = 'a' | 'b' | 'n';

export function batBaoGia() {
  const root = document.querySelector<HTMLElement>('[data-bang]');
  if (!root) return;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const D = JSON.parse($('[data-bg-data]').textContent!) as B.DuLieu;
  const cac = $('[data-bg-cac]'), nsEl = $<HTMLInputElement>('[data-bg-ns]'), hoan = $('[data-act="hoan"]');
  const mon = (d: B.Dong) => B.timMon(D, d.m)!;
  const soTrieu = (n: number) => B.so(Math.round(n / 1e5) / 10);
  const cuon = (el: Element | null, block: ScrollLogicalPosition) => el?.scrollIntoView({ block, behavior: reduced ? 'auto' : 'smooth' });
  let t = B.macDinh(D), truoc: string | null = null, daGui = false, daDoi = false;

  const tuHash = () => {
    const m = location.hash.match(/^#b=(.+)$/);
    try { return m ? B.moGoi(D, decodeURIComponent(m[1])) : null; } catch { return null; }
  };
  const docKho = () => { try { const s = localStorage.getItem(KHO); return s ? B.moGoi(D, s) : null; } catch { return null; } };
  const link = () => `${location.origin}${location.pathname}#b=${B.dongGoi(t)}`;

  /* Con số lớn đếm dần; bấm liên tiếp thì đếm tiếp từ số đang hiện. */
  const tongEl = $('[data-bg-tong]');
  let hien = B.tong(D, t), raf = 0;
  const dem = (to: number) => {
    cancelAnimationFrame(raf);
    const viet = (n: number) => { hien = n; tongEl.textContent = soTrieu(n); };
    if (reduced || document.hidden) return viet(to);
    const tu = hien;
    let t0 = 0;
    const buoc = (x: number) => {
      t0 ||= x;
      const k = 1 - Math.pow(1 - Math.min(1, (x - t0) / 450), 4);
      viet(k >= 1 ? to : tu + (to - tu) * k);
      if (k < 1) raf = requestAnimationFrame(buoc);
    };
    raf = requestAnimationFrame(buoc);
  };

  const guiForm = (im: boolean) => document.dispatchEvent(new CustomEvent('wotu:quote', {
    detail: { topic: B.bangChu(D, t, link()), view: `bảng báo giá ${t.phong.length} phòng, từ ${B.trieu(B.tong(D, t))}`, im },
  }));

  /** Ô ngân sách: vượt thì gợi ý cách giảm, dư thì gợi ý mức vật liệu còn đủ tiền. */
  const veGoi = (T: number) => {
    const el = $('[data-bg-goi]');
    el.hidden = !t.ns || !t.phong.length;
    if (el.hidden) return;
    const con = t.ns * 1e6 - T;
    if (con >= 0) {
      const len = D.vatLieu.map((v) => ({ v, x: B.tongTheoMuc(D, t, v.k) }))
        .filter((z) => z.x > T && z.x <= t.ns * 1e6).sort((a, b) => b.x - a.x)[0];
      el.innerHTML = `<p>${con < 1e5 ? 'Vừa đúng ngân sách.' : `Còn dư ${B.trieu(con)}.`}${len ? ' Vẫn đủ để đổi lên:' : ''}</p>${len ? `<div class="bg-goi"><button type="button" data-act="muc" data-k="${len.v.k}"><span>${len.v.ten} cho cả nhà</span><b>+${B.trieu(len.x - T)}</b></button></div>` : ''}`;
      return;
    }
    const ds = B.goiY(D, t);
    el.innerHTML = `<p>Đang vượt ${B.trieu(-con)}.${ds.length ? ' Bấm để giảm:' : ' Bạn thử bớt phòng hoặc giảm kích thước.'}</p><div class="bg-goi">${ds.map((g) => `<button type="button" data-act="goi" data-p="${g.p}" data-d="${g.d}"${g.c ? ` data-c="${g.c}"` : ''}><span>${g.ten}</span><b>−${B.trieu(g.bot)}</b></button>`).join('')}</div>`;
  };

  let doc = 0;
  /** Cập nhật mọi con số, không dựng lại ô nhập (khách đang gõ không bị mất con trỏ). */
  const capNhat = () => {
    const T = B.tong(D, t), muc = B.dangMuc(D, t);
    cac.querySelectorAll<HTMLElement>('.bg-mon').forEach((li) => {
      const d = t.phong[Number(li.dataset.p)].ds[Number(li.dataset.d)], m = mon(d);
      if (m.tinh !== 'mau') li.querySelector('[data-tien]')!.textContent = B.trieu(B.tien(D, d));
      li.querySelector('[data-kt]')!.textContent = B.donGia(m, d);
    });
    cac.querySelectorAll<HTMLElement>('.bg-phong').forEach((el) => {
      el.querySelector('[data-ptien]')!.textContent = B.trieu(B.tienPhong(D, t.phong[Number(el.dataset.p)]));
    });
    root.querySelectorAll<HTMLElement>('[data-act="nha"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === t.nha)));
    root.querySelectorAll<HTMLElement>('.bg-muc [data-act="muc"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === muc)));
    root.querySelectorAll<HTMLElement>('[data-bg-muc]').forEach((b) => { b.textContent = soTrieu(B.tongTheoMuc(D, t, b.dataset.bgMuc!)); });
    $('[data-bg-dem]').textContent = String(t.phong.length);
    $('[data-bg-tong2]').textContent = B.trieu(T);
    $('[data-bg-tt]').innerHTML = B.htmlTomTat(D, t) || '<li><span>Chưa chọn phòng nào</span></li>';
    const g = B.gan(D, T), ganEl = $('[data-bg-gan]'), a = ganEl.querySelector('a')!;
    ganEl.hidden = T < 4e7; // dưới 40 triệu là vài món lẻ, so với cả căn nhà thì vô nghĩa
    a.href = `/studio/projects/${g.id}/`;
    a.textContent = g.ten;
    $('[data-bg-gan-gia]').textContent = `, ${g.gia}.`;
    veGoi(T);
    dem(T);
    clearTimeout(doc);
    doc = window.setTimeout(() => { $('[data-bg-doc]').textContent = `Tạm tính từ ${B.trieu(T)} cho ${t.phong.length} phòng.`; }, 700);
  };

  const dungLai = () => {
    const id = (document.activeElement as HTMLElement | null)?.dataset?.id;
    cac.innerHTML = B.htmlCacPhong(D, t);
    if (id) {
      (cac.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)
        ?? cac.querySelector<HTMLElement>(`[data-id="${CSS.escape(id.split('-')[0])}-s"]`))?.focus({ preventScroll: true });
    }
    nsEl.value = t.ns ? String(t.ns) : '';
    capNhat();
  };
  /** Khách vừa sửa: lưu trên máy, gỡ đường dẫn chia sẻ đã cũ, cập nhật bảng đã kèm vào form. */
  const daSua = () => {
    daDoi = true;
    try { localStorage.setItem(KHO, B.dongGoi(t)); } catch { /* chế độ riêng tư: không lưu, vẫn dùng được */ }
    if (location.hash.startsWith('#b=')) history.replaceState(null, '', location.pathname + location.search);
    if (daGui) guiForm(true);
  };
  const nho = () => { truoc = B.dongGoi(t); hoan.hidden = false; };
  const xong = () => { dungLai(); daSua(); };
  const apMuc = (k: string) => t.phong.forEach((p) => p.ds.forEach((d) => { d.c = B.chonTheoMuc(mon(d), d.c, k); }));

  type Nut = { b: HTMLElement; k: string; p: number; d: number };
  const viec: Record<string, (x: Nut) => void | Promise<void>> = {
    nha({ k }) {
      nho();
      const muc = B.dangMuc(D, t), ns = t.ns;
      t = { ...B.macDinh(D, k), ns };
      if (muc) apMuc(muc);
      xong();
    },
    muc({ k }) { nho(); apMuc(k); xong(); },
    them({ b, p }) {
      const ds = t.phong[p].ds;
      if (ds.length >= B.GIOI_HAN.dong) return;
      ds.push(B.dongMoi(D, b.dataset.ma!, ds.find((y) => mon(y).chung)?.a));
      xong();
      cac.querySelector<HTMLElement>(`.bg-mon[data-p="${p}"][data-d="${ds.length - 1}"] :is(select, input, button)`)?.focus({ preventScroll: true });
    },
    bo({ p, d }) { nho(); t.phong[p].ds.splice(d, 1); xong(); },
    'bo-phong'({ p }) { nho(); t.phong.splice(p, 1); t.nha = ''; xong(); hoan.focus({ preventScroll: true }); },
    'them-phong'({ k }) {
      if (t.phong.length >= B.GIOI_HAN.phong) { toast(`Bảng tính tối đa ${B.GIOI_HAN.phong} phòng.`); return; }
      nho();
      t.phong.forEach((x) => { x.mo = false; });
      t.phong.push({ ...B.phongMoi(D, k), mo: true });
      t.nha = '';
      xong();
      const s = cac.querySelector<HTMLElement>('.bg-phong:last-child summary');
      s?.focus({ preventScroll: true });
      cuon(s, 'center');
    },
    goi({ b, p, d }) {
      nho();
      if (b.dataset.c) t.phong[p].ds[d].c = b.dataset.c; else t.phong[p].ds.splice(d, 1);
      xong();
    },
    hoan() {
      const cu = truoc ? B.moGoi(D, truoc) : null;
      if (!cu) return;
      const mo = t.phong.map((x) => x.mo);
      t = cu;
      if (mo.length === t.phong.length) t.phong.forEach((x, i) => { x.mo = mo[i]; });
      truoc = null;
      hoan.hidden = true;
      xong();
    },
    lai() { nho(); t = B.macDinh(D); xong(); cuon(root, 'start'); },
    gui() { daGui = true; guiForm(false); cuon(document.getElementById('lien-he'), 'start'); },
    async chep() {
      try {
        await navigator.clipboard.writeText(link());
        toast('Đã chép đường dẫn. Dán vào Zalo để gửi cho người nhà.', { type: 'success' });
      } catch {
        history.replaceState(null, '', link());
        toast('Đường dẫn đã nằm trên thanh địa chỉ, bạn chép từ đó.');
      }
    },
    in() { window.print(); },
  };
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const so = (s: string) => Number(b.closest<HTMLElement>(`[data-${s}]`)?.dataset[s] ?? -1);
    void viec[b.dataset.act!]?.({ b, k: b.dataset.k ?? '', p: so('p'), d: so('d') });
  });

  // Khách đã sửa bảng rồi bấm nút Báo giá ở menu hay thanh dưới: kèm luôn bảng, khỏi phải quay lại bấm Gửi.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#lien-he"], a[href*="#contact"], a[href*="#bao-gia"]');
    if (a && daDoi && !daGui) { daGui = true; guiForm(false); }
  });

  const dongCua = (el: HTMLElement) =>
    t.phong[Number(el.closest<HTMLElement>('[data-p]')!.dataset.p)].ds[Number(el.closest<HTMLElement>('[data-d]')!.dataset.d)];
  const doc1 = (s: string) => (s.trim() === '' ? NaN : Number(s.replace(',', '.')));

  root.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement, f = el.dataset.f;
    if (el === nsEl) {
      const v = Math.round(doc1(el.value));
      t.ns = v > 0 ? Math.min(5000, v) : 0;
    } else if (f === 'dai') {
      const p = t.phong[Number(el.closest<HTMLElement>('[data-p]')!.dataset.p)], v = Number(el.value);
      const khung = el.closest<HTMLElement>('.bg-phong')!;
      p.ds.forEach((d) => { if (mon(d).chung) d.a = v; });
      khung.querySelector('[data-dai]')!.textContent = `${B.so(v)}m`;
      el.style.setProperty('--p', B.phanTram(v, Number(el.min), Number(el.max)));
      khung.querySelectorAll<HTMLElement>('.bg-mon').forEach((li) => {
        if (mon(p.ds[Number(li.dataset.d)]).chung) li.querySelector<HTMLInputElement>('[data-f="a"]')!.value = String(v);
      });
    } else if (f === 'c') {
      dongCua(el).c = el.value;
    } else if (f) {
      const v = doc1(el.value), [lo, hi] = B.GIOI_HAN[f as Truong];
      if (!(v >= lo && v <= hi)) return; // đang gõ dở: giữ số cũ, rời ô thì sửa lại cho khớp (change bên dưới)
      dongCua(el)[f as Truong] = f === 'n' ? Math.round(v) : v;
    } else return;
    capNhat();
    daSua();
  });
  root.addEventListener('change', (e) => {
    const el = e.target as HTMLInputElement, f = el.dataset.f;
    if (f !== 'a' && f !== 'b' && f !== 'n') return;
    const d = dongCua(el), v = doc1(el.value), [lo, hi] = B.GIOI_HAN[f];
    if (Number.isFinite(v)) d[f] = Math.min(hi, Math.max(lo, f === 'n' ? Math.round(v) : v));
    el.value = String(d[f]);
    capNhat();
    daSua();
  });
  // `toggle` không nổi bọt nên bắt ở pha capture.
  cac.addEventListener('toggle', (e) => {
    const el = e.target as HTMLDetailsElement, p = t.phong[Number(el.dataset.p)];
    if (p) p.mo = el.open;
  }, true);

  window.addEventListener('beforeprint', () => {
    const el = $('[data-bg-in]');
    const dong = (d: B.Dong) => {
      const m = mon(d);
      return `<tr><td>${m.ten}</td><td>${B.timChon(m, d.c).ten}</td><td>${B.kichThuoc(m, d)}</td><td>${m.tinh === 'mau' ? 'Báo theo mẫu' : B.trieu(B.tien(D, d))}</td></tr>`;
    };
    el.innerHTML = `<img src="/logo.svg" alt="WOTU"><h1>Bảng báo giá nhanh</h1>
<p>Lập trên wotu.vn ngày ${new Date().toLocaleDateString('vi-VN')}. Hotline ${el.dataset.hotline}.</p>
<table><tbody>${t.phong.map((p, i) => `<tr class="p"><th colspan="3">${B.tenPhong(D, t, i)}</th><th>${B.trieu(B.tienPhong(D, p))}</th></tr>${p.ds.map(dong).join('')}`).join('')}
<tr class="t"><th colspan="3">Tổng tạm tính, từ</th><th>${B.trieu(B.tong(D, t))}</th></tr></tbody></table><p>${el.dataset.luuy}</p>`;
  });
  window.addEventListener('hashchange', () => { const m = tuHash(); if (m) { t = m; dungLai(); } });

  const mo = tuHash() ?? docKho();
  if (mo) { t = mo; dungLai(); }
  root.dataset.san = '1';
}
