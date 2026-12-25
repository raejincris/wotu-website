# Bếp mẫu 3D (trang /thu-mau-tu-bep/)

Căn bếp là mẫu riêng của WOTU, không lấy từ nhà khách nào. Hình khối viết bằng code ở `src/lib/bep3d/canh.js`, ánh sáng nướng sẵn thành ảnh nên điện thoại chạy nhẹ mà bóng vẫn mềm.

| Muốn đổi | Sửa ở | Phải nướng lại? |
|---|---|---|
| Hình, kích thước, đồ bày | `src/lib/bep3d/canh.js` | Có |
| Nắng, trời, đèn | `scripts/bep3d/nuong.mjs` | Có |
| Màu ván, đá, kính, phối sẵn | `src/lib/bep3d/mau.ts` (thêm ảnh vân: `van.py`) | Không |
| Độ bóng, góc nhìn, độ sáng ngày và tối | `src/lib/bep3d/bep.js` | Không |

Nướng lại (chạy CPU, khoảng 10 phút với 300 tia; thử nhanh thì 12 tia, 20 giây):

    node scripts/bep3d/nuong.mjs <thư mục tạm>/k.raw 300 12
    node scripts/bep3d/goi.mjs <thư mục tạm>/k.raw v2

Xong thì đổi `BAN` trong `bep.js` thành `v2`, xoá ảnh `v1`, chụp lại ảnh tĩnh `public/bep3d/anh-dau-*.webp` (bản 1200 và bản 640 cho điện thoại; chụp ở góc `tong`, khung vuông 1200, nền trong suốt).
`goi.mjs` báo lỗi nếu hình đã sửa mà chưa nướng lại.
