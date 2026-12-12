/** Danh mục sản phẩm đóng theo kích thước: nhóm (nhom.yml) + mẫu (src/content/mau). */
import { getCollection } from 'astro:content';
import data from '../data/nhom.yml';

export interface Gia { loai: string; tu: number; donVi: string; }
export interface Nhom {
  slug: string; ten: string; tenNgan?: string; anh: string; alt: string; phong: string; moTa: string;
  h1: string; metaTitle: string; metaDesc: string; gioiThieu: string; gia: Gia[];
  uocTinh?: { kieu: 'dien-tich' | 'dai' | 'bep'; ngang: number; cao?: number };
  hoi: { q: string; a: string }[]; xemThem?: { href: string; label: string };
}

export const nhomList = (data as any).nhom as Nhom[];
export const khacList = (data as any).khac as { ten: string; tu?: number; donVi?: string; ghiChu?: string; anh?: string; alt?: string }[];
export const phongData = (data as any).phong as {
  capNhat: string;
  ds: { slug: string; ten: string; tu: number; den: number; giua: number; mau: number; anh: string; alt: string; thuongCo: string[]; lamTang: string; nhom: string[] }[];
};
export const luuYGia = (data as any).luuYGia as string;

/** 1950000 → "1.950.000đ" (không phụ thuộc ICU của máy build). */
export const vnd = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + 'đ';
export const giaTu = (n: Nhom): string => `Từ ${vnd(n.gia[0].tu)}/${n.gia[0].donVi}`;

export const getMau = async () => {
  const all = await getCollection('mau', ({ data }) => !data.hidden);
  const slugs = new Set(nhomList.map((n) => n.slug));
  for (const m of all) if (!slugs.has(m.data.nhom)) throw new Error(`Mẫu "${m.id}": nhóm "${m.data.nhom}" không có trong nhom.yml`);
  return all.sort((a, b) => a.data.order - b.data.order);
};

/** Tên nhóm khi nằm giữa câu: hạ chữ cái đầu, giữ "TV". */
export const tenCau = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);
