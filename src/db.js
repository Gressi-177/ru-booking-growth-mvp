import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'growth_crm.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS utm_clicks (
    click_id TEXT PRIMARY KEY,
    utm_source TEXT DEFAULT 'direct',
    utm_medium TEXT DEFAULT 'none',
    utm_campaign TEXT DEFAULT 'general',
    utm_content TEXT DEFAULT '',
    utm_term TEXT DEFAULT '',
    target_branch TEXT DEFAULT 'all',
    ip_hint TEXT DEFAULT '',
    user_agent TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS leads (
    telegram_id TEXT PRIMARY KEY,
    username TEXT DEFAULT '',
    first_name TEXT DEFAULT 'Гость',
    channel_type TEXT DEFAULT 'telegram',
    first_click_id TEXT DEFAULT '',
    utm_source TEXT DEFAULT 'direct',
    utm_medium TEXT DEFAULT 'none',
    utm_campaign TEXT DEFAULT 'organic',
    utm_content TEXT DEFAULT '',
    utm_term TEXT DEFAULT '',
    lead_score INTEGER DEFAULT 20,
    stage TEXT DEFAULT 'COLD',
    branch TEXT DEFAULT '',
    bot_state TEXT DEFAULT 'IDLE',
    draft_json TEXT DEFAULT '{}',
    nurture_step INTEGER DEFAULT 0,
    referred_by TEXT DEFAULT '',
    last_active_at TEXT DEFAULT (datetime('now', 'localtime')),
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id TEXT NOT NULL,
    direction TEXT NOT NULL,
    text TEXT NOT NULL,
    buttons_json TEXT DEFAULT '[]',
    tag TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS bookings (
    ref_code TEXT PRIMARY KEY,
    telegram_id TEXT NOT NULL,
    guest_name TEXT NOT NULL,
    guest_contact TEXT DEFAULT '',
    facility TEXT NOT NULL,
    service_name TEXT NOT NULL,
    booking_date TEXT NOT NULL,
    guests_count TEXT NOT NULL,
    extra_info TEXT DEFAULT '',
    gross_amount_vnd INTEGER NOT NULL,
    commission_rate REAL NOT NULL,
    commission_vnd INTEGER NOT NULL,
    utm_source TEXT DEFAULT 'direct',
    utm_medium TEXT DEFAULT 'none',
    utm_campaign TEXT DEFAULT 'organic',
    utm_content TEXT DEFAULT '',
    is_repeat INTEGER DEFAULT 0,
    status TEXT DEFAULT 'PENDING',
    reserved_at TEXT DEFAULT '',
    checked_in_at TEXT DEFAULT '',
    post_care_sent INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS radar_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_name TEXT NOT NULL,
    author_name TEXT NOT NULL,
    message_text TEXT NOT NULL,
    detected_intent TEXT NOT NULL,
    matched_keywords TEXT NOT NULL,
    suggested_reply_ru TEXT NOT NULL,
    utm_link TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );

  CREATE TABLE IF NOT EXISTS hunted_leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    found_at TEXT NOT NULL,
    intent TEXT NOT NULL,
    group_handle TEXT NOT NULL,
    group_title TEXT DEFAULT '',
    author TEXT NOT NULL,
    direct_dm_url TEXT DEFAULT '',
    message_url TEXT UNIQUE,
    text TEXT NOT NULL,
    outreach_status TEXT DEFAULT 'NEW',
    created_at TEXT DEFAULT (datetime('now', 'localtime'))
  );
