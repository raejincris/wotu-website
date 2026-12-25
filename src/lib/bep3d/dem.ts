/**
 * Đếm khách dùng phòng mẫu 3D, gửi về PostHog (chế độ không cookie, xem PostHog.astro).
 * CHỈ gửi phòng, màu, nút đã bấm. Không gửi thông tin khách. PostHog bị chặn thì bỏ qua, trang vẫn chạy.
 *   phong3d_mo       mở được hình 3D
 *   phong3d_mau      khách dừng lại ở một màu (chờ 1,5 giây, lướt qua thì không tính): phan, mau
 *   phong3d_phoi     bấm một bộ phối sẵn: phoi
 *   phong3d_den      bật xem buổi tối
 *   phong3d_luu_anh  tạo ảnh phối màu;  phong3d_chep_link;  phong3d_gui  đưa phối màu vào form
 * Ba sự kiện cuối kèm trọn phối màu: mau_<phần>.
 */
type Thuoc = Record<string, string | number | boolean>;
export function dem(ten: string, thuoc: Thuoc = {}): void {
  try { (window as any).posthog?.capture?.(`phong3d_${ten}`, thuoc); } catch { /* đếm hỏng không được ảnh hưởng khách */ }
}
const hen = new Map<string, ReturnType<typeof setTimeout>>();
/** Đếm sau khi khách dừng tay. Gọi lại cùng khoá thì tính lại từ đầu. */
export function demCham(khoa: string, ten: string, thuoc: Thuoc): void { clearTimeout(hen.get(khoa)); hen.set(khoa, setTimeout(() => { hen.delete(khoa); dem(ten, thuoc); }, 1500)); }
export function huyCham(): void { hen.forEach((h) => clearTimeout(h)); hen.clear(); }
