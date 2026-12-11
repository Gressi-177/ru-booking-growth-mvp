"""
Bước 1: Radar Bắt Từ Khóa Nhu Cầu Phòng & Spa Trong Group Nga (CHỈ ĐỌC - READ-ONLY)
-----------------------------------------------------------------------------------
- Tuyệt đối KHÔNG tự động spam vào group (bảo vệ tài khoản 100%, không dính Combot/Shieldy ban).
- Lắng nghe tin nhắn mới trong danh sách Group công khai của người Nga tại Nha Trang & Cam Ranh.
- Đẩy tin nhắn qua API `/api/radar/analyze` của MVP Server để lọc từ khóa (Hotel Nha Trang vs Spa Cam Lâm),
  tạo sẵn câu trả lời tư vấn tiếng Nga kèm Link Tracking UTM riêng của từng group, và bắn cảnh báo về kênh nội bộ.

Cách chạy khi muốn nối vào Telegram thật:
  pip install telethon requests
  export TG_API_ID="123456"
  export TG_API_HASH="your_api_hash"
  export MVP_SERVER_URL="http://localhost:3456"
  export TEAM_ALERT_CHAT="me"   # Hoặc ID group nội bộ của team bạn
  python3 radar/telegram_keyword_radar.py
"""

import os
import requests

try:
    from telethon import TelegramClient, events
except ImportError:
    print("Cài đặt thư viện trước khi chạy thật: pip install telethon requests")
    raise SystemExit(0)

API_ID = int(os.environ.get("TG_API_ID", "0"))
API_HASH = os.environ.get("TG_API_HASH", "")
MVP_SERVER_URL = os.environ.get("MVP_SERVER_URL", "http://localhost:3456")
TEAM_ALERT_CHAT = os.environ.get("TEAM_ALERT_CHAT", "me")

# Danh sách username các group công khai người Nga tại Nha Trang & Cam Ranh (thay bằng danh sách thực tế của team)
WATCHED_RUSSIAN_GROUPS = [
    "nyachang_chat_example",
    "camranh_baidai_example",
    "vietnam_zimovka_example",
]


def main():
    if not API_ID or not API_HASH:
        print("⚠️ Chưa cấu hình TG_API_ID / TG_API_HASH. Bạn vẫn có thể test Radar trực tiếp trên Web Dashboard http://localhost:3456!")
        return

    client = TelegramClient("data/radar_readonly_session", API_ID, API_HASH)

    @client.on(events.NewMessage(chats=WATCHED_RUSSIAN_GROUPS))
    async def handler(event):
        text = event.raw_text or ""
        if len(text) < 12:
            return

        chat = await event.get_chat()
        sender = await event.get_sender()
        group_title = getattr(chat, "title", None) or getattr(chat, "username", "Russian_Group")
        author = f"@{sender.username}" if getattr(sender, "username", None) else "Гость"

        resp = requests.post(
            f"{MVP_SERVER_URL}/api/radar/analyze",
            json={
                "groupName": group_title,
                "authorName": author,
                "messageText": text,
            },
            timeout=5,
        ).json()

        if not resp.get("matched"):
            return

        alert = resp["alert"]
        msg_link = (
            f"https://t.me/{chat.username}/{event.id}"
            if getattr(chat, "username", None)
            else "(Group Private)"
        )

        alert_msg = (
            f"🎯 [RADAR] PHÁT HIỆN KHÁCH NGA TÌM {'SPA CAM LÂM' if alert['detected_intent'] == 'SPA_CL' else 'HOTEL NHA TRANG'}\n"
            f"• Group: {group_title}\n"
            f"• Người hỏi: {author}\n"
            f"• Từ khóa khớp: {alert['matched_keywords']}\n"
            f"• Nội dung gốc: \"{text[:280]}\"\n"
            f"• Link nhảy tới tin nhắn: {msg_link}\n\n"
            f"📋 Gợi ý câu trả lời tiếng Nga (Copy gửi kèm UTM):\n{alert['suggested_reply_ru']}"
        )
        await client.send_message(TEAM_ALERT_CHAT, alert_msg)

    print("📡 Radar Bắt Từ Khóa (Read-Only) đang lắng nghe các group Nga...")
    client.start()
    client.run_until_disconnected()


if __name__ == "__main__":
    main()
