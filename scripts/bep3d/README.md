# Ba phòng mẫu 3D

| Trang | Hình | Ảnh ánh sáng |
|---|---|---|
| `/thu-mau-tu-bep/` | `src/lib/bep3d/canh.js` | `public/bep3d/` |
| `/thu-mau-phong-ngu/` | `src/lib/bep3d/ngu.js` | `public/bep3d/ngu/` |
| `/thu-mau-phong-khach/` | `src/lib/bep3d/khach.js` | `public/bep3d/khach/` |

Cả ba là phòng mẫu riêng của WOTU, không lấy từ nhà khách nào. Hình khối viết bằng code, ánh sáng nướng sẵn thành ảnh nên điện thoại chạy nhẹ mà bóng vẫn mềm.

| Muốn đổi | Sửa ở | Phải nướng lại? |
|---|---|---|
| Hình, kích thước, đồ bày của một phòng | file hình của phòng đó | Có, phòng đó |
| Cách dựng tủ, cánh, nệm, rèm, vỏ phòng (dùng chung) | `src/lib/bep3d/khoi.js` | Có, mọi phòng bị đổi hình |
| Bóng đèn, độ mạnh dây LED | `BONG`, `ledK` trong file hình của phòng | Có, phòng đó |
| Nắng, trời | `scripts/bep3d/nuong.mjs` | Có, cả ba |
| Màu ván, đá, kính, vải, phối sẵn, câu chữ | `src/lib/bep3d/mau.ts` (thêm ảnh vân: `van.py`) | Không |
| Góc nhìn | `GOC_NHIN` trong file hình của phòng | Không |
| Độ bóng vật liệu, độ sáng ngày và tối | `src/lib/bep3d/hien.js` | Không |

Trước khi nướng, dò xem cánh mở ra có vướng tường, đèn, tab không: `node scripts/bep3d/soat-canh.mjs ngu`. Đồ rời (ghế, đèn, bình) thì chụp cận từ ba bốn phía trước khi nướng, nhìn từ xa không thấy lỗi.

Nướng lại (chạy CPU, khoảng 10 tới 25 phút với 300 tia tuỳ máy bận; thử nhanh thì 20 tia, khoảng 1 phút). Tên phòng: `canh` (bếp), `ngu`, `khach`.

    node scripts/bep3d/nuong.mjs ngu <thư mục tạm>/ngu.raw 300 12
    node scripts/bep3d/goi.mjs ngu <thư mục tạm>/ngu.raw v2

Xong thì đổi `ban` của phòng đó trong `hien.js` thành `v2`, xoá ảnh `v1`, chụp lại ảnh tĩnh `anh-dau-*.webp` (bản 1200 và bản 640 cho điện thoại; chụp ở góc `tong`, khung vuông 1200, nền trong suốt) và ảnh chia sẻ `public/og/`.
`goi.mjs` báo lỗi nếu số điểm của hình đã đổi mà chưa nướng lại.

## Nút lưu ảnh và phần đếm màu

- Lưu ảnh: `src/lib/bep3d/luu-anh.ts` ghép ảnh 1080 × 1350 (căn phòng theo đúng góc khách đang xem, tên và mã màu, logo, số điện thoại lấy từ `site.yml`). Ảnh tạo ngay trên máy khách, không gửi về đâu.
- Đếm màu: `src/lib/bep3d/dem.ts` gửi về PostHog, tên sự kiện bắt đầu bằng `phong3d_`. Chỉ có phòng, màu, nút đã bấm; không thêm thông tin khách vào đây, trang bảo mật đang cam kết như vậy.
