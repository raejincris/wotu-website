/** Ghép ảnh phối màu để khách lưu hoặc gửi người nhà: căn phòng đang xem, tên và mã từng màu, logo, địa chỉ trang. Dọc 1080 × 1350, vừa màn Zalo. */
export interface MauAnh { phan: string; ten: string; ma: string; hex: string; van?: string; }
const anh = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
/** Logo SVG không ghi kích thước: Firefox cần có thì mới vẽ được vào canvas. */
async function logo(toi: boolean) { try { const r = await fetch(toi ? '/logo-light.svg' : '/logo.svg'); if (!r.ok) return null; const s = (await r.text()).replace(/<svg\b[^>]*>/, (t) => t.replace(/\s(width|height)="[^"]*"/g, '').replace('<svg', '<svg width="562" height="230"')); return await anh(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`); } catch { return null; } }

export async function veAnh({ hinh, gan, tieuDe, mau, toi, dienThoai }: { hinh: (w: number, h: number) => HTMLCanvasElement; gan: boolean; tieuDe: string; mau: MauAnh[]; toi: boolean; dienThoai: string }): Promise<Blob> {
  const W = 1080, H = 1350, F = "'Be Vietnam Pro', system-ui, sans-serif", c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!, chu = toi ? '#FBF7F0' : '#2A2520', nhat = toi ? '#D3C9BC' : '#524A43';
  const [lg, ...van] = await Promise.all([logo(toi), ...mau.map((m) => (m.van ? anh(`/bep3d/van/nho/${m.van}.webp`) : null)), document.fonts?.load(`600 30px ${F}`, 'Phối màu').catch(() => null), document.fonts?.load(`400 30px ${F}`, 'Phối màu').catch(() => null)]) as (HTMLImageElement | null)[];
  const g = x.createRadialGradient(W / 2, 480, 60, W / 2, 520, 900); if (toi) { g.addColorStop(0, '#3a312a'); g.addColorStop(1, '#1B1714'); } else { g.addColorStop(0, '#fffdf9'); g.addColorStop(1, '#F1E7D6'); } x.fillStyle = g; x.fillRect(0, 0, W, H);
  // Nhìn gần thì hình kín khung: cho vào ô bo góc. Nhìn toàn cảnh thì để căn phòng nằm thẳng trên nền.
  if (gan) { x.save(); x.beginPath(); x.roundRect(40, 152, W - 80, 872, 32); x.fillStyle = toi ? '#241d18' : '#F6EFE2'; x.fill(); x.clip(); x.drawImage(hinh(W - 80, 872), 40, 152); x.restore(); } else x.drawImage(hinh(W, 960), 0, 96);
  if (lg) x.drawImage(lg, 60, 52, 176, 72);
  x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillStyle = chu; x.font = `600 34px ${F}`; x.fillText(tieuDe, W - 60, 90);
  // bốn màu, hai cột
  const vua = (s: string, w: number) => { if (x.measureText(s).width <= w) return s; while (s && x.measureText(`${s}…`).width > w) s = s.slice(0, -1); return `${s}…`; };
  x.textAlign = 'left';
  mau.forEach((m, i) => {
    const a = 60 + (i % 2) * 490, b = 1062 + (i >> 1) * 116, s = 92; x.save(); x.beginPath(); x.roundRect(a, b, s, s, 20); x.fillStyle = m.hex; x.fill(); x.clip(); const v = van[i]; if (v) x.drawImage(v, a, b, s, s); x.restore();
    x.beginPath(); x.roundRect(a + 0.5, b + 0.5, s - 1, s - 1, 20); x.lineWidth = 1.5; x.strokeStyle = toi ? 'rgba(251,247,240,.28)' : 'rgba(42,37,32,.18)'; x.stroke();
    x.fillStyle = nhat; x.font = `400 24px ${F}`; x.fillText(vua(`${m.phan}, ${m.ma}`, 370), a + s + 20, b + 27); x.fillStyle = chu; x.font = `600 30px ${F}`; x.fillText(vua(m.ten, 370), a + s + 20, b + 65);
  });
  x.fillStyle = nhat; x.font = `400 24px ${F}`; x.fillText('wotu.vn', 60, 1310); x.textAlign = 'right'; x.fillText(dienThoai, W - 60, 1310);
  return new Promise((ok, hong) => c.toBlob((b) => (b ? ok(b) : hong(new Error('không tạo được ảnh'))), 'image/jpeg', 0.9));
}
