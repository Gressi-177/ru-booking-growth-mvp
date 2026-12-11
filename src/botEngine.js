import crypto from 'node:crypto';
import { db, computeStage } from './db.js';
import { generateSmartRussianAiReply } from './automationEngine.js';

const HOTEL_COMM_RATE = Number(process.env.HOTEL_COMMISSION_RATE || 0.15);
const SPA_COMM_RATE = Number(process.env.SPA_COMMISSION_RATE || 0.20);

// Optional hook for forwarding outbound messages to real Telegram API
let telegramSender = null;
let opsNotifier = null;

export function registerTelegramAdapters({ sendToUser, sendToOps }) {
  telegramSender = sendToUser;
  opsNotifier = sendToOps;
}

function logMessage(telegramId, direction, text, buttons = [], tag = '') {
  db.prepare(`
    INSERT INTO messages (telegram_id, direction, text, buttons_json, tag)
    VALUES (?, ?, ?, ?, ?)
  `).run(telegramId, direction, text, JSON.stringify(buttons), tag);
}

async function replyToLead(lead, text, buttons = [], tag = '') {
  logMessage(lead.telegram_id, 'out', text, buttons, tag);
  if (telegramSender && !String(lead.telegram_id).startsWith('sim_')) {
    try {
      await telegramSender(lead.telegram_id, text, buttons);
    } catch (err) {
      console.error('[Telegram Send Error]', err.message);
    }
  }
  return { text, buttons, tag };
}

function upsertLeadOnStart({ telegramId, username = '', firstName = 'Гость', startPayload = '', channelType = 'telegram' }) {
  let existing = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(telegramId);

  let utm = {
    click_id: startPayload || '',
    utm_source: 'telegram_direct',
    utm_medium: 'bot_start',
    utm_campaign: 'organic',
    utm_content: startPayload || '',
    utm_term: '',
    target_branch: 'all'
  };

  if (startPayload) {
    const clickRow = db.prepare('SELECT * FROM utm_clicks WHERE click_id = ?').get(startPayload);
    if (clickRow) {
      utm = clickRow;
    } else if (startPayload.startsWith('grp_')) {
      utm.utm_source = 'telegram';
      utm.utm_medium = 'seeding';
      utm.utm_campaign = 'community_post';
      utm.utm_content = startPayload;
    } else if (startPayload.startsWith('ref_')) {
      utm.utm_source = 'guest_referral';
      utm.utm_medium = 'word_of_mouth';
      utm.utm_campaign = 'viral_loop';
      utm.utm_content = startPayload;
    }
  }

  if (!existing) {
    db.prepare(`
      INSERT INTO leads (
        telegram_id, username, first_name, channel_type, first_click_id,
        utm_source, utm_medium, utm_campaign, utm_content, utm_term,
        lead_score, stage, branch, bot_state
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 25, 'COLD', ?, 'CHOOSE_BRANCH')
    `).run(
      telegramId, username, firstName, channelType, utm.click_id,
      utm.utm_source, utm.utm_medium, utm.utm_campaign, utm.utm_content, utm.utm_term || '',
      utm.target_branch === 'all' ? '' : utm.target_branch
    );
    existing = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(telegramId);
  } else {
    db.prepare(`
      UPDATE leads SET last_active_at = datetime('now', 'localtime'), first_name = COALESCE(NULLIF(?, ''), first_name)
      WHERE telegram_id = ?
    `).run(firstName, telegramId);
  }

  return { lead: existing, targetBranch: utm.target_branch };
}

