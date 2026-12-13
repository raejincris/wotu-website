import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    name: z.string(),
    metaTitle: z.string().optional(),   // <title> cho Google; bỏ trống → `${name} · WOTU`
    id: z.string(),
    loc: z.string(),
    cat: z.string(),
    year: z.number().optional(),
    tone: z.enum(['warm', 'deep', 'light', 'dark']).default('warm'),
    ratio: z.string().default('4/5'),
    order: z.number().default(0),
    hidden: z.boolean().default(false), // true = ẩn khỏi web, xem src/lib/projects.ts
    duration: z.string().optional(),    // thời gian thi công, VD "1 tháng"
    cost: z.string().optional(),        // VD "khoảng 285 triệu"; chỉ ghi số anh Cris đã cho công bố
    // Cặp ảnh cùng góc (bản 3D / ảnh thật, lúc lắp / lúc bàn giao) → CompareImages.astro
    compare: z.object({
      heading: z.string(),
      pairs: z.array(z.object({
        items: z.array(z.object({ src: z.string(), label: z.string(), alt: z.string() })).length(2),
        note: z.string().optional(),
        ratio: z.string().optional(),
      })),
    }).optional(),
    excerpt: z.string().optional(),
    photo: z.string().optional(),       // Unsplash ID for card cover
    photoDetail: z.string().optional(), // Unsplash ID for detail-page hero
    photoAlt: z.string().optional(),
    // Thư viện ảnh công trình (Unsplash ID hoặc local /uploads/...). Mở lightbox.
    gallery: z
      .array(z.object({ src: z.string(), alt: z.string().optional() }))
      .default([]),
  }),
});

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    metaTitle: z.string().optional(),   // <title> cho Google (≤65 ký tự); bỏ trống → `${title} · WOTU`
    date: z.coerce.date(),
    excerpt: z.string().optional(),
    // Phân loại bài (1 category) + tags (nhiều) — dùng cho filter + internal
    // linking. Mặc định "Ghi chép" để bài cũ không cần sửa frontmatter.
    category: z.string().default('Ghi chép'),
    tags: z.array(z.string()).default([]),
    tone: z.enum(['warm', 'deep', 'light', 'dark']).default('warm'),
    photo: z.string().optional(),
    photoAlt: z.string().optional(),
  }),
});

// Mẫu sản phẩm: mỗi file là MỘT món thật đã lắp tại một công trình (/san-pham/<nhom>/).
// Ảnh, nhóm, công trình là bắt buộc: thiếu thì build lỗi, nên không thể đăng mẫu không ảnh.
const mau = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/mau' }),
  schema: z.object({
    ten: z.string(),
    nhom: z.string(),                          // slug trong src/data/nhom.yml
    anh: z.string().startsWith('/uploads/'),
    alt: z.string(),
    congTrinh: z.string().optional(),          // id trong src/content/projects; bỏ trống khi nhà đó chưa có bài riêng
    congTrinhTen: z.string(),
    kichThuoc: z.string().optional(),
    vatLieu: z.string().optional(),            // chỉ điền khi có trong báo giá thật
    moTa: z.string(),
    order: z.number().default(0),
    hidden: z.boolean().default(false),
  }),
});

export const collections = { projects, blog, mau };
