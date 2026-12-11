#!/usr/bin/env python3
"""
TOOL SĂN KHÁCH NGA THẬT TRÊN TELEGRAM (NHA TRANG & CAM LÂM / BÃI DÀI) - V2 PRECISION
====================================================================================
Sử dụng Telegram Server-Side Search để xuyên qua hàng trăm ngàn tin nhắn trong 16+ Group Nga,
lôi chính xác 100% KHÁCH DU LỊCH NGA ĐANG HỎI ĐẶT KHÁCH SẠN NHA TRANG & SPA/MASSAGE CAM LÂM - NHA TRANG.
"""

import argparse
import csv
import os
import re
from datetime import datetime, timedelta, timezone
import requests
from telethon import TelegramClient, events, functions

DEFAULT_TARGET_GROUPS = [
    # --- MỎ KHÁCH SÁT SƯỜN 60 PHÒNG SPA CAM LÂM / BÃI DÀI ---
    "selectumnoa",                 # Selectum Noa Resort Cam Ranh
    "kamran_chat",                 # Камрань чат | Вьетнам
    "swandor_camranh",             # Swandor Resort Cam Ranh
    # --- MỎ KHÁCH TRỰC TIẾP CHO 100 PHÒNG HOTEL NHA TRANG ---
    "niachang_arenda",             # Нячанг недвижимость аренда жильё
    "nhatrang_house",              # Аренда жилья Нячанг
    "vietnam_rent",                # Вьетнам недвижимость аренда жильё
    "rent_nha_trang",              # Нячанг Недвижимость Аренда
    # --- CỘNG ĐỒNG TỔNG HỎI ĐÁP ĂN CHƠI, SPA & KHÁCH SẠN NHA TRANG ---
    "Nyachang_Vietnam",            # Чат Нячанг Вьетнам (71.000+ members)
    "Vetnamc",                     # Чат Вьетнам (41.300+ members)
    "nyachang_pro",                # Нячанг PRO / Вьетнам чат (13.300+ members)
    "NhaTrangchat",                # НЯЧАНГ ЧАТ ВЬЕТНАМ (8.600+ members)
    "nhatrang_forum",              # Нячанг форум
    "food_nhatrang",               # Время есть: Нячанг
]

DISCOVERY_QUERIES = [
    "Камрань чат",
    "Selectum Noa",
    "Swandor Камрань",
    "Нячанг отели чат",
]

# Từ khóa tìm kiếm thẳng trên máy chủ Telegram để không bị trôi tin trong group 70k người
SERVER_SEARCH_TERMS = [
    "посоветуйте отель",
    "подскажите отель",
    "ищу отель",
    "сниму",
    "массаж",
    "спа",
    "бай зай",
]

# Chặn các thành phố khác (chỉ lấy khách Nha Trang & Cam Ranh / Cam Lâm)
OTHER_CITIES_BLACKLIST = [
    r"фукуок", r"phu\s*quoc", r"муйне", r"муй\s+не", r"дананг", r"da\s*nang",
    r"хошимин", r"сайгон", r"ханой", r"сапа", r"далат"
]

# Chặn triệt để Cò / Chủ nhà / Đại lý tour / Quảng cáo
SELLER_SPAM_PATTERNS = [
    r"\bсдам\b", r"\bсдается\b", r"\bсдаётся\b", r"\bсдаю\b", r"\bаренда\s+от\s+собственника",
    r"\bпредлагаем\b", r"\bприглашаем\b", r"\bподберу\b", r"\bлистайте\s+карусель",
    r"\bпишите\s+в\s+(л/?с|личку|директ)", r"\bв\s+лс\b", r"\bриелтор", r"\bагентств",
    r"\bвакансия\b", r"\bищу\s+работу\b", r"\bпродам\b", r"\bобмен\s+валют",
    r"t\.me/", r"http://", r"https://", r"whatsapp", r"zalo"
]

BUYER_DEMAND_WORDS = [
    r"посоветуйте", r"подскажите", r"порекомендуйте", r"\bищу\b", r"\bищем\b",
    r"\bсниму\b", r"\bснимем\b", r"хотим\s+снять", r"хочу\s+снять",
    r"где\s+(хорош|сделать|найти|лучше|недорог)", r"кто\s+(отдыхал|жил|был|знает)",
    r"нужен\s+(отель|номер|массаж)", r"нужна\s+гостиница", r"нужно\s+жиль[её]",
    r"looking\s+for", r"do\s+you\s+have\s+any.*rental"
]


