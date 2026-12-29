# Form hỗ trợ → Telegram + Google Sheet

Web (`components/support-form.js`) → Worker (`worker.js`) → group Telegram + Google Sheet (`sheet/Code.js`).

Nút hỗ trợ **chưa hiện trên web** cho tới khi làm xong bước 4.

## 1. Telegram
1. Nhắn `@BotFather` → `/newbot` để tạo bot mới, lưu lại token.
2. Tạo group mới, thêm bot vào group, gửi một tin bất kỳ có nhắc tên bot.
3. Mở `https://api.telegram.org/bot<TOKEN>/getUpdates`, lấy `chat.id` của group (số âm).

## 2. Google Sheet
1. Tạo Google Sheet mới (riêng tư, không "Publish to web").
2. Tiện ích mở rộng → Apps Script, dán nội dung `sheet/Code.js`.
3. Cài đặt dự án → Thuộc tính tập lệnh: thêm `SHEET_SECRET` là một chuỗi ngẫu nhiên dài.
4. Triển khai → Tuỳ chọn triển khai mới → Ứng dụng web: thực thi là **Tôi**, người truy cập là **Bất kỳ ai**. Lưu URL `.../exec`.

## 3. Worker
Chạy trong thư mục `support-form`:

```bash
npx wrangler@latest login
npx wrangler@latest deploy
npx wrangler@latest secret put TELEGRAM_BOT_TOKEN
npx wrangler@latest secret put TELEGRAM_CHAT_ID
npx wrangler@latest secret put SHEET_URL
npx wrangler@latest secret put SHEET_SECRET
```

Mỗi lệnh `secret put` sẽ hỏi giá trị. Không ghi các giá trị này vào file trong repo.

## 4. Bật nút trên web
Điền URL Worker (lệnh `deploy` in ra) vào `ENDPOINT` trong `components/support-form.js`, rồi tăng số `?v=` ở thẻ script nếu đã từng đưa lên live.

## Kiểm tra sau khi bật
Gửi thử một yêu cầu trên web: group nhận tin, sheet có thêm một dòng, số Zalo giữ được số 0 đầu.

## 5. Xem trên dashboard (mục "Yêu Cầu Hỗ Trợ")
1. Sau khi sửa `sheet/Code.js`: dán lại vào Apps Script, chọn Triển khai → Quản lý các bản triển khai → Chỉnh sửa → **Phiên bản mới** (URL giữ nguyên).
2. Điền vào `admin-dashboard/.env.local` (và biến môi trường nơi chạy dashboard), rồi khởi động lại:
   - `SUPPORT_SCRIPT_URL`: URL `.../exec` ở bước 2
   - `SUPPORT_SCRIPT_SECRET`: giá trị `SHEET_SECRET`
