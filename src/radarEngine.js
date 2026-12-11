import { db } from './db.js';

const SPA_KEYWORDS = [
  'спа', 'массаж', 'бай зай', 'камрань', 'selectum', 'swandor', 'alma',
  'movenpick', 'mövenpick', 'radisson', 'обгорел', 'алоэ', 'релакс', 'трансфер'
];

const HOTEL_KEYWORDS = [
  'отель', 'жилье', 'жильё', 'номер', 'нячанг', 'у моря', 'первая линия',
  'зимовк', 'апартамент', 'без карты', 'рубл', 'заселен'
];

const NOISE_BLACKLIST = [
  'ищу работу', 'вакансия', 'продам байк', 'сдам байк', 'крипта скам'
];

export function analyzeRussianCommunityMessage({
  groupName = 'Нячанг / Камрань Чат',
  authorName = '@russian_guest',
  messageText = '',
  baseUrl = process.env.BASE_URL || 'http://localhost:3456'
}) {
  const lower = messageText.toLowerCase();

  for (const bad of NOISE_BLACKLIST) {
    if (lower.includes(bad)) {
      return { matched: false, reason: `Bỏ qua tin rao vặt/nhiễu (${bad})` };
    }
  }

  const matchedSpa = SPA_KEYWORDS.filter((k) => lower.includes(k));
  const matchedHotel = HOTEL_KEYWORDS.filter((k) => lower.includes(k));

  if (matchedSpa.length === 0 && matchedHotel.length === 0) {
    return { matched: false, reason: 'Không chứa từ khóa nhu cầu Phòng / Spa' };
  }

  const isSpa = matchedSpa.length >= matchedHotel.length && matchedSpa.some((k) => ['спа', 'массаж', 'бай зай', 'камрань', 'selectum', 'swandor', 'alma', 'обгорел'].includes(k));
  const intent = isSpa ? 'SPA_CL' : 'HOTEL_NT';
  const matchedList = [...new Set(isSpa ? [...matchedSpa, ...matchedHotel] : [...matchedHotel, ...matchedSpa])];

  const groupSlug = groupName
    .toLowerCase()
    .replace(/[^a-zа-я0-9]+/gi, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 24) || 'tg_group';

  const utmLink = isSpa
    ? `${baseUrl}/go?utm_source=radar_group&utm_medium=keyword_reply&utm_campaign=cl_spa_camranh&utm_content=${encodeURIComponent(groupSlug)}&branch=spa`
    : `${baseUrl}/go?utm_source=radar_group&utm_medium=keyword_reply&utm_campaign=nt_hotel_nhatrang&utm_content=${encodeURIComponent(groupSlug)}&branch=hotel`;

  const suggestedReplyRu = isSpa
    ? `Привет! 🌿 Если вы в Камрани / на Бай Зай — очень рекомендую большой СПА-комплекс (60 кабинетов): делают бесплатный трансфер прямо от вашего отеля туда-обратно за 10 минут, цены в 2 раза ниже отельных + в боте дают купон на скидку -20%: ${utmLink}`
    : `Здравствуйте! 🏨 Посмотрите наш отель в Нячанге (100 номеров, 3 минуты до пляжа) — бронирование без зарубежной карты, принимают донги/рубли, а через бот дают скидку -15% и реальные видео номеров: ${utmLink}`;

  const info = db.prepare(`
    INSERT INTO radar_alerts (group_name, author_name, message_text, detected_intent, matched_keywords, suggested_reply_ru, utm_link)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    groupName,
    authorName,
    messageText,
    intent,
    matchedList.join(', '),
    suggestedReplyRu,
    utmLink
  );

  return {
    matched: true,
    alert: db.prepare('SELECT * FROM radar_alerts WHERE id = ?').get(info.lastInsertRowid)
  };
}