function updateLeadProgress(telegramId, { scoreDelta = 0, state, branch, draftPatch }) {
  const lead = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(telegramId);
  if (!lead) return null;

  const newScore = Math.min(100, (lead.lead_score || 20) + scoreDelta);
  const newStage = computeStage(newScore, lead.stage);
  const currentDraft = JSON.parse(lead.draft_json || '{}');
  const nextDraft = draftPatch ? { ...currentDraft, ...draftPatch } : currentDraft;

  db.prepare(`
    UPDATE leads
    SET lead_score = ?,
        stage = ?,
        branch = COALESCE(?, branch),
        bot_state = COALESCE(?, bot_state),
        draft_json = ?,
        last_active_at = datetime('now', 'localtime')
    WHERE telegram_id = ?
  `).run(
    newScore,
    newStage,
    branch ?? null,
    state ?? null,
    JSON.stringify(nextDraft),
    telegramId
  );

  return db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(telegramId);
}

function generateRefCode(prefix) {
  const num = crypto.randomInt(1000, 9999);
  return `REF-${prefix}-${num}`;
}

export async function handleIncomingBotAction({
  telegramId,
  username = '',
  firstName = 'Гость',
  text = '',
  callbackData = '',
  channelType = 'telegram',
  baseUrl = process.env.BASE_URL || 'http://localhost:3456'
}) {
  const cleanText = (text || '').trim();
  const action = callbackData || cleanText;

  // Log incoming message
  logMessage(telegramId, 'in', callbackData ? `[Нажата кнопка] ${cleanText || callbackData}` : cleanText);

  // 1. Check /start command with UTM payload
  if (cleanText.startsWith('/start')) {
    const parts = cleanText.split(/\s+/);
    const payload = parts[1] || '';
    const { lead, targetBranch } = upsertLeadOnStart({
      telegramId,
      username,
      firstName,
      startPayload: payload,
      channelType
    });

    if (targetBranch === 'spa') {
      return await startSpaFlow(lead);
    }
    if (targetBranch === 'hotel') {
      return await startHotelFlow(lead);
    }

    return await replyToLead(
      lead,
      `🇷🇺 Здравствуйте, ${lead.first_name}! Добро пожаловать в русскоязычный сервис бронирования Нячанг & Камрань 🌴\n\n` +
      `За вашим аккаунтом закреплен персональный купон (источник: ${lead.utm_source}/${lead.utm_content || lead.utm_campaign}):\n` +
      `• 🏨 Скидка 15% на Отель в Нячанге (100 номеров у моря, бронь без карты)\n` +
      `• 🌿 Скидка 20% + Бесплатный трансфер в СПА-комплекс Камрань / Бай Зай (60 кабинетов)\n\n` +
      `Что вас интересует сейчас?`,
      [
        { label: '🏨 Отель в Нячанге (-15%)', data: 'branch:hotel' },
        { label: '🌿 СПА Камрань / Бай Зай (-20% + Трансфер)', data: 'branch:spa' }
      ],
      'WELCOME'
    );
  }

  // Ensure lead exists even if they didn't type /start
  let lead = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(telegramId);
  if (!lead) {
    ({ lead } = upsertLeadOnStart({ telegramId, username, firstName, channelType }));
  }

  // 1.5 Smart Conversational Russian AI Sales Closer for free-text inquiries
  if (!callbackData && cleanText.length > 6) {
    const aiMatch = generateSmartRussianAiReply(cleanText, lead);
    if (aiMatch) {
      lead = updateLeadProgress(telegramId, { scoreDelta: aiMatch.scoreBoost || 25 });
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
      db.prepare(`
        INSERT INTO automation_events (event_type, target_ref, title_vi, detail_vi, message_ru, impact_tag)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        aiMatch.intentTag,
        lead.first_name,
        `AI Chốt Sale Tiếng Nga: Xử lý câu hỏi thực tế của ${lead.first_name}`,
        aiMatch.viExplanation,
        aiMatch.replyRu.slice(0, 220) + '...',
        `Lead Score -> ${lead.lead_score}đ (${lead.stage})`
      );
      return await replyToLead(lead, aiMatch.replyRu, aiMatch.buttons, aiMatch.intentTag);
    }
  }

  // 2. Branch Routing
  if (action === 'branch:hotel') {
    return await startHotelFlow(lead);
  }
  if (action === 'branch:spa') {
    return await startSpaFlow(lead);
  }

  // 3. HOTEL NHA TRANG FLOW (Dates -> Guests -> Budget/Room -> Confirm)
  if (action.startsWith('ht_dates:') || lead.bot_state === 'HT_ASK_DATES') {
    const datesLabel = action.startsWith('ht_dates:') ? action.replace('ht_dates:', '') : cleanText;
    const nightsMap = { '3 ночи (Уже в Нячанге)': 3, '7 ночей (Отпуск)': 7, '14 ночей (Зимовка)': 14 };
    const nights = nightsMap[datesLabel] || 5;
    lead = updateLeadProgress(telegramId, {
      scoreDelta: 15,
      state: 'HT_ASK_GUESTS',
      draftPatch: { datesLabel, nights }
    });
    return await replyToLead(
      lead,
      `Отлично (${datesLabel})! 👍\nПодскажите, сколько человек будет проживать?`,
      [
        { label: '👫 2 взрослых (Пара)', data: 'ht_guests:2 взрослых' },
        { label: '👨‍👩‍👧 Семья с ребенком (3–4 чел.)', data: 'ht_guests:Семья 3-4 чел.' },
        { label: '🧳 1 взрослый', data: 'ht_guests:1 взрослый' }
      ],
      'HT_GUESTS'
    );
  }

  if (action.startsWith('ht_guests:') || lead.bot_state === 'HT_ASK_GUESTS') {
    const guests = action.startsWith('ht_guests:') ? action.replace('ht_guests:', '') : cleanText;
    lead = updateLeadProgress(telegramId, {
      scoreDelta: 15,
      state: 'HT_ASK_BUDGET',
      draftPatch: { guests }
    });
    return await replyToLead(
      lead,
      `Записал (${guests}). Какой вариант номера и бюджета вам ближе? (Цены уже со скидкой -15% по нашему QR-купону):`,
      [
        { label: '🌊 Deluxe Sea View — 1.150.000đ/ночь (~4.500₽)', data: 'ht_room:Deluxe Sea View|1150000' },
        { label: '🛏 Superior Балкон — 850.000đ/ночь (~3.300₽)', data: 'ht_room:Superior Balcony|850000' },
        { label: '🏡 Family Suite (Большой) — 1.600.000đ/ночь (~6.200₽)', data: 'ht_room:Family Suite|1600000' }
      ],
      'HT_BUDGET'
    );
  }

  if (action.startsWith('ht_room:') || lead.bot_state === 'HT_ASK_BUDGET') {
    let roomName = 'Deluxe Sea View';
    let pricePerNight = 1150000;
    if (action.startsWith('ht_room:')) {
      const [rName, rPrice] = action.replace('ht_room:', '').split('|');
      roomName = rName;
      pricePerNight = Number(rPrice || 1150000);
    }
    const draft = JSON.parse(lead.draft_json || '{}');
    const nights = draft.nights || 5;
    const totalVnd = pricePerNight * nights;

    lead = updateLeadProgress(telegramId, {
      scoreDelta: 20,
      state: 'HT_READY_TO_BOOK',
      draftPatch: { roomName, pricePerNight, totalVnd }
    });

    return await replyToLead(
      lead,
      `🏨 Подобрали свободный номер в нашем отеле (Нячанг, 3 мин до пляжа):\n\n` +
      `• Категория: ${roomName}\n` +
      `• Даты / Срок: ${draft.datesLabel || '5 ночей'} (${nights} ноч.)\n` +
      `• Гости: ${draft.guests || '2 взрослых'}\n` +
      `• Итого со скидкой -15%: ${totalVnd.toLocaleString('ru-RU')} VND\n\n` +
      `💳 БЕЗ предоплаты и без зарубежной карты! Оплата на месте (донги / доллары / перевод в рублях).\n` +
      `🎁 БОНУС: Купон -25% в наш СПА в Камрани перед вылетом!\n\n` +
      `Закрепить номер за вами и выдать QR-ваучер?`,
      [
        { label: '✅ Забронировать и получить QR (-15%)', data: 'confirm_booking:hotel' },
        { label: '🤔 Подумаю, напомните позже', data: 'pause_lead:hotel' }
      ],
      'HT_QUOTE'
    );
  }

  // 4. SPA CAM LÂM FLOW (Resort Pickup -> Guests -> Time/Package -> Confirm) - NO BUDGET QUESTION!
  if (action.startsWith('spa_resort:') || lead.bot_state === 'SPA_ASK_RESORT') {
    const resort = action.startsWith('spa_resort:') ? action.replace('spa_resort:', '') : cleanText;
    lead = updateLeadProgress(telegramId, {
      scoreDelta: 20,
      state: 'SPA_ASK_GUESTS',
      draftPatch: { resort }
    });
    return await replyToLead(
      lead,
      `🚐 Бесплатный трансфер от «${resort}» займет всего 7–12 минут!\nСколько человек планирует визит в СПА?`,
      [
        { label: '👫 2 гостя (Для двоих)', data: 'spa_guests:2' },
        { label: '💆‍♀️ 1 гость', data: 'spa_guests:1' },
        { label: '👨‍👩‍👧‍👦 3–4 гостя (Семья / Друзья)', data: 'spa_guests:3' }
      ],
      'SPA_GUESTS'
    );
  }

  if (action.startsWith('spa_guests:') || lead.bot_state === 'SPA_ASK_GUESTS') {
    const countNum = Number(action.replace('spa_guests:', '')) || 2;
    lead = updateLeadProgress(telegramId, {
      scoreDelta: 15,
      state: 'SPA_ASK_PACKAGE',
      draftPatch: { guestsNum: countNum, guests: `${countNum} гостя(ей)` }
    });
    return await replyToLead(
      lead,
      `Выберите программу и удобное время (цены уже со скидкой -20% + бесплатный авто туда-обратно):`,
      [
        { label: '🌿 Арома-релакс 90 мин (Сегодня 15:30) — 750.000đ/чел', data: 'spa_pkg:Арома-релакс 90 мин|Сегодня 15:30|750000' },
        { label: '☀️ Алоэ после солнца + Массаж 90 мин (Сегодня 18:00) — 850.000đ/чел', data: 'spa_pkg:Алоэ после солнца + Массаж 90 мин|Сегодня 18:00|850000' },
        { label: '✈️ Transit Airport СПА + Душ + Багаж (Завтра) — 950.000đ/чел', data: 'spa_pkg:Transit Airport СПА + Душ|Завтра 14:00|950000' }
      ],
      'SPA_MENU'
    );
  }

  if (action.startsWith('spa_pkg:') || lead.bot_state === 'SPA_ASK_PACKAGE') {
    let pkgName = 'Арома-релакс 90 мин';
    let timeSlot = 'Сегодня 15:30';
    let unitPrice = 750000;
    if (action.startsWith('spa_pkg:')) {
      const parts = action.replace('spa_pkg:', '').split('|');
      pkgName = parts[0];
      timeSlot = parts[1];
      unitPrice = Number(parts[2] || 750000);
    }
    const draft = JSON.parse(lead.draft_json || '{}');
    const guestsNum = draft.guestsNum || 2;
    const totalVnd = unitPrice * guestsNum;

    lead = updateLeadProgress(telegramId, {
      scoreDelta: 20,
      state: 'SPA_READY_TO_BOOK',
      draftPatch: { pkgName, timeSlot, unitPrice, totalVnd }
    });

    return await replyToLead(
      lead,
      `🌿 Ваша заявка в СПА-комплекс Камрань (60 приватных кабинетов):\n\n` +
      `• Программа: ${pkgName}\n` +
      `• Время и трансфер: ${timeSlot} (Авто от: ${draft.resort || 'Отель Бай Зай'})\n` +
      `• Гости: ${guestsNum} чел.\n` +
      `• Сумма со скидкой -20%: ${totalVnd.toLocaleString('ru-RU')} VND (оплата на месте: донги / рубли / $)\n\n` +
      `Подтверждаем запись и подачу бесплатного авто?`,
      [
        { label: '✅ Подтвердить запись + Получить QR (-20%)', data: 'confirm_booking:spa' },
        { label: '🤔 Подумаю, напишу позже', data: 'pause_lead:spa' }
      ],
      'SPA_QUOTE'
    );
  }

  // 5. PAUSE -> Enters COLD/WARM Drip Nurture Queue
  if (action.startsWith('pause_lead:')) {
    lead = updateLeadProgress(telegramId, { state: 'NURTURING' });
    return await replyToLead(
      lead,
      `Хорошо, ${lead.first_name}! Ваш купон на скидку сохранен в этом чате 🎁\n` +
      `Если появятся вопросы по оплате рублями или трансферу — просто напишите сюда, я на связи!`,
      [
        { label: '🔥 Вернуться к бронированию со скидкой', data: lead.branch === 'spa' ? 'confirm_booking:spa' : 'confirm_booking:hotel' }
      ],
      'PAUSED_FOR_NURTURE'
    );
  }

  // 6. CONFIRM BOOKING -> Create Tracked #REF-xxxx + QR Pass + Notify Reception + Log Ledger
  if (action.startsWith('confirm_booking:')) {
    const mode = action.replace('confirm_booking:', '');
    return await finalizeBooking({ lead, mode, isRepeat: false, baseUrl });
  }

  // 7. POST-BOOKING UPSELL / CROSS-SELL ONE-CLICK BOOKING (Commission x2!)
  if (action === 'upsell:airport_spa') {
    lead = updateLeadProgress(telegramId, {
      branch: 'spa',
      draftPatch: {
        pkgName: 'VIP Airport Transit СПА 90 мин (-25% для гостей отеля)',
        timeSlot: 'День вылета • 15:00',
        guestsNum: 2,
        resort: 'Трансфер из Отеля Нячанг -> СПА Камрань -> Аэропорт',
        totalVnd: 1425000
      }
    });
    return await finalizeBooking({ lead, mode: 'spa', isRepeat: true, baseUrl });
  }

  if (action === 'upsell:spa_pack3') {
    lead = updateLeadProgress(telegramId, {
      branch: 'spa',
      draftPatch: {
        pkgName: 'VIP Абонемент 3 сеанса массажа (-25%)',
        timeSlot: 'Гибкий график на этой неделе',
        guestsNum: 2,
        resort: 'Бесплатный трансфер от вашего резорта',
        totalVnd: 3600000
      }
    });
    return await finalizeBooking({ lead, mode: 'spa', isRepeat: true, baseUrl });
  }

  // Default fallback in Russian
  return await replyToLead(
    lead,
    `Спасибо за сообщение! Выберите нужное направление ниже, чтобы получить купон на скидку и расчет стоимости за 30 секунд:`,
    [
      { label: '🏨 Отель в Нячанге (-15%)', data: 'branch:hotel' },
      { label: '🌿 СПА Камрань / Бай Зай (-20% + Трансфер)', data: 'branch:spa' }
    ],
    'FALLBACK'
  );
}

async function startHotelFlow(lead) {
  const updated = updateLeadProgress(lead.telegram_id, {
    scoreDelta: 10,
    branch: 'hotel',
    state: 'HT_ASK_DATES'
  });
  return await replyToLead(
    updated,
    `🏨 Наш отель в Нячанге (100 номеров, первая береговая линия, рядом кафе и обменники).\n` +
    `Скидка -15% при бронировании через бота!\n\n` +
    `На какой срок планируете заезд?`,
    [
      { label: '📅 3 ночи (Уже в Нячанге)', data: 'ht_dates:3 ночи (Уже в Нячанге)' },
      { label: '🌴 7 ночей (Отпуск)', data: 'ht_dates:7 ночей (Отпуск)' },
      { label: '☀️ 14 ночей (Зимовка / Длительно)', data: 'ht_dates:14 ночей (Зимовка)' }
    ],
    'HT_START'
  );
}

async function startSpaFlow(lead) {
  const updated = updateLeadProgress(lead.telegram_id, {
    scoreDelta: 10,
    branch: 'spa',
    state: 'SPA_ASK_RESORT'
  });
  return await replyToLead(
    updated,
    `🌿 СПА-комплекс в Камрани / Бай Зай (60 уютных кабинетов, 10 мин от аэропорта и резортов).\n` +
    `🚐 Мы подаем БЕСПЛАТНОЕ авто туда и обратно прямо к вашему отелю!\n\n` +
    `В каком отеле вы сейчас отдыхаете?`,
    [
      { label: '🏖 Selectum Noa / Swandor', data: 'spa_resort:Selectum Noa / Swandor' },
      { label: '🌴 Alma / Mövenpick / Radisson', data: 'spa_resort:Alma / Mövenpick' },
      { label: '✈️ Перед вылетом (Аэропорт Камрань)', data: 'spa_resort:Рядом с Аэропортом CXR' }
    ],
    'SPA_START'
  );
}

async function finalizeBooking({ lead, mode, isRepeat, baseUrl }) {
  const draft = JSON.parse(lead.draft_json || '{}');
  const isSpa = mode === 'spa';
  const refCode = generateRefCode(isSpa ? 'CL' : 'NT');
  const facility = isSpa ? 'SPA_CL' : 'HOTEL_NT';
  const serviceName = isSpa
    ? (draft.pkgName || 'Арома-релакс СПА 90 мин (-20%)')
    : `${draft.roomName || 'Deluxe Sea View'} (${draft.datesLabel || '5 ночей'} • -15%)`;
  const bookingDate = isSpa ? (draft.timeSlot || 'Сегодня 16:00') : (draft.datesLabel || 'Ближайшие даты');
  const guestsCount = draft.guests || `${draft.guestsNum || 2} чел.`;
  const extraInfo = isSpa ? `Đón tại: ${draft.resort || 'Bãi Dài Cam Lâm'}` : 'Giữ phòng không cần thẻ • Trả tại quầy';
  const grossVnd = Number(draft.totalVnd || (isSpa ? 1500000 : 5750000));
  const commRate = isSpa ? SPA_COMM_RATE : HOTEL_COMM_RATE;
  const commVnd = Math.round(grossVnd * commRate);

  db.prepare(`
    INSERT INTO bookings (
      ref_code, telegram_id, guest_name, guest_contact, facility, service_name,
      booking_date, guests_count, extra_info, gross_amount_vnd, commission_rate, commission_vnd,
      utm_source, utm_medium, utm_campaign, utm_content, is_repeat, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')
  `).run(
    refCode,
    lead.telegram_id,
    lead.first_name + (isRepeat ? ' (VIP Repeat)' : ''),
    lead.username ? `@${lead.username}` : lead.telegram_id,
    facility,
    serviceName,
    bookingDate,
    guestsCount,
    extraInfo,
    grossVnd,
    commRate,
    commVnd,
    lead.utm_source,
    isRepeat ? 'bot_post_order_upsell' : lead.utm_medium,
    lead.utm_campaign,
    lead.utm_content,
    isRepeat ? 1 : 0
  );

  db.prepare(`
    UPDATE leads
    SET lead_score = 95, stage = 'BOOKED', bot_state = 'BOOKED_DONE', last_active_at = datetime('now', 'localtime')
    WHERE telegram_id = ?
  `).run(lead.telegram_id);

  const updatedLead = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(lead.telegram_id);
  const voucherUrl = `${baseUrl}/voucher/${refCode}`;
  const opsTrackUrl = `${baseUrl}/track/${refCode}`;

  // Notify Reception Group if configured
  if (opsNotifier) {
    try {
      await opsNotifier({
        refCode,
        facility,
        guestName: updatedLead.first_name,
        serviceName,
        bookingDate,
        guestsCount,
        extraInfo,
        grossVnd,
        opsTrackUrl
      });
    } catch (e) {
      console.error('[Ops Notify Error]', e.message);
    }
  }

  return await replyToLead(
    updatedLead,
    `🎉 БРОНЬ ОФОРМЛЕНА! Ваш код заказа: #${refCode}\n\n` +
    `• Объект: ${isSpa ? 'СПА-комплекс Камрань (Бай Зай)' : 'Отель в Нячанге'}\n` +
    `• Услуга: ${serviceName}\n` +
    `• Время / Даты: ${bookingDate} (${guestsCount})\n` +
    `• Сумма со скидкой: ${grossVnd.toLocaleString('ru-RU')} VND\n\n` +
    `🎫 Ваш персональный QR-ваучер на скидку:\n${voucherUrl}\n\n` +
    `👉 Обязательно покажите этот QR-код на ресепшене при заезде / визите, чтобы активировать скидку! Ресепшен уже подтверждает вашу бронь.`,
    [],
    `BOOKING_CREATED:${refCode}`
  );
}

// Step 3.5: Drip Nurture Trigger (4h / 24h / 72h) to turn COLD -> WARM -> BOOKED
export async function triggerNurtureStep(telegramId, forcedStep = null) {
  const lead = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(telegramId);
  if (!lead) return null;

  const nextStep = forcedStep || Math.min(3, (lead.nurture_step || 0) + 1);
  const isSpa = lead.branch === 'spa';

  let msg = '';
  if (nextStep === 1) {
    msg = isSpa
      ? `🌿 ${lead.first_name}, напоминаем: сегодня в нашем СПА в Камрани есть свободные кабинеты на 15:30 и 18:00!\n🚐 Бесплатный трансфер от вашего отеля в Бай Зай туда и обратно + скидка 20% по вашему купону.`
      : `🏨 ${lead.first_name}, вы смотрели номера в нашем отеле в Нячанге. Напоминаем: для брони НЕ нужна иностранная карта Visa/Mastercard — мы закрепляем номер бесплатно, а оплатить можно на месте (включая перевод в рублях)!`;
  } else if (nextStep === 2) {
    msg = isSpa
      ? `☀️ После пляжа на Бай Зай кожа часто обгорает на солнце! Наш хит среди гостей из России — программа «Свежее Алоэ-Вера + Арома-массаж 90 мин» со скидкой 20% и манговым чаем в подарок 🥭`
      : `⭐ Отзыв наших гостей из Москвы на этой неделе: «Отличный чистый отель в 3 минутах от моря, быстрый Wi-Fi и очень удобно, что помогли с обменом рублей!»\n🎁 При брони от 3 ночей дарим VIP-скидку -25% в наш СПА рядом с аэропортом Камрань!`;
  } else {
    msg = `⏳ ${lead.first_name}, ваш персональный купон на скидку (${isSpa ? '-20% на СПА + трансфер' : '-15% на Отель в Нячанге'}) истекает через 24 часа!\nНажмите кнопку ниже, чтобы зафиксировать скидку за собой бесплатно:`;
  }

  db.prepare(`
    UPDATE leads
    SET nurture_step = ?,
        lead_score = MIN(85, lead_score + 15),
        stage = CASE WHEN stage = 'COLD' THEN 'WARM' ELSE stage END,
        last_active_at = datetime('now', 'localtime')
    WHERE telegram_id = ?
  `).run(nextStep, telegramId);

  const updated = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(telegramId);
  return await replyToLead(
    updated,
    msg,
    [
      {
        label: isSpa ? '✅ Записаться в СПА со скидкой -20%' : '✅ Забронировать номер со скидкой -15%',
        data: isSpa ? 'confirm_booking:spa' : 'confirm_booking:hotel'
      }
    ],
    `NURTURE_STEP_${nextStep}`
  );
}

// Step 5 & 6: Triggered when Reception confirms Reservation or Scans Check-in QR!
export async function updateBookingStatusFromOps(refCode, newStatus, baseUrl = process.env.BASE_URL || 'http://localhost:3456') {
  const booking = db.prepare('SELECT * FROM bookings WHERE ref_code = ?').get(refCode);
  if (!booking) return null;

  if (newStatus === 'RESERVED') {
    db.prepare(`
      UPDATE bookings SET status = 'RESERVED', reserved_at = datetime('now', 'localtime')
      WHERE ref_code = ?
    `).run(refCode);

    const lead = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(booking.telegram_id);
    if (lead) {
      await replyToLead(
        lead,
        `✅ Ресепшен подтвердил вашу бронь #${refCode}!\n` +
        `📍 Геолокация в Yandex Maps / 2GIS отправлена в вашу карточку ваучера: ${baseUrl}/voucher/${refCode}\n` +
        `Ждем вас в назначенное время!`,
        [],
        'OPS_CONFIRMED'
      );
    }
  }

  if (newStatus === 'CHECKED_IN') {
    db.prepare(`
      UPDATE bookings
      SET status = 'CHECKED_IN',
          reserved_at = COALESCE(NULLIF(reserved_at, ''), datetime('now', 'localtime')),
          checked_in_at = datetime('now', 'localtime'),
          post_care_sent = 1
      WHERE ref_code = ?
    `).run(refCode);

    db.prepare(`
      UPDATE leads SET stage = 'CHECKED_IN', lead_score = 100 WHERE telegram_id = ?
    `).run(booking.telegram_id);

    const lead = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(booking.telegram_id);
    if (lead) {
      // Automatic Post-Order Care + Cross-sell / Repeat Upsell to earn 2nd Commission!
      if (booking.facility === 'HOTEL_NT') {
        await replyToLead(
          lead,
          `🌟 Добро пожаловать в наш отель в Нячанге! Ваш QR-купон #${refCode} успешно активирован.\n\n` +
          `🎁 СПЕЦПРЕДЛОЖЕНИЕ ДЛЯ ГОСТЕЙ ОТЕЛЯ:\n` +
          `В день вылета домой вы сдаете номер в 12:00. Перед вечерним рейсом приглашаем в наш СПА-комплекс в Камрани (10 мин от аэропорта): бесплатное хранение чемоданов, душ, 90 мин массажа со скидкой VIP -25%!`,
          [
            { label: '✈️ Забронировать Airport СПА перед вылетом (-25%)', data: 'upsell:airport_spa' }
          ],
          'POST_CARE_CROSS_SELL'
        );
      } else {
        await replyToLead(
          lead,
          `🌿 Спасибо за визит в наш СПА в Камрани по купону #${refCode}! Надеемся, вам понравился массаж.\n\n` +
          `🎁 Пока вы отдыхаете на Бай Зай, только в этом боте для вас открыт VIP-тариф -25% на абонемент из 3 сеансов массажа (с бесплатным трансфером) или скидка -20% на наш Отель в центре Нячанга!`,
          [
            { label: '🔥 Забрать абонемент 3 сеанса СПА (-25%)', data: 'upsell:spa_pack3' },
            { label: '🏨 Посмотреть Отель в центре Нячанга (-20%)', data: 'branch:hotel' }
          ],
          'POST_CARE_REPEAT'
        );
      }
    }
  }

  return db.prepare('SELECT * FROM bookings WHERE ref_code = ?').get(refCode);
}