def classify_strict_buyer(text: str, group_handle: str):
    if not text:
        return None, ""
    clean = re.sub(r"\s+", " ", text).strip()
    if len(clean) < 18 or len(clean) > 750:
        return None, ""

    lower = clean.lower()

    # 1. Loại bỏ cò/quảng cáo/link spam
    for pat in SELLER_SPAM_PATTERNS:
        if re.search(pat, lower):
            return None, ""

    # 2. Loại bỏ khách hỏi Phú Quốc / Đà Nẵng / Mũi Né (trừ khi câu đó cũng nhắc Нячанг / Камрань)
    mentions_our_area = any(w in lower for w in ["нячанг", "nha trang", "камран", "бай зай", "selectum", "swandor", "alma"])
    if not mentions_our_area:
        for city_pat in OTHER_CITIES_BLACKLIST:
            if re.search(city_pat, lower):
                return None, ""

    # Nếu ở trong group chung cả nước (@Vetnamc, @vietnam_rent) thì bắt buộc phải nhắc tới Nha Trang hoặc Cam Ranh
    if group_handle.lower() in ["vetnamc", "vietnam_rent"] and not mentions_our_area:
        return None, ""

    # 3. Phải có từ khóa thể hiện NHU CẦU HỎI / CẦN ĐẶT
    has_demand = any(re.search(p, lower) for p in BUYER_DEMAND_WORDS)
    if not has_demand:
        return None, ""

    # 4. Phân loại SPA CAM LÂM / NHA TRANG vs HOTEL NHA TRANG
    has_spa_word = bool(re.search(r"\b(спа|массаж[ауеом]?|обгорел[аи]?)\b", lower))
    has_hotel_word = bool(re.search(r"\b(отел[ьяюеи]|гостиниц[ауеы]|жиль[еёя]|номер[а]?|апартамент[ыов]*|квартир[уыа]|сниму|снимем|rental)\b", lower))

    if has_spa_word and not has_hotel_word:
        note = "Khách hỏi tìm chỗ Massage / Spa"
        if any(w in lower for w in ["камран", "бай зай", "selectum", "swandor", "alma"]) or group_handle.lower() in ["selectumnoa", "kamran_chat", "swandor_camranh"]:
            note = "🔥 Khách Resort Cam Lâm / Bãi Dài hỏi Spa - Massage"
        return "SPA_CL", note

    if has_hotel_word:
        note = "Khách tìm đặt Khách sạn / Chỗ ở Nha Trang"
        if any(w in lower for w in ["месяц", "зимов", "недел", "month"]):
            note = "🔥 Khách tìm thuê phòng dài ngày (1 tuần - 2 tháng)"
        return "HOTEL_NT", note

    return None, ""


async def discover_extra_chats(client):
    extra = []
    for q in DISCOVERY_QUERIES:
        try:
            res = await client(functions.contacts.SearchRequest(q=q, limit=6))
            for chat in res.chats:
                # Chỉ lấy Group Chat thật (megagroup), bỏ qua Channel quảng cáo 1 chiều (broadcast)
                if getattr(chat, "broadcast", False) and not getattr(chat, "megagroup", False):
                    continue
                uname = getattr(chat, "username", None)
                if uname and uname not in DEFAULT_TARGET_GROUPS and uname not in extra:
                    extra.append(uname)
        except Exception:
            pass
    return extra


