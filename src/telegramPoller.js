import { handleIncomingBotAction, registerTelegramAdapters, updateBookingStatusFromOps } from './botEngine.js';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const OPS_CHAT_ID = process.env.OPS_TELEGRAM_CHAT_ID || '';

let pollingActive = false;
let offset = 0;

async function callTelegramApi(method, payload) {
  if (!BOT_TOKEN) return null;
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return await res.json();
}

export function startTelegramBotIfConfigured(baseUrl) {
  if (!BOT_TOKEN) {
    console.log('ℹ️  [Telegram Bot] TELEGRAM_BOT_TOKEN chưa điền -> Chạy ở chế độ Web Simulator + Dashboard (Điền token vào .env để chạy Bot thật ngay).');
    return false;
  }

  registerTelegramAdapters({
    sendToUser: async (chatId, text, buttons = []) => {
      const reply_markup = buttons.length > 0
        ? { inline_keyboard: buttons.map((b) => [{ text: b.label, callback_data: b.data }]) }
        : undefined;
      await callTelegramApi('sendMessage', { chat_id: chatId, text, reply_markup });
    },
    sendToOps: async (ticket) => {
      if (!OPS_CHAT_ID) return;
      const facilityLabel = ticket.facility === 'SPA_CL' ? '🌿 60 PHÒNG SPA CAM LÂM' : '🏨 100 PHÒNG HOTEL NHA TRANG';
      const msg =
        `🔔 ĐƠN ĐẶT MỚI TỪ KHÁCH NGA: #${ticket.refCode}\n` +
        `• Cơ sở: ${facilityLabel}\n` +
        `• Khách: ${ticket.guestName} (${ticket.guestsCount})\n` +
        `• Dịch vụ: ${ticket.serviceName}\n` +
        `• Lịch hẹn: ${ticket.bookingDate}\n` +
        `• Ghi chú: ${ticket.extraInfo}\n` +
        `• Doanh thu dự kiến: ${ticket.grossVnd.toLocaleString('vi-VN')}đ\n` +
        `🔗 Link Tracking Lễ tân: ${ticket.opsTrackUrl}`;

      await callTelegramApi('sendMessage', {
        chat_id: OPS_CHAT_ID,
        text: msg,
        reply_markup: {
          inline_keyboard: [
            [{ text: '✅ Đã Giữ Phòng / Lịch', callback_data: `ops_reserve:${ticket.refCode}` }],
            [{ text: '🏁 Khách Đã Đến (Chốt Hoa Hồng)', callback_data: `ops_checkin:${ticket.refCode}` }]
          ]
        }
      });
    }
  });

  pollingActive = true;
  console.log('🚀 [Telegram Bot] Đang chạy Long-Polling kết nối Telegram thật...');
  pollLoop(baseUrl);
  return true;
}

async function pollLoop(baseUrl) {
  while (pollingActive) {
    try {
      const data = await callTelegramApi('getUpdates', { offset, timeout: 20 });
      if (data && data.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = update.update_id + 1;
          await processTelegramUpdate(update, baseUrl);
        }
      }
    } catch (err) {
      console.error('[Telegram Poll Error]', err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

async function processTelegramUpdate(update, baseUrl) {
  if (update.message && update.message.text) {
    const from = update.message.from || {};
    await handleIncomingBotAction({
      telegramId: String(update.message.chat.id),
      username: from.username || '',
      firstName: from.first_name || 'Гость',
      text: update.message.text,
      baseUrl
    });
  } else if (update.callback_query) {
    const cb = update.callback_query;
    const data = cb.data || '';
    await callTelegramApi('answerCallbackQuery', { callback_query_id: cb.id });

    // Reception 1-tap buttons inside Reception Telegram Group
    if (data.startsWith('ops_reserve:')) {
      const refCode = data.replace('ops_reserve:', '');
      await updateBookingStatusFromOps(refCode, 'RESERVED', baseUrl);
      await callTelegramApi('sendMessage', {
        chat_id: cb.message.chat.id,
        text: `✅ Đã xác nhận giữ chỗ đơn #${refCode} (Đã báo tự động bằng tiếng Nga cho khách).`
      });
      return;
    }
    if (data.startsWith('ops_checkin:')) {
      const refCode = data.replace('ops_checkin:', '');
      await updateBookingStatusFromOps(refCode, 'CHECKED_IN', baseUrl);
      await callTelegramApi('sendMessage', {
        chat_id: cb.message.chat.id,
        text: `🏁 Đơn #${refCode} đã chuyển sang ĐÃ ĐẾN & GHI NHẬN HOA HỒNG THÁNG!`
      });
      return;
    }

    await handleIncomingBotAction({
      telegramId: String(cb.message.chat.id),
      username: cb.from?.username || '',
      firstName: cb.from?.first_name || 'Гость',
      callbackData: data,
      baseUrl
    });
  }
}
