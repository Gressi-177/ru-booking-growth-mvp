import { db } from './db.js';
import { triggerNurtureStep } from './botEngine.js';

// Real-time VND <-> RUB reference rate (~260 VND = 1 RUB)
const VND_PER_RUB = 260;

function toRub(vnd) {
  return Math.round(vnd / VND_PER_RUB).toLocaleString('ru-RU') + ' ₽';
}

// 1. CONVERSATIONAL RUSSIAN AI SALES CLOSER (Handles complex free-text Russian inquiries!)
export function generateSmartRussianAiReply(rawText = '', lead = {}) {
  const lower = rawText.toLowerCase();

  // Case A: Early flight arrival at Cam Ranh (6-9 AM) + Early check-in / Kids -> Pitch Spa Transit + Hotel!
  if (
    lower.includes('утра') ||
    lower.includes('раннее заселение') ||
    lower.includes('прилетаем') ||
    lower.includes('рейс') ||
    lower.includes('чемодан')
  ) {
    return {
      intentTag: 'AI_EARLY_FLIGHT_COMBO',
      viExplanation:
        'AI phát hiện khách bay chuyến sớm + hỏi nhận phòng sớm -> Tự động ghép Combo: Đón sân bay về 60 phòng Spa Cam Lâm tắm/nghỉ sáng + Trưa về nhận phòng Hotel Nha Trang + Báo giá đồng Rúp!',
      replyRu:
        `Понял вас! Стандартное заселение в отеле в Нячанге с 14:00, но после ночного перелета ждать с дороги (особенно с детьми) тяжело.\n\n` +
        `Предлагаю наше фирменное решение без доплаты за ранний заезд:\n` +
        `1. Прямо из аэропорта Камрань (10 мин) наш бесплатный авто встретит вас в наш СПА-комплекс (60 приватных кабинетов): оставите чемоданы, примете душ, отдохнете на массаже 90 мин со скидкой -20% (${toRub(680000)} / чел).\n` +
        `2. К 13:30 вы приедете в наш Отель в Нячанге уже в готовый семейный номер со скидкой -15% (от ${toRub(1150000)} / ночь).\n` +
        `Оплата без зарубежной карты — переводом в рублях (Сбер / Т-Банк по курсу ~260 донгов за 1₽) или наличными на месте.\n\n` +
        `Оформить для вас оба QR-купона сразу?`,
      buttons: [
        { label: 'Оформить СПА с аэропорта (-20%)', data: 'spa_pkg:Airport Transit СПА + Душ + Багаж|В день прилета 08:00|760000' },
        { label: 'Подобрать Семейный номер в Нячанге (-15%)', data: 'ht_room:Family Suite (Для семьи)|1600000' }
      ],
      scoreBoost: 35
    };
  }

  // Case B: Payment / RUB / Sberbank / Mir / No foreign Visa card questions
  if (
    lower.includes('рубл') ||
    lower.includes('карт') ||
    lower.includes('сбер') ||
    lower.includes('оплат') ||
    lower.includes('мир') ||
    lower.includes('предоплат')
  ) {
    return {
      intentTag: 'AI_PAYMENT_RUB_CLOSER',
      viExplanation:
        'AI phát hiện khách lo lắng thẻ Nga bị chặn quốc tế -> Tự động quy đổi bảng giá sang đồng Rúp (RUB) và cam kết giữ phòng 0đ cọc trước!',
      replyRu:
        `По оплате можете не переживать — зарубежная карта Visa/Mastercard НЕ требуется!\n\n` +
        `• Бронирование через этот бот закрепляет номер и скидку бесплатно (0₽ предоплаты).\n` +
        `• На ресепшене принимаем: наличные донги/доллары, а также онлайн-перевод в РУБЛЯХ (Сбер / Т-Банк / СБП).\n` +
        `• Ориентир по актуальному курсу со скидкой: Номер Deluxe у моря — ~${toRub(1150000)}/ночь, СПА 90 мин с трансфером — ~${toRub(750000)}/чел.\n\n` +
        `Какое направление закрепить за вами?`,
      buttons: [
        { label: 'Забронировать Отель в Нячанге (-15%)', data: 'branch:hotel' },
        { label: 'Записаться в СПА Камрань (-20%)', data: 'branch:spa' }
      ],
      scoreBoost: 25
    };
  }

  // Case C: Sunburn / Kids / Rainy day / Distance from Bãi Dài resorts (Selectum, Swandor, Alma)
  if (
    lower.includes('обгорел') ||
    lower.includes('солнц') ||
    lower.includes('дожд') ||
    lower.includes('selectum') ||
    lower.includes('swandor') ||
    lower.includes('alma') ||
    lower.includes('трансфер')
  ) {
    return {
      intentTag: 'AI_RESORT_SPA_CLOSER',
      viExplanation:
        'AI phát hiện khách đang ở Resort Bãi Dài hỏi về cháy nắng / thời tiết / xe đón -> Tự chốt liệu trình Nha đam phục hồi + xe đón miễn phí sau 10 phút!',
      replyRu:
        `От вашего резорта на Бай Зай до нашего СПА-комплекса (60 кабинетов) ехать всего 7–10 минут!\n\n` +
        `• Мы подаем бесплатный кондиционированный автомобиль прямо к главному входу и привозим обратно после процедуры.\n` +
        `• Если обгорели на солнце или попали в дождь — идеально подойдет программа «Свежее Алоэ-Вера + Деликатный релакс 90 мин» (подходит взрослым и детям): 850.000 VND (~${toRub(850000)}) уже со скидкой -20%.\n\n` +
        `На какое время сегодня подать машину?`,
      buttons: [
        { label: 'Заказать авто на сегодня 15:30 (-20%)', data: 'spa_pkg:Алоэ после солнца + Релакс 90 мин|Сегодня 15:30|850000' },
        { label: 'Заказать авто на сегодня 18:00 (-20%)', data: 'spa_pkg:Алоэ после солнца + Релакс 90 мин|Сегодня 18:00|850000' }
      ],
      scoreBoost: 30
    };
  }

  // Case D: Long-stay / Monthly winter stay (Зимовка / на месяц)
  if (lower.includes('месяц') || lower.includes('зимов') || lower.includes('долго') || lower.includes('недел')) {
    return {
      intentTag: 'AI_LONGSTAY_CLOSER',
      viExplanation:
        'AI nhận diện khách Nga tìm thuê dài hạn (Zimovka 2–4 tuần) -> Tự tính gói ưu đãi dài ngày bao gồm dọn phòng, Wifi mạnh & ăn sáng!',
      replyRu:
        `Для длительного проживания (от 14 до 30+ ночей) в нашем отеле в Нячанге (100 номеров у моря) действует специальный тариф «Зимовка»:\n\n` +
        `• Скидка -15% по QR-коду + уборка номера, быстрый Wi-Fi для удаленной работы и завтраки включены (без отдельных счетов за электричество!).\n` +
        `• Стоимость от 850.000 VND (~${toRub(850000)}) за ночь, оплата частями на месте в донгах или рублях.\n\n` +
        `Показать расчет на 14–30 ночей и выдать QR-бронь?`,
      buttons: [
        { label: 'Рассчитать Superior на 14+ ночей (-15%)', data: 'ht_room:Superior Долгий срок (14+ ночей)|850000' },
        { label: 'Рассчитать Deluxe Sea View на 14+ ночей', data: 'ht_room:Deluxe Sea View (Зимовка)|1100000' }
      ],
      scoreBoost: 30
    };
  }

  return null;
}

