# LBT Hub — 1 khách = 1 hồ sơ (GĐ1, 06/12/2026)

Thiết kế: `D:\LBT- Academy\wiki\phân tích\2026-12-06_thiet-ke-he-sinh-thai-lbt-kieu-pancake.md`.
Chỉ LBT Academy (khóa học). Hàng vật lý / Pancake POS tách riêng, không vào Hub.

## Triển khai
1. Supabase prod → SQL Editor → dán `supabase/migrations/20261206_hub_khach_hang.sql` → Run.
   Chạy lại nhiều lần không sao. Không sửa/xóa bảng cũ. Lần đầu tự nạp dữ liệu cũ
   (legacy_buyers → profiles → leads → orders → enrollments).
2. Kiểm tra: `select * from hub_tong_quan;` · `select * from ghep_trung where trang_thai='cho_xem';`
3. Deploy web để có `POST /api/v1/su-kien` (cho inbox/bot/Zalo/email ghi sự kiện).

## Tự ghi bằng trigger (không cần sửa code)
| Bảng gốc | Sự kiện | Giai đoạn |
|---|---|---|
| leads (insert) | gui_form | lead |
| profiles (insert / đổi SĐT, email) | dang_ky | lead |
| orders (insert) | tao_don | dang_chot |
| orders → paid | da_thanh_toan (+ tong_chi_tieu) | da_mua |
| orders → refunded | hoan_tien | — |
| enrollments (insert) | kich_hoat | dang_hoc |

Giai đoạn chỉ tiến, không lùi. Trigger lỗi thì đơn/lead vẫn lưu (chỉ ghi warning).

## Luật ghép khách
SĐT (0xxxxxxxxx) là khóa chính → email → tài khoản web → psid fanpage.
Hai SĐT khác nhau cùng email → KHÔNG tự gộp, ghi `ghep_trung` để người xem.
Không bao giờ xóa hồ sơ (gộp thì đánh `gop_vao`).

## API ghi sự kiện từ app ngoài
`POST /api/v1/su-kien` (header `Authorization: Bearer lbt_live_...`, khóa tạo trong /admin)
```json
{ "loai": "chat_moi", "psid": "1234", "phone": "0912345678", "ma_ngoai": "conv_abc",
  "du_lieu": { "kenh": "facebook", "y_dinh": "hoi_gia" } }
```
loai: chat_moi, binh_luan, bot_tu_van, xin_sdt, chuyen_nguoi_that, vao_nhom_zalo,
gui_email, mo_email, xem_trang, hoan_thanh, ghi_chu_sale. `ma_ngoai` chống ghi trùng.
Chỉ máy chủ (service role) gọi được hàm hub_*; anon/authenticated bị chặn.

## Đã thử (Postgres 17 cục bộ, schema + 14 migration cũ + dữ liệu mẫu)
Chạy 2 lần không trùng; ghép +84/0 đúng; email trùng khác SĐT ra ghep_trung;
thanh toán → da_mua + cộng tiền; mở khóa → dang_hoc; anon gọi hub_ghi bị từ chối.
