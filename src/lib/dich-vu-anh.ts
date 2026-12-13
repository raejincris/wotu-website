/**
 * Ảnh đại diện cho từng trang dịch vụ (13/12/2026): services.yml chưa có trường ảnh, trang danh sách
 * dịch vụ từng không có ảnh nào. Toàn ảnh công trình / xưởng thật của WOTU. Thêm dịch vụ mới thì thêm 1 dòng.
 */
export const DICH_VU_ANH: Record<string, { anh: string; alt: string }> = {
  'thiet-ke-noi-that': { anh: '/uploads/projects/can-ho-flc-quy-nhon-phong-khach-indochine.webp', alt: 'Phòng khách Indochine căn hộ FLC Sea Tower do WOTU thiết kế' },
  'thi-cong-noi-that': { anh: '/uploads/projects/nha-anh-phuc-phu-tai-phong-khach-tong-the.webp', alt: 'Phòng khách nhà phố anh Phúc ở Phú Tài, WOTU thi công trọn gói' },
  'xay-dung': { anh: '/uploads/projects/nha-anh-phuc-phu-tai-phong-khach-cau-thang.webp', alt: 'Cầu thang ốp đá và tủ gầm nhà phố Phú Tài' },
  'tu-bep-quy-nhon': { anh: '/uploads/projects/nha-anh-phuc-phu-tai-bep-trang-da-den.webp', alt: 'Tủ bếp trắng mặt đá đen nhà anh Phúc, Quy Nhơn' },
  'xuong-noi-that-quy-nhon': { anh: '/uploads/xuong/wotu-may-cnc.webp', alt: 'Máy CNC cắt ván tại xưởng WOTU' },
  'noi-that-chung-cu-quy-nhon': { anh: '/uploads/projects/can-ho-studio-tms-quy-nhon-tong-the-goc-an.webp', alt: 'Căn hộ studio TMS Quy Nhơn, góc bàn ăn và khu ngủ' },
};