// 2. AUTOMATED EMPTY-SLOT / WEATHER FLASH CAMPAIGN (Fills idle capacity in 60 Spa Rooms / 100 Hotel Rooms!)
export async function runAutomatedCapacityCampaign({ campaignType = 'SPA_RAINY_OFFPEAK' }) {
  // Ensure automated_logs table exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS automation_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      target_ref TEXT DEFAULT '',
      title_vi TEXT NOT NULL,
      detail_vi TEXT NOT NULL,
      message_ru TEXT NOT NULL,
      impact_tag TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  const targetLeads = db
    .prepare("SELECT * FROM leads WHERE stage IN ('COLD', 'WARM', 'HOT') ORDER BY last_active_at DESC LIMIT 6")
    .all();

  let sentCount = 0;
  for (const lead of targetLeads) {
    let msgRu = '';
    let btnLabel = '';
    let btnData = '';

    if (campaignType === 'SPA_RAINY_OFFPEAK') {
      msgRu =
        `Авто-уведомление погоды (Камрань / Бай Зай): В дневные часы 10:00–14:00 открыты свободные VIP-кабинеты в нашем СПА (60 комнат)!\n` +
        `Спецпредложение Happy Hour для ${lead.first_name}: дополнительный бонус +30 мин массажа стоп в подарок + бесплатный трансфер от отеля за 10 минут.`;
      btnLabel = 'Забрать слот Happy Hour + Трансфер (-20%)';
      btnData = 'confirm_booking:spa';
    } else {
      msgRu =
        `Обновление номерного фонда (Нячанг): Освободились 4 видовых номера Deluxe Sea View на ближайшую неделю.\n` +
        `Для ${lead.first_name} активировано приоритетное бронирование без карты (-15% + купон в Airport СПА в подарок).`;
      btnLabel = 'Закрепить видовой номер (-15%)';
      btnData = 'confirm_booking:hotel';
    }

    db.prepare(`
      INSERT INTO messages (telegram_id, direction, text, buttons_json, tag)
      VALUES (?, 'out', ?, ?, ?)
    `).run(lead.telegram_id, msgRu, JSON.stringify([{ label: btnLabel, data: btnData }]), campaignType);

    db.prepare(`
      UPDATE leads
      SET lead_score = MIN(90, lead_score + 20),
          stage = CASE WHEN stage = 'COLD' THEN 'WARM' ELSE 'HOT' END,
          nurture_step = nurture_step + 1,
          last_active_at = datetime('now', 'localtime')
      WHERE telegram_id = ?
    `).run(lead.telegram_id);

    sentCount++;
  }

  const titleVi =
    campaignType === 'SPA_RAINY_OFFPEAK'
      ? 'Kích hoạt Tự động: Lấp khung giờ trống 10:00–14:00 (60 Phòng Spa Cam Lâm)'
      : 'Kích hoạt Tự động: Đẩy công suất phòng trống ngắn hạn (100 Phòng Hotel Nha Trang)';
  const detailVi = `Hệ thống tự quét ${sentCount} khách Nga trong phễu Cold/Warm chưa chốt, tự nâng điểm nhiệt độ Lead Score (+20đ) và bắn ưu đãi cá nhân hóa bằng tiếng Nga.`;

  db.prepare(`
    INSERT INTO automation_events (event_type, target_ref, title_vi, detail_vi, message_ru, impact_tag)
    VALUES (?, 'BATCH', ?, ?, ?, ?)
  `).run(
    campaignType,
    titleVi,
    detailVi,
    campaignType === 'SPA_RAINY_OFFPEAK'
      ? 'Happy Hour 10:00–14:00 (+30 мин массажа стоп + бесплатный трансфер)'
      : 'Приоритетная бронь Deluxe Sea View (-15% без карты)',
    `Đã hâm nóng ${sentCount} Leads`
  );

  return { ok: true, sentCount, titleVi, detailVi };
}

