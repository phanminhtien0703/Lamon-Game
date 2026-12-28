# Lamon Game — quy ước dự án

Trả lời và viết commit/UI bằng tiếng Việt (commit message theo dạng `feat|fix|perf|refactor(phạm-vi): mô tả`, tiếng Anh ngắn gọn như lịch sử git hiện có).

## Cấu trúc
- **Portal tĩnh** (gốc repo): `index.html`, `games/<game>/index.html`, CSS ở `assets/css`, JS ở `assets/js`, ảnh ở `images/`. Không có bước build.
- **Admin dashboard** (`admin-dashboard/`): Next.js 15 + TypeScript. Chạy `npm run dev` / `npm run build`. Chưa cấu hình ESLint, chưa có test.
- **Google Apps Script** (`admin-dashboard/apps-script/`): ghi/đọc Google Sheets cho dashboard. Triển khai bằng `npm run gas:deploy` (người dùng tự chạy).
- `next/static/` là bản xuất Next cũ, vẫn được trang Đua Top Tính Năng và `track.js` dùng. Không xoá khi chưa kiểm tra từng file.
- `scratch/`, `.agents/`, `.claude/`, `audit-reports/` không thuộc code chạy (`scratch/` bị gitignore).

## Hosting và triển khai
- Site chạy trên **GitHub Pages** (tên miền `lamongame.com`, file `CNAME`). Làm việc trên nhánh `coding`, lên site live bằng cách merge sang `main`.
- `.htaccess` **không có tác dụng** (không phải Apache): không dựa vào nó để chặn IP hay chuyển hướng 301. Tên game cũ chỉ chuyển bằng trang meta-refresh trong `games/nhat-mong-phu-sinh/` và `games/tan-binh-thuc-tinh/`.
- Sau khi push, site có thể cache khoảng 10 phút.
- Trang mới phải được thêm vào `sitemap.xml` (với `lastmod` đúng) và có liên kết nội bộ từ trang khác.
- `robots.txt` phải cho phép `/next/static/` (trang Đua Top lấy CSS/JS ở đó).

## Dữ liệu và theo dõi
- **Dashboard lấy số truy cập từ `next/static/chunks/track.js`** (gửi về Cloudflare Worker, ghi vào Sheets), không phải từ Google Analytics. GA/GTM trên trang chỉ chạy trễ (sau vài giây hoặc khi người dùng tương tác) và một số trang không có GA.
- Trang công khai đọc dữ liệu từ Google Sheets qua tab "Publish to web" dạng CSV (Đổi Điểm, Nạp Đơn Thiên Địa, Sự Kiện).
- Các tab `NGÀY MỞ SERVER`, `TÍNH NĂNG THEO NGÀY`, `ĐIỂM NẠP USER`, `ACC USER` **không được công khai**. `ACC USER` chứa mật khẩu và thông tin liên hệ người chơi; `NGÀY MỞ SERVER` chứa danh sách người chơi. Không công khai nguyên tab, không đưa dữ liệu này vào trang công khai hay log. Nếu cần hiển thị, làm endpoint đã lọc cột.
- Biến môi trường của dashboard (`ADMIN_USERNAME`, `ADMIN_PASSWORD`, `JWT_SECRET`…) nằm trong `.env.local`, không commit, không in ra.
- `assets/js/core/inapp-browser-helper.js` **không được tự chuyển trang sang Chrome khi vào trang**: việc đó làm mất nguồn truy cập (Facebook/Zalo bị tính thành Direct). Chỉ chuyển khi người dùng bấm "Mở Chrome" hoặc tải APK.

## Ảnh và hiệu năng
- Dùng WebP/AVIF kèm ảnh nhỏ (`-thumb.webp`, nhiều độ rộng cho banner). Đặt `width`/`height`, không lazy-load ảnh trong màn hình đầu.
- Ảnh gốc `.jpg/.png` nhiều file không còn trang nào gọi (đã có bản WebP); chỉ xoá sau khi rà lại, vì có thể được gọi qua đường dẫn ghép trong JS hoặc dữ liệu Sheets.
- Trang Đổi Điểm dùng Tailwind **biên dịch sẵn**, không dùng CDN. Khi thêm class Tailwind mới vào trang này, build lại (lệnh ở dòng đầu `assets/css/pages/doi-diem-tailwind.config.js`).

## Cách làm việc
- Tính năng lớn hoặc đụng dữ liệu Sheets: hỏi làm rõ nguồn dữ liệu và phạm vi trước khi viết code, nêu rõ phần "không làm".
- Trước khi nói đã xong: chạy `npm run build` ở `admin-dashboard`; với trang tĩnh, chụp ảnh trước/sau bằng Chrome headless và so sánh.
- Chỉ commit/push khi được yêu cầu, và commit đúng các file đã sửa (không `git add -A`, để không kéo `.agents/`, `.claude/`, `audit-reports/`).
