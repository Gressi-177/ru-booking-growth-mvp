# MVP Hệ Thống Kiếm Khách Nga, Tracking UTM & Đối Soát Hoa Hồng Tháng
**Quỹ phòng:** 100 Phòng Hotel (Nha Trang) & 60 Phòng Spa (Cam Lâm)

## 1. Chạy Ngay Bản MVP & Simulator Đầy Đủ (Không Cần Cấu Hình Trước)

```bash
cd /Users/doantran/.gemini/antigravity/scratch/ru-booking-growth-mvp
npm start
```

Mở trình duyệt tại: **http://localhost:3456**

### Các trang hoạt động sẵn trong MVP:
1. **Dashboard Đối Soát & Giả Lập Phễu Telegram (`http://localhost:3456`):**
   - Tạo khách Nga bấm link gắn UTM (`telegram`, `yandex`, `radar_group`, `2gis`) nhảy vào Bot.
   - Trải nghiệm đầy đủ 2 nhánh tiếng Nga: **100 Phòng Hotel Nha Trang** (*Ngày ở $\rightarrow$ Số khách $\rightarrow$ Ngân sách/Hạng phòng*) và **60 Phòng Spa Cam Lâm** (*Chọn Resort đón tại Bãi Dài $\rightarrow$ Số khách $\rightarrow$ Khung giờ & Gói*, không hỏi budget).
   - Bấm test **Chuỗi Nuôi Cold $\rightarrow$ Warm (`+4h`, `+24h`, `+72h`)** ngay lập tức.
   - Chốt đặt phòng/spa $\rightarrow$ Hệ thống tự cấp **Mã QR `#REF-xxxx`** & ghi vào **Sổ Cái Đối Soát Tháng**.
   - Bấm nút **Lễ Tân Duyệt Đến** $\rightarrow$ Tự động cộng tiền hoa hồng vào tổng kết tháng & kích hoạt tin nhắn **CSKH sau đặt + Bán chéo (Upsell ăn hoa hồng lần 2)** ngay trong khung chat của khách!
   - Xuất file **CSV Đối Soát Cuối Tháng** (`/api/export-csv`) bằng 1 click.
2. **Landing Page Tiếng Nga (`http://localhost:3456/promo?utm_source=yandex&utm_campaign=winter_ru`):**
   - Tự động bắt toàn bộ tham số UTM trên URL, đóng gói thành `click_id` qua cổng `/go` và chuyển tiếp vào Telegram Bot mà không mất dấu nguồn khách.
3. **Thẻ QR Voucher Của Khách Nga (`http://localhost:3456/voucher/REF-CL-8104`):**
   - Thẻ điện tử tiếng Nga có mã QR thật + định vị Yandex Maps để khách đưa cho lễ tân tại quầy nhận giảm giá 15–20%.
4. **Trang Tracking Link 1 Chạm Cho Lễ Tân (`http://localhost:3456/track/REF-CL-8199`):**
   - Lễ tân mở link hoặc quét mã QR trên máy khách để bấm `[Đã Giữ Phòng]` hoặc `[Khách Đã Đến (Chốt Hoa Hồng)]`.

---

## 2. Kết Nối Vào Telegram Bot Thật Trong 2 Phút

1. Copy file cấu hình:
   ```bash
   cp .env.example .env
   ```
2. Tạo Bot trên Telegram qua `@BotFather`, lấy Token điền vào `.env`:
   ```env
   TELEGRAM_BOT_TOKEN=123456789:AAH...
   TELEGRAM_BOT_USERNAME=TenBotCuaBan
   OPS_TELEGRAM_CHAT_ID=-100xxxxxxxxxx
   BASE_URL=https://ten-mien-cua-ban.com
   ```
3. Chạy lại `npm start`: Bot Telegram thật sẽ tự động bật Long-Polling song song với Web Dashboard, bắn thẳng phiếu đặt phòng kèm nút bấm Inline vào nhóm Telegram Lễ tân!
