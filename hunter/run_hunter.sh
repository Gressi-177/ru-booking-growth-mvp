#!/usr/bin/env bash
set -euo pipefail

cd "/Users/doantran/.gemini/antigravity/scratch/ru-booking-growth-mvp"

echo "========================================================"
echo "🎯 TOOL QUÉT KHÁCH NGA THẬT (NHA TRANG & CAM LÂM)"
echo "========================================================"

if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

if [ -z "${TG_API_ID:-}" ] || [ -z "${TG_API_HASH:-}" ]; then
  echo ""
  echo "Bước 1: Mở https://my.telegram.org trên trình duyệt"
  echo "  -> Nhập SĐT Telegram của bạn (VD: +8490xxxxxxx) & nhập mã Telegram gửi về app"
  echo "  -> Bấm vào 'API development tools'"
  echo "  -> Nếu chưa có App, điền App title: LeadHunter, Short name: hunter -> bấm Create"
  echo ""
  read -r -p "👉 Dán App api_id (dãy số, VD 24819201): " INPUT_API_ID
  read -r -p "👉 Dán App api_hash (chuỗi chữ+số 32 ký tự): " INPUT_API_HASH

  echo "" >> .env
  echo "TG_API_ID=${INPUT_API_ID}" >> .env
  echo "TG_API_HASH=${INPUT_API_HASH}" >> .env
  export TG_API_ID="${INPUT_API_ID}"
  export TG_API_HASH="${INPUT_API_HASH}"
  echo "✅ Đã lưu TG_API_ID & TG_API_HASH vào .env (lần sau không cần nhập lại)!"
fi

echo ""
echo "Bước 2: Lần đầu chạy, Telegram sẽ hỏi SĐT (+84...) và mã OTP 5 số gửi vào app Telegram của bạn."
echo "        (Phiên đăng nhập chỉ lưu cục bộ trên máy của bạn tại data/hunter_session.session)"
echo ""

./.venv/bin/python hunter/hunt_russian_leads.py --days 5 --watch