`);

export function computeStage(score, currentStage = 'COLD') {
  if (currentStage === 'CHECKED_IN' || currentStage === 'BOOKED') return currentStage;
  if (score >= 70) return 'HOT';
  if (score >= 45) return 'WARM';
  return 'COLD';
}

export function seedInitialDemoData(baseUrl = 'http://localhost:3456') {
  const count = db.prepare('SELECT COUNT(*) as c FROM bookings').get().c;
  if (count > 0) return;

  // Seed sample UTM clicks
  const insertClick = db.prepare(`
    INSERT INTO utm_clicks (click_id, utm_source, utm_medium, utm_campaign, utm_content, target_branch)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertClick.run('cid_demo01', 'telegram', 'seeding', 'cl_spa_resort_shuttle', 'group_nyachang_life', 'spa');
  insertClick.run('cid_demo02', 'yandex', 'cpc', 'nt_hotel_winter_stay', 'search_otel_u_morya', 'hotel');
  insertClick.run('cid_demo03', 'radar_group', 'keyword_reply', 'cl_spa_camranh', 'chat_camranh_baidai', 'spa');
  insertClick.run('cid_demo04', '2gis', 'maps_profile', 'cl_spa_geo', '2gis_card_btn', 'spa');

  // Seed sample Leads across COLD -> WARM -> BOOKED -> CHECKED_IN
  const insertLead = db.prepare(`
    INSERT INTO leads (telegram_id, username, first_name, channel_type, first_click_id, utm_source, utm_medium, utm_campaign, utm_content, lead_score, stage, branch, bot_state, nurture_step)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertLead.run('tg_100201', 'elena_msk', 'Елена К.', 'telegram', 'cid_demo01', 'telegram', 'seeding', 'cl_spa_resort_shuttle', 'group_nyachang_life', 95, 'CHECKED_IN', 'spa', 'BOOKED_DONE', 0);
  insertLead.run('tg_100202', 'dmitry_spb', 'Дмитрий В.', 'telegram', 'cid_demo02', 'yandex', 'cpc', 'nt_hotel_winter_stay', 'search_otel_u_morya', 90, 'CHECKED_IN', 'hotel', 'BOOKED_DONE', 0);
  insertLead.run('tg_100203', 'anna_sibir', 'Анна М.', 'telegram', 'cid_demo03', 'radar_group', 'keyword_reply', 'cl_spa_camranh', 'chat_camranh_baidai', 85, 'BOOKED', 'spa', 'BOOKED_DONE', 0);
  insertLead.run('tg_100204', 'sergey_fit', 'Сергей П.', 'telegram', 'cid_demo04', '2gis', 'maps_profile', 'cl_spa_geo', '2gis_card_btn', 35, 'COLD', 'hotel', 'HOTEL_AWAIT_CONFIRM', 1);

  // Seed sample Bookings for Monthly Settlement Ledger
  const insertBooking = db.prepare(`
    INSERT INTO bookings (
      ref_code, telegram_id, guest_name, guest_contact, facility, service_name,
      booking_date, guests_count, extra_info, gross_amount_vnd, commission_rate, commission_vnd,
      utm_source, utm_medium, utm_campaign, utm_content, is_repeat, status, reserved_at, checked_in_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now','localtime','-1 day'), ?)
  `);

  insertBooking.run(
    'REF-CL-8104', 'tg_100201', 'Елена К.', '@elena_msk', 'SPA_CL',
    'Арома-релакс 90 мин + Алоэ после солнца', 'Hôm qua • 15:00', '2 khách',
    'Đón tại sảnh Selectum Noa Cam Ranh', 1800000, 0.20, 360000,
    'telegram', 'seeding', 'cl_spa_resort_shuttle', 'group_nyachang_life', 0, 'CHECKED_IN', 'Hôm qua 15:05'
  );
  insertBooking.run(
    'REF-NT-5209', 'tg_100202', 'Дмитрий В.', '@dmitry_spb', 'HOTEL_NT',
    'Deluxe Sea View (6 đêm • Ưu đãi QR -15%)', '10/12 – 16/12', '2 người lớn',
    'Thanh toán RUB / Tiền mặt khi nhận phòng', 7200000, 0.15, 1080000,
    'yandex', 'cpc', 'nt_hotel_winter_stay', 'search_otel_u_morya', 0, 'CHECKED_IN', 'Hôm nay 14:10'
  );
  insertBooking.run(
    'REF-CL-8152', 'tg_100201', 'Елена К. (Đặt lặp lại VIP)', '@elena_msk', 'SPA_CL',
    'Абонемент 3 сеанса массажа (VIP -25%)', 'Tuần này • Linh hoạt', '2 khách',
    'Upsell tự động từ Bot sau buổi đầu', 3900000, 0.20, 780000,
    'telegram', 'bot_upsell', 'cl_spa_resort_shuttle', 'post_order_repeat', 1, 'CHECKED_IN', 'Hôm nay 16:20'
  );
  insertBooking.run(
    'REF-CL-8199', 'tg_100203', 'Анна М.', '@anna_sibir', 'SPA_CL',
    'Традиционный Вьетнамский СПА 90 мин', 'Hôm nay • 18:30', '3 khách',
    'Đón tại Swandor Cam Ranh', 2550000, 0.20, 510000,
    'radar_group', 'keyword_reply', 'cl_spa_camranh', 'chat_camranh_baidai', 0, 'RESERVED', ''
  );

  // Seed sample Radar hits
  const insertRadar = db.prepare(`
    INSERT INTO radar_alerts (group_name, author_name, message_text, detected_intent, matched_keywords, suggested_reply_ru, utm_link)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertRadar.run(
    'Камрань / Бай Зай Чат 🇻🇳',
    '@ivan_tour',
    'Всем привет! Отдыхаем в Swandor на Бай Зай, подскажите где рядом хороший массаж или спа с трансфером? В отеле цены космос 😅',
    'SPA_CL',
    'спа, массаж, бай зай, трансфер',
    'Привет! Рядом с вами в Камрани есть большой СПА-центр (60 кабинетов), делают бесплатный трансфер прямо от Swandor за 10 минут + скидка 20% по купону в боте:',
    `${baseUrl}/go?utm_source=radar_group&utm_medium=keyword_reply&utm_campaign=cl_spa_camranh&utm_content=swandor_chat&branch=spa`
  );
  insertRadar.run(
    'Нячанг Жизнь и Отдых 🌴',
    '@olga_winter',
    'Ребята, посоветуйте хороший отель в Нячанге у моря на 2 недели в декабре, желательно чтобы можно было оплатить рублями или наличкой без карты!',
    'HOTEL_NT',
    'отель, нячанг, у моря, рублями, без карты',
    'Здравствуйте! Посмотрите наш отель в Нячанге (100 номеров у моря) — бронь без иностранной карты, принимаем рубли/наличные, в боте дают -15% и видео номеров:',
    `${baseUrl}/go?utm_source=radar_group&utm_medium=keyword_reply&utm_campaign=nt_hotel_winter&utm_content=nyachang_life&branch=hotel`
  );
}