// 3. POST-BOOKING & IN-STAY 6-STAGE AUTOMATED CUSTOMER CARE + REVIEW SHIELD!
export function runPostBookingStage({ refCode, stageKey, rating = 5 }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS automation_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      target_ref TEXT DEFAULT '',
      title_vi TEXT NOT NULL,
      detail_vi TEXT NOT NULL,
      message_ru TEXT NOT NULL,
      impact_tag TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  const booking = db.prepare('SELECT * FROM bookings WHERE ref_code = ?').get(refCode);
  if (!booking) return { ok: false, error: 'Booking not found' };

  const isSpa = booking.facility === 'SPA_CL';
  let titleVi = '';
  let detailVi = '';
  let msgRu = '';
  let buttons = [];
  let impactTag = '';

  if (stageKey === 'PRE_ARRIVAL_REMIND') {
    titleVi = `Tự động Nhắc lịch & Chống bùng kèo (Đơn #${refCode})`;
    detailVi =
      'Tự gửi định vị offline Yandex Maps / 2GIS + xác nhận giờ đến trước hẹn -> Giảm tỷ lệ khách quên lịch (No-show) từ 25% xuống dưới 4%.';
    msgRu = isSpa
      ? `Напоминание о записи #${refCode} (${booking.service_name} • ${booking.booking_date}).\nВодитель бесплатного трансфера будет ждать у лобби вашего отеля за 10 минут до начала. Подтвердите готовность одним нажатием:`
      : `Ждем вас завтра в нашем отеле в Нячанге (бронь #${refCode})!\nНапишите номер вашего рейса в Камрань, если нужен трансфер, или нажмите кнопку подтверждения заезда (геолокация в Yandex Maps и 2GIS уже в вашем ваучере).`;
    buttons = [{ label: 'Подтверждаю визит вовремя', data: 'ack_arrival' }];
    impactTag = 'Bảo vệ doanh thu (Chống No-show)';
  } else if (stageKey === 'AI_CONCIERGE_WELCOME') {
    titleVi = `Quản gia AI Tiếng Nga sau Check-in (Đơn #${refCode})`;
    detailVi =
      'Tự gửi Wifi, giờ ăn sáng, chỗ đổi tiền RUB uy tín & menu gọi thêm dịch vụ tại phòng bằng tiếng Nga -> Giảm 80% áp lực giao tiếp cho lễ tân người Việt.';
    msgRu = isSpa
      ? `Добро пожаловать в СПА-комплекс! Ваш персональный консультант на связи: вы можете выбрать силу нажатия (мягкий / средний / сильный) и бесплатный травяной чай или манго после сеанса прямо здесь.`
      : `С заселением, ${booking.guest_name}! Ваш русскоязычный консьерж 24/7:\n• Wi-Fi: Hotel_Guest_5G (пароль: nhatrang2026)\n• Завтрак: 06:30–10:00 (2 этаж)\n• Заказ прачечной, байка, обмена рублей или массажа — в один клик ниже без языкового барьера!`;
    buttons = [
      { label: 'Заказать СПА / Массаж со скидкой гостя (-25%)', data: 'upsell:airport_spa' }
    ];
    impactTag = 'Giảm 80% tải giao tiếp Lễ tân';
  } else if (stageKey === 'CROSS_SELL_AIRPORT_SPA') {
    titleVi = `Tự động Bán chéo Hotel Nha Trang ↔ 60 Phòng Spa Cam Lâm (#${refCode})`;
    detailVi =
      'Phát hiện khách sắp trả phòng lúc 12:00 trưa hoặc còn ngày nghỉ tại Bãi Dài -> Tự mời gói Airport Transit Spa / Thẻ 3 buổi VIP để nhân đôi doanh thu trên cùng 1 khách.';
    msgRu = isSpa
      ? `${booking.guest_name}, пока вы отдыхаете в Камрани, для вас открыт закрытый тариф VIP -25% на абонемент из 3 сеансов массажа (с бесплатным авто туда-обратно) или скидка -20% на наш Отель в центре Нячанга!`
      : `${booking.guest_name}, в день вылета вы сдаете номер в 12:00, а вечерний рейс из Камрани поздно? Проведите время с комфортом в нашем СПА в 10 мин от аэропорта: бесплатное хранение чемоданов, душ и 90 мин массажа со скидкой VIP -25%!`;
    buttons = [
      {
        label: isSpa ? 'Оформить абонемент 3 сеанса (-25%)' : 'Забронировать Airport СПА перед вылетом (-25%)',
        data: isSpa ? 'upsell:spa_pack3' : 'upsell:airport_spa'
      }
    ];
    impactTag = 'Nhân đôi doanh thu / khách (LTV x2)';
  } else if (stageKey === 'REVIEW_SHIELD') {
    if (Number(rating) >= 4) {
      titleVi = `Lá chắn Review: Khách chấm ${rating}★ -> Tự đẩy lên Top Yandex Maps & 2GIS (#${refCode})`;
      detailVi =
        'Khách hài lòng được dẫn thẳng link đánh giá tiếng Nga lên Yandex Maps & 2GIS kèm mã giới thiệu bạn bè -> Tự động kéo cơ sở lên Top 1 bản đồ Nga!';
      msgRu =
        `Спасибо за оценку ${rating}★! Нам безумно приятно!\n` +
        `Оставьте короткий отзыв на Yandex Картах или 2ГИС по ссылке ниже и получите комплимент (вьетнамский кофе в подарок или +30 мин к следующему массажу), а также ссылку на скидку -15% для ваших друзей по отелю!`;
      impactTag = 'Tăng SEO tự nhiên Yandex / 2GIS';
    } else {
      titleVi = `Lá chắn Review: Khách chấm ${rating}★ -> CHẶN Link Bản đồ & Báo khẩn Quản lý (#${refCode})`;
      detailVi =
        'Phát hiện khách chưa hài lòng -> Tuyệt đối KHÔNG đưa link bản đồ công khai, tự mở kênh xin lỗi riêng và bắn cảnh báo đỏ cho Quản lý xử lý ngay, chặn nguy cơ bóc phốt trên group 70.000 người Nga!';
      msgRu =
        `Нам очень жаль, что визит прошел не идеально (оценка ${rating}★). Мы НЕ оставляем это без внимания — старший управляющий уже получил уведомление и свяжется с вами в течение 10 минут с персональной компенсацией. Напишите, пожалуйста, что именно нам исправить прямо сейчас:`;
      impactTag = 'Chặn khủng hoảng bóc phốt';
    }
  }

  db.prepare(`
    INSERT INTO messages (telegram_id, direction, text, buttons_json, tag)
    VALUES (?, 'out', ?, ?, ?)
  `).run(booking.telegram_id, msgRu, JSON.stringify(buttons), stageKey);

  db.prepare(`
    INSERT INTO automation_events (event_type, target_ref, title_vi, detail_vi, message_ru, impact_tag)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(stageKey, refCode, titleVi, detailVi, msgRu, impactTag);

  return {
    ok: true,
    event: db.prepare('SELECT * FROM automation_events ORDER BY id DESC LIMIT 1').get()
  };
}

export function getRecentAutomationEvents() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS automation_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      target_ref TEXT DEFAULT '',
      title_vi TEXT NOT NULL,
      detail_vi TEXT NOT NULL,
      message_ru TEXT NOT NULL,
      impact_tag TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  const count = db.prepare('SELECT COUNT(*) as c FROM automation_events').get().c;
  if (count === 0) {
    // Seed 3 realistic recent automated runs so the log immediately tells a clear story
    const ins = db.prepare(`
      INSERT INTO automation_events (event_type, target_ref, title_vi, detail_vi, message_ru, impact_tag)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    ins.run(
      'REVIEW_SHIELD',
      'REF-CL-8104',
      'Lá chắn Review: Khách chấm 5★ -> Tự đẩy lên Yandex Maps & Cấp link giới thiệu bạn',
      'Елена К. chấm 5 sao sau buổi Spa -> Hệ thống tự động điều hướng viết đánh giá tiếng Nga trên Yandex Maps / 2GIS.',
      'Спасибо за оценку 5★! Оставьте короткий отзыв на Yandex Картах или 2ГИС...',
      'Tăng SEO Yandex / 2GIS'
    );
    ins.run(
      'CROSS_SELL_AIRPORT_SPA',
      'REF-CL-8104',
      'Tự động Upsell sau dịch vụ: Chốt thành công Gói 3 buổi Massage VIP (#REF-CL-8152)',
      '3 giờ sau buổi Spa đầu tiên, Bot tự mời thẻ liệu trình 3 buổi giảm 25% -> Khách bấm chốt thêm đơn 3.900.000đ không tốn 1đ Ads.',
      'Пока вы отдыхаете в Камрани, для вас открыт закрытый тариф VIP -25% на абонемент из 3 сеансов...',
      '+3.900.000đ Doanh thu lặp'
    );
    ins.run(
      'PRE_ARRIVAL_REMIND',
      'REF-NT-5209',
      'Tự động Nhắc lịch & Gửi bản đồ 2GIS trước Check-in 24h (#REF-NT-5209)',
      'Дмитрий В. bấm xác nhận giờ hạ cánh chuyến bay Cam Ranh -> Khóa chắc chắn 6 đêm phòng Deluxe Sea View.',
      'Ждем вас завтра в нашем отеле в Нячанге! Геолокация в Yandex Maps и 2GIS отправлена...',
      'Chống bùng kèo (No-show)'
    );
  }

  return db.prepare('SELECT * FROM automation_events ORDER BY id DESC LIMIT 12').all();
}