async def run_hunter(api_id: int, api_hash: str, days: int, server_url: str, watch_live: bool):
    os.makedirs("data", exist_ok=True)
    client = TelegramClient("data/hunter_session", api_id, api_hash)
    await client.start()

    extra_groups = await discover_extra_chats(client)
    all_groups = DEFAULT_TARGET_GROUPS + extra_groups
    cutoff = datetime.now(timezone.utc) - timedelta(days=days)

    seen_msg_urls = set()
    found_leads = []

    print(f"🚀 Đang quét sâu {days} ngày gần nhất trên {len(all_groups)} Group Chat Nga (Lọc 100% khách hỏi thật)...")

    for grp in all_groups:
        try:
            entity = await client.get_entity(grp)
            # Bỏ qua Channel 1 chiều chỉ đăng quảng cáo
            if getattr(entity, "broadcast", False) and not getattr(entity, "megagroup", False):
                continue

            group_title = getattr(entity, "title", grp)
            grp_count = 0

            # Với group nhỏ (<1500 members như @selectumnoa, @kamran_chat), đọc toàn bộ tin nhắn gần đây
            # Với group khổng lồ (70k members như @Nyachang_Vietnam), kết hợp Server-Side Search để không bỏ sót!
            batches = [None] if grp in ["selectumnoa", "kamran_chat", "swandor_camranh", "nhatrang_forum"] else SERVER_SEARCH_TERMS

            for term in batches:
                kwargs = {"limit": 400} if term is None else {"search": term, "limit": 120}
                async for msg in client.iter_messages(entity, **kwargs):
                    if not msg.date or msg.date < cutoff:
                        break
                    msg_url = f"https://t.me/{grp}/{msg.id}"
                    if msg_url in seen_msg_urls:
                        continue

                    intent, note_vi = classify_strict_buyer(msg.raw_text or "", grp)
                    if not intent:
                        continue

                    sender = await msg.get_sender()
                    if not sender or getattr(sender, "bot", False):
                        continue

                    seen_msg_urls.add(msg_url)
                    username = getattr(sender, "username", None)
                    first_name = (getattr(sender, "first_name", "") or "Гость").strip()
                    author_tag = f"@{username}" if username else f"{first_name}"

                    lead_item = {
                        "found_at": msg.date.astimezone().strftime("%Y-%m-%d %H:%M"),
                        "intent": intent,
                        "note_vi": note_vi,
                        "group_handle": f"@{grp}",
                        "group_title": group_title,
                        "author": author_tag,
                        "direct_dm_url": f"https://t.me/{username}" if username else msg_url,
                        "message_url": msg_url,
                        "text": f"[{note_vi}] " + re.sub(r"\s+", " ", (msg.raw_text or "")).strip(),
                    }
                    found_leads.append(lead_item)
                    grp_count += 1

                    try:
                        requests.post(f"{server_url}/api/hunter/ingest", json=lead_item, timeout=3)
                    except Exception:
                        pass

            if grp_count > 0:
                print(f"   🎯 @{grp} ({group_title}): Bắt được {grp_count} khách Nga đang hỏi thật!")
        except Exception as e:
            print(f"   ⚠️ Bỏ qua @{grp}: {e}")

    found_leads.sort(key=lambda x: x["found_at"], reverse=True)

    csv_path = "data/real_russian_leads.csv"
    with open(csv_path, "w", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=["found_at", "intent", "note_vi", "group_handle", "group_title", "author", "direct_dm_url", "message_url", "text"],
            extrasaction="ignore",
        )
        writer.writeheader()
        writer.writerows(found_leads)

    print(f"\n✅ ĐÃ QUÉT XONG! Tổng cộng tìm thấy {len(found_leads)} KHÁCH NGA THẬT đang hỏi Phòng & Spa!")
    print(f"📄 File CSV: {csv_path}")
    print(f"🌐 Xem bảng chốt khách ngay tại: {server_url}/hunter")

    if watch_live:
        print("\n📡 Đang bật chế độ CANH REAL-TIME 24/7 (Ai vừa mở miệng hỏi trong 16 group là báo ngay)...")

        @client.on(events.NewMessage(chats=all_groups))
        async def live_handler(event):
            chat = await event.get_chat()
            grp_uname = getattr(chat, "username", "group")
            intent, note_vi = classify_strict_buyer(event.raw_text or "", grp_uname)
            if not intent:
                return
            sender = await event.get_sender()
            if not sender or getattr(sender, "bot", False):
                return
            username = getattr(sender, "username", None)
            author_tag = f"@{username}" if username else (getattr(sender, "first_name", "Гость"))
            msg_url = f"https://t.me/{grp_uname}/{event.id}"

            item = {
                "found_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
                "intent": intent,
                "note_vi": note_vi,
                "group_handle": f"@{grp_uname}",
                "group_title": getattr(chat, "title", grp_uname),
                "author": author_tag,
                "direct_dm_url": f"https://t.me/{username}" if username else msg_url,
                "message_url": msg_url,
                "text": f"[{note_vi}] " + re.sub(r"\s+", " ", (event.raw_text or "")).strip(),
            }
            print(f"🔥 [KHÁCH VỪA HỎI - {intent}] {author_tag} tại @{grp_uname}: {item['text'][:120]}")
            try:
                requests.post(f"{server_url}/api/hunter/ingest", json=item, timeout=3)
            except Exception:
                pass

        await client.run_until_disconnected()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--days", type=int, default=7)
    parser.add_argument("--server", type=str, default=os.environ.get("MVP_SERVER_URL", "http://localhost:3456"))
    parser.add_argument("--watch", action="store_true")
    args = parser.parse_args()

    api_id = int(os.environ.get("TG_API_ID", "0"))
    api_hash = os.environ.get("TG_API_HASH", "")
    if not api_id or not api_hash:
        print("⚠️ Thiếu TG_API_ID / TG_API_HASH trong .env")
        raise SystemExit(1)

    import asyncio
    asyncio.run(run_hunter(api_id, api_hash, args.days, args.server, args.watch))
