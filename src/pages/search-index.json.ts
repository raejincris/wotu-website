/**
 * Chỉ mục tìm sản phẩm, sinh /search-index.json lúc build: 7 nhóm + từng mẫu thật + chi phí theo phòng.
 * `kw` đã bỏ dấu để khớp không dấu. Nội dung bài viết do Pagefind lo.
 */
import type { APIRoute } from 'astro';
import { getMau, giaTu, nhomList, phongData } from '../lib/danh-muc';
import { normalizeText } from '../lib/search/normalize';
import type { SearchEntry } from '../lib/search/types';

const thumb = (src: string) => src.replace(/\.webp$/, '-640.webp');
const base = { rating: null, reviews: null, stock: false, priceNum: null };

export const GET: APIRoute = async () => {
  const out: SearchEntry[] = nhomList.map((n) => ({
    ...base, type: 'nhom', id: n.slug, title: n.ten, cat: 'Nhóm sản phẩm', catKey: n.slug, room: n.phong,
    priceText: giaTu(n), img: thumb(n.anh), url: `/san-pham/${n.slug}/`, kw: normalizeText([n.ten, n.tenNgan, n.moTa, ...n.gia.map((g) => g.loai)].join(' ')),
  }));
  for (const m of await getMau()) {
    const n = nhomList.find((x) => x.slug === m.data.nhom)!;
    out.push({
      ...base, type: 'mau', id: m.id, title: m.data.ten, cat: n.ten, catKey: n.slug, room: n.phong, priceText: m.data.congTrinhTen,
      img: thumb(m.data.anh), url: `/san-pham/${n.slug}/#mau-${m.id}`, kw: normalizeText([m.data.ten, n.ten, n.tenNgan, m.data.congTrinhTen, m.data.vatLieu, m.data.moTa].join(' ')),
    });
  }
  for (const p of phongData.ds) {
    out.push({ ...base, type: 'phong', id: p.slug, title: `Chi phí làm ${p.ten.toLowerCase()}`, cat: 'Chi phí theo phòng', catKey: 'chi-phi', room: p.slug, priceText: `${p.tu} đến ${p.den} triệu`, img: thumb(p.anh), url: `/combo/#${p.slug}`, kw: normalizeText(`chi phi gia ${p.ten} ${p.thuongCo.join(' ')}`) });
  }
  return new Response(JSON.stringify(out), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
