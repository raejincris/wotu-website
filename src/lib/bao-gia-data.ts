/**
 * Ghép dữ liệu cho báo giá nhanh LÚC BUILD: bao-gia-nhanh.yml + giá công bố (nhom.yml) + công trình thật (trang-chu.yml).
 * Sai mã món, mã phòng thì dừng build ngay, để lỗi gõ trong Admin không lên web thành bảng giá thiếu dòng.
 */
import raw from '../data/bao-gia-nhanh.yml';
import home from '../data/trang-chu.yml';
import { nhomList, phongData, tenCau } from './danh-muc';
import type { DuLieu } from './bao-gia-nhanh';

const R = raw as any;
const giaTheo = (theo: string | undefined, gia: number): number => {
  if (!theo) return gia;
  const [slug, loai] = theo.split('|').map((s) => s.trim());
  const g = nhomList.find((n) => n.slug === slug)?.gia.find((x) => x.loai === loai);
  if (!g) console.warn(`[bao-gia-nhanh] không thấy "${theo}" trong nhom.yml, dùng ${gia}`);
  return g?.tu ?? gia;
};
const ma = (s: string) => s.split('|')[0].trim();

export const baoGia: DuLieu = {
  vatLieu: R.vatLieu,
  nha: R.nha,
  phong: R.phong.map((p: any) => {
    const t = phongData.ds.find((x) => x.slug === p.thuong);
    return { k: p.k, ten: p.ten, dai: p.dai, mon: p.mon ?? [], them: p.them ?? [], thuong: t && [t.tu, t.den] };
  }),
  mon: R.mon.map((m: any) => ({ ...m, chon: m.chon.map(({ theo, ...c }: any) => ({ ...c, k: String(c.k), gia: giaTheo(theo, c.gia) })) })),
  congTrinh: (home.congTrinh.ds as any[]).filter((c) => typeof c.giaSo === 'number' && c.gia).map((c) => ({ id: c.id, ten: c.ten, gia: tenCau(c.gia), so: c.giaSo * 1e6 })),
};
export const noiDung = { h1: R.h1 as string, lead: R.lead as string, luuY: R.luuY as string, hoi: R.hoi as { q: string; a: string }[] };

const mon = new Set(baoGia.mon.map((m) => m.k)), phong = new Set(baoGia.phong.map((p) => p.k));
for (const p of baoGia.phong) for (const x of [...p.mon, ...p.them]) if (!mon.has(ma(x))) throw new Error(`bao-gia-nhanh.yml: phòng "${p.k}" gọi món không có: "${x}"`);
for (const n of baoGia.nha) for (const k of n.phong) if (!phong.has(k)) throw new Error(`bao-gia-nhanh.yml: "${n.k}" gọi phòng không có: "${k}"`);
