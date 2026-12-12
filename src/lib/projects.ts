import { getCollection } from 'astro:content';

/**
 * Dự án đang hiện trên web. Dự án có `hidden: true` vẫn giữ nguyên file nội dung nhưng
 * không build trang riêng (URL trả 404), không vào danh sách, sitemap hay tìm kiếm.
 * Mọi trang cần danh sách dự án phải gọi hàm này thay vì `getCollection('projects')`.
 */
export const getVisibleProjects = () =>
  getCollection('projects', ({ data }) => !data.hidden);
