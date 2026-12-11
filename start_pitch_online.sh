#!/usr/bin/env bash
set -euo pipefail

cd "/Users/doantran/.gemini/antigravity/scratch/ru-booking-growth-mvp"

echo "🚀 Đang khởi động Server & Tạo Link HTTPS Công Khai đi Pitch khách hàng..."
if ! lsof -i :3456 >/dev/null 2>&1; then
  nohup npm start > data/server.log 2>&1 &
  sleep 2
fi

echo "🌐 Đang mở Cloudflare HTTPS Tunnel (Quét được QR trên mọi điện thoại 4G/Wifi)..."
echo "👉 Khi thấy dòng https://xxxx.trycloudflare.com hiện ra bên dưới, hãy thêm /pitch vào cuối link!"
/opt/homebrew/bin/cloudflared tunnel --url http://localhost:3456
