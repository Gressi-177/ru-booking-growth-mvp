import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

import { db, seedInitialDemoData } from './db.js';
import {
  handleIncomingBotAction,
  triggerNurtureStep,
  updateBookingStatusFromOps
} from './botEngine.js';
import { startTelegramBotIfConfigured } from './telegramPoller.js';
import { analyzeRussianCommunityMessage } from './radarEngine.js';
import { getCuratedRealLeadsForPitch } from './pitchData.js';
import {
  getRecentAutomationEvents,
  runAutomatedCapacityCampaign,
  runPostBookingStage
} from './automationEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, '..', 'public');
const distDir = path.join(__dirname, '..', 'dist');

const PORT = Number(process.env.PORT || 3456);
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME || 'NhaTrangCamLamVipBot';
const HAS_REAL_BOT = Boolean(process.env.TELEGRAM_BOT_TOKEN);

const VERIFIED_RU_GROUPS = [
  { handle: 'selectumnoa', title: 'Selectum Noa Resort Cam Ranh', members: '906 members, 202 online', target: 'SPA_CL', tactic: 'Mỏ vàng sát vách 60 phòng Spa Cam Lâm! Khách Nga đang ở ngay Selectum Bãi Dài, quét khách than giá spa resort đắt & mời xe đón miễn phí 5 phút.' },
  { handle: 'kamran_chat', title: 'Камрань чат | Вьетнам', members: '486 members, 72 online', target: 'SPA_CL', tactic: 'Chat riêng của khách Nga nghỉ tại Cam Ranh / Bãi Dài — bắt câu hỏi tìm massage, ăn uống, gửi đồ trước giờ bay.' },
  { handle: 'almacamranh', title: 'Alma Resort Cam Ranh', members: '975 subscribers', target: 'SPA_CL', tactic: 'Cộng đồng khách Nga tại Alma Resort Bãi Dài — chạy Telegram Ads gắn thẳng dưới kênh hoặc seeding khéo.' },
  { handle: 'nhatrang_house', title: 'Аренда жилья Нячанг | Вьетнам', members: '3 808 members, 793 online', target: 'HOTEL_NT', tactic: 'CHO ĐĂNG MIỄN PHÍ 2 BÀI/NGÀY (không chèn link group khác) + Quét người đăng "Сниму отель/жилье".' },
  { handle: 'niachang_arenda', title: 'Нячанг недвижимость аренда жильё', members: '4 755 members, 925 online', target: 'HOTEL_NT', tactic: 'Quét khách Nga tự đăng tìm phòng ngắn hạn & trú đông dài ngày cho 100 phòng Hotel Nha Trang.' },
  { handle: 'vietnam_rent', title: 'Вьетнам аренда жильё Нячанг', members: '6 633 members, 1 401 online', target: 'HOTEL_NT', tactic: 'Lọc tin có chữ "Нячанг" + "Сниму / Ищу отель" để chào giữ phòng không cần thẻ Visa.' },
  { handle: 'nyachang_arenda', title: 'Нячанг аренда | жильё квартиры', members: '2 178 subscribers', target: 'HOTEL_NT', tactic: 'Kênh chuyên lưu trú Nha Trang — đặt bài ưu đãi đặt phòng trả bằng RUB / tiền mặt.' },
  { handle: 'Nyachang_Vietnam', title: 'Чат Нячанг 🇻🇳 Вьетнам', members: '71 027 members, 5 928 online', target: 'BOTH', tactic: 'Group Nga lớn nhất Nha Trang! Không spam thô; dùng Tool bắt người hỏi "Посоветуйте отель / спа" để nhảy vào tư vấn.' },
  { handle: 'Vetnamc', title: 'Чат Вьетнам 🇻🇳', members: '41 345 members, 3 154 online', target: 'BOTH', tactic: 'Khách Nga sắp bay sang Cam Ranh hỏi lịch trình & khách sạn mỗi ngày — vợt khách đặt phòng trước chuyến bay.' },
  { handle: 'nyachang_pro', title: 'Нячанг PRO / Вьетнам чат', members: '13 345 members, 2 110 online', target: 'BOTH', tactic: 'Hỏi đáp chất lượng cao + Đặt Telegram Ads hiển thị ngay dưới bài cẩm nang Nha Trang.' },
  { handle: 'NhaTrangchat', title: 'НЯЧАНГ ЧАТ 🇻🇳 ВЬЕТНАМ', members: '8 627 members, 1 474 online', target: 'BOTH', tactic: 'Hệ sinh thái liên kết cả kênh thuê xe & đổi tiền — thuê ghim bài hoặc canh từ khóa khách mới đến.' },
  { handle: 'food_nhatrang', title: 'Время есть: Нячанг', members: '4 430 members, 734 online', target: 'BOTH', tactic: '100% khách Nga đang có mặt tại Nha Trang tìm chỗ ăn chơi & thư giãn.' },
  { handle: 'vncash', title: 'Обмен валют 🇻🇳 Вьетнам', members: '3 005 members, 378 online', target: 'BOTH', tactic: 'Ai vào đây đổi tiền nghĩa là vừa hạ cánh và sẵn tiền tiêu — target Telegram Ads hoặc hợp tác chia 5% với chủ đổi tiền!' },
  { handle: 'bike_nhatrang', title: 'АРЕНДА БАЙКА НЯЧАНГ', members: '2 795 subscribers', target: 'BOTH', tactic: 'Target Telegram Ads vào kênh thuê xe máy của khách Nga tự túc.' }
];

seedInitialDemoData(BASE_URL);

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function sendHtml(res, status, html) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getRequestOrigin(req) {
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
  const host = (req.headers['x-forwarded-host'] || req.headers['host'] || `localhost:${PORT}`).split(',')[0].trim();
  const prefix = (req.headers['x-forwarded-prefix'] || '').split(',')[0].trim().replace(/\/$/, '');
  return `${proto}://${host}${prefix}`;
}

// Render Guest Russian QR E-Voucher Page (/voucher/:refCode) - Clean shadcn Zinc style
async function renderVoucherPage(booking, originUrl = BASE_URL) {
  const trackUrl = `${originUrl}/track/${booking.ref_code}`;
  const qrDataUrl = await QRCode.toDataURL(trackUrl, { width: 240, margin: 1 });
  const isSpa = booking.facility === 'SPA_CL';
  const discountLabel = isSpa ? 'Скидка -20% + Бесплатный трансфер' : 'Скидка -15% на проживание';
  const statusLabelRu =
    booking.status === 'CHECKED_IN'
      ? 'Активирован на ресепшене'
      : booking.status === 'RESERVED'
        ? 'Подтверждено администратором'
        : 'Ожидает подтверждения при визите';

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Ваучер #${escapeHtml(booking.ref_code)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Inter", -apple-system, sans-serif; background: #FAFAFA; color: #09090B; padding: 32px 16px; display: flex; justify-content: center; -webkit-font-smoothing: antialiased; }
    .card { background: #FFFFFF; max-width: 420px; width: 100%; border-radius: 12px; border: 1px solid #E4E4E7; box-shadow: 0 1px 3px rgba(0,0,0,0.04); overflow: hidden; }
    .head { padding: 24px 24px 18px; border-bottom: 1px solid #F4F4F5; text-align: center; }
    .badge { display: inline-block; background: #F4F4F5; color: #18181B; padding: 4px 10px; border-radius: 6px; font-size: 11.5px; font-weight: 600; margin-bottom: 10px; }
    .head h1 { font-size: 19px; font-weight: 600; letter-spacing: -0.015em; margin-bottom: 4px; }
    .head p { font-size: 13px; color: #71717A; }
    .qr-wrap { padding: 24px; text-align: center; border-bottom: 1px dashed #E4E4E7; background: #FAFAFA; }
    .qr-frame { display: inline-block; padding: 10px; background: #FFFFFF; border: 1px solid #E4E4E7; border-radius: 10px; }
    .qr-frame img { width: 200px; height: 200px; display: block; }
    .ref { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 18px; font-weight: 700; margin-top: 12px; color: #09090B; }
    .status { display: inline-block; margin-top: 6px; font-size: 12px; font-weight: 500; color: #3F3F46; background: #FFFFFF; border: 1px solid #E4E4E7; padding: 3px 10px; border-radius: 6px; }
    .details { padding: 20px 24px; font-size: 13.5px; }
    .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #F4F4F5; gap: 12px; }
    .row:last-child { border-bottom: none; }
    .row span:first-child { color: #71717A; }
    .row span:last-child { font-weight: 500; text-align: right; font-variant-numeric: tabular-nums; }
    .actions { display: flex; gap: 8px; padding: 0 24px 24px; }
    .btn { flex: 1; text-align: center; text-decoration: none; height: 38px; line-height: 36px; border-radius: 8px; font-size: 13px; font-weight: 500; border: 1px solid #E4E4E7; background: #FFFFFF; color: #09090B; }
    .btn.primary { background: #18181B; color: #FAFAFA; border-color: #18181B; }
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <div class="badge">${discountLabel}</div>
      <h1>${isSpa ? 'СПА-комплекс Камрань (Бай Зай)' : 'Отель у моря в Нячанге'}</h1>
      <p>Предъявите QR-код администратору на стойке ресепшена</p>
    </div>
    <div class="qr-wrap">
      <div class="qr-frame"><img src="${qrDataUrl}" alt="QR Code" /></div>
      <div class="ref">#${escapeHtml(booking.ref_code)}</div>
      <div class="status">${statusLabelRu}</div>
    </div>
    <div class="details">
      <div class="row"><span>Гость</span><span>${escapeHtml(booking.guest_name)}</span></div>
      <div class="row"><span>Услуга</span><span>${escapeHtml(booking.service_name)}</span></div>
      <div class="row"><span>Дата / Время</span><span>${escapeHtml(booking.booking_date)}</span></div>
      <div class="row"><span>Гостей</span><span>${escapeHtml(booking.guests_count)}</span></div>
      <div class="row"><span>К оплате на месте</span><span><strong>${Number(booking.gross_amount_vnd).toLocaleString('ru-RU')} VND</strong></span></div>
    </div>
    <div class="actions">
      <a class="btn" href="https://yandex.ru/maps/?text=${encodeURIComponent(isSpa ? 'Cam Lam Bai Dai Spa' : 'Nha Trang Beach Hotel')}" target="_blank">Yandex Карты</a>
      <a class="btn primary" href="${trackUrl}">Экран ресепшена</a>
    </div>
  </div>
</body>
</html>`;
}

// Render Vietnamese Reception 1-Tap Tracking Page (/track/:refCode) - Clean shadcn Zinc style
function renderReceptionTrackingPage(booking) {
  const isSpa = booking.facility === 'SPA_CL';
  const isChecked = booking.status === 'CHECKED_IN';
  const isReserved = booking.status === 'RESERVED';
  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Xác nhận lễ tân #${escapeHtml(booking.ref_code)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Inter", -apple-system, sans-serif; background: #FAFAFA; margin: 0; padding: 32px 16px; display: flex; justify-content: center; color: #09090B; -webkit-font-smoothing: antialiased; }
    .card { background: #FFFFFF; max-width: 460px; width: 100%; border-radius: 12px; padding: 24px; border: 1px solid #E4E4E7; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 6px; font-size: 11.5px; font-weight: 500; background: #F4F4F5; color: #18181B; margin-bottom: 10px; }
    h1 { font-size: 18px; font-weight: 600; letter-spacing: -0.015em; margin-bottom: 4px; }
    .sub { font-size: 12.5px; color: #71717A; margin-bottom: 18px; }
    .status-bar { padding: 10px 12px; border-radius: 8px; font-weight: 500; margin-bottom: 18px; font-size: 13px; border: 1px solid #E4E4E7; background: #FAFAFA; display: flex; align-items: center; justify-content: space-between; }
    .status-bar.done { background: #ECFDF5; border-color: #A7F3D0; color: #065F46; }
    .info { border: 1px solid #E4E4E7; border-radius: 10px; padding: 12px 16px; font-size: 13.5px; margin-bottom: 20px; }
    .info div { padding: 7px 0; display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px solid #F4F4F5; }
    .info div:last-child { border-bottom: none; }
    .info span { color: #71717A; }
    .info strong { text-align: right; font-weight: 500; color: #09090B; font-variant-numeric: tabular-nums; }
    button { width: 100%; height: 40px; border-radius: 8px; font-size: 13.5px; font-weight: 500; cursor: pointer; margin-bottom: 8px; font-family: inherit; }
    .btn-outline { background: #FFFFFF; color: #09090B; border: 1px solid #E4E4E7; }
    .btn-outline:hover { background: #F4F4F5; }
    .btn-primary { background: #18181B; color: #FAFAFA; border: 1px solid #18181B; }
    .btn-primary:hover { background: #27272A; }
    .back { display: block; text-align: center; color: #71717A; text-decoration: none; font-size: 12.5px; margin-top: 10px; }
    .back:hover { color: #09090B; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${isSpa ? 'Cơ sở: 60 Phòng Spa Cam Lâm' : 'Cơ sở: 100 Phòng Hotel Nha Trang'}</div>
    <h1>Phiếu đối soát đặt chỗ #${escapeHtml(booking.ref_code)}</h1>
    <div class="sub">Ghi nhận lúc: ${escapeHtml(booking.created_at)}</div>

    <div class="status-bar ${isChecked ? 'done' : ''}">
      <span>Trạng thái</span>
      <strong>${isChecked ? 'Đã xác nhận khách đến quầy' : isReserved ? 'Đã giữ phòng / lịch hẹn' : 'Chờ lễ tân xác nhận'}</strong>
    </div>

    <div class="info">
      <div><span>Khách hàng</span><strong>${escapeHtml(booking.guest_name)}</strong></div>
      <div><span>Liên hệ</span><strong>${escapeHtml(booking.guest_contact)}</strong></div>
      <div><span>Dịch vụ</span><strong>${escapeHtml(booking.service_name)}</strong></div>
      <div><span>Thời gian</span><strong>${escapeHtml(booking.booking_date)}</strong></div>
      <div><span>Số lượng</span><strong>${escapeHtml(booking.guests_count)}</strong></div>
      <div><span>Ghi chú</span><strong>${escapeHtml(booking.extra_info)}</strong></div>
      <div><span>Thanh toán tại quầy</span><strong>${Number(booking.gross_amount_vnd).toLocaleString('vi-VN')} ₫</strong></div>
    </div>

    <button class="btn-outline" onclick="updateStatus('RESERVED')">1. Xác nhận đã giữ chỗ</button>
    <button class="btn-primary" onclick="updateStatus('CHECKED_IN')">2. Xác nhận khách đã đến quầy (Ghi sổ đối soát)</button>
    <a class="back" href="../pitch">Quay về trang Đối tác & Sổ đối soát</a>
  </div>
  <script>
    async function updateStatus(status) {
      const res = await fetch('../api/bookings/${encodeURIComponent(booking.ref_code)}/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) window.location.reload();
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, BASE_URL);
    const pathname = url.pathname;

    // 1. UTM Tracking Bridge (/go?utm_source=...&branch=hotel|spa&sim=1)
    if (req.method === 'GET' && pathname === '/go') {
      const clickId = 'cid_' + crypto.randomBytes(3).toString('hex');
      const utmSource = url.searchParams.get('utm_source') || 'direct';
      const utmMedium = url.searchParams.get('utm_medium') || 'link';
      const utmCampaign = url.searchParams.get('utm_campaign') || 'general';
      const utmContent = url.searchParams.get('utm_content') || '';
      const utmTerm = url.searchParams.get('utm_term') || '';
      const branch = url.searchParams.get('branch') || 'all';
      const forceSim = url.searchParams.get('sim') === '1';

      db.prepare(`
        INSERT INTO utm_clicks (click_id, utm_source, utm_medium, utm_campaign, utm_content, utm_term, target_branch, user_agent)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        clickId,
        utmSource,
        utmMedium,
        utmCampaign,
        utmContent,
        utmTerm,
        branch,
        req.headers['user-agent'] || ''
      );

      if (HAS_REAL_BOT && !forceSim) {
        res.writeHead(302, { Location: `https://t.me/${BOT_USERNAME}?start=${clickId}` });
        res.end();
        return;
      }

      res.writeHead(302, { Location: `./?sim_cid=${clickId}` });
      res.end();
      return;
    }

    // 2. Russian Micro-Landing Page (/promo)
    if (req.method === 'GET' && pathname === '/promo') {
      const html = fs.readFileSync(path.join(publicDir, 'promo.html'), 'utf8');
      return sendHtml(res, 200, html);
    }

    // Serve compiled Vite bundles (dist/assets/*) and static images (public/assets/*)
    if (req.method === 'GET' && pathname.startsWith('/assets/')) {
      const safeName = path.basename(pathname);
      const distAsset = path.join(distDir, 'assets', safeName);
      const pubAsset = path.join(publicDir, 'assets', safeName);
      const filePath = fs.existsSync(distAsset) ? distAsset : fs.existsSync(pubAsset) ? pubAsset : null;
      if (!filePath) return sendHtml(res, 404, 'Not found');

      const ext = path.extname(safeName).toLowerCase();
      const mimeMap = {
        '.js': 'application/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.svg': 'image/svg+xml'
      };
      res.writeHead(200, {
        'Content-Type': mimeMap[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=3600'
      });
      fs.createReadStream(filePath).pipe(res);
      return;
    }

    // 3. Guest QR Voucher Page (/voucher/:refCode)
    if (req.method === 'GET' && pathname.startsWith('/voucher/')) {
      const refCode = decodeURIComponent(pathname.replace('/voucher/', ''));
      const booking = db.prepare('SELECT * FROM bookings WHERE ref_code = ?').get(refCode);
      if (!booking) return sendHtml(res, 404, '<h1>Voucher not found</h1>');
      const html = await renderVoucherPage(booking, getRequestOrigin(req));
      return sendHtml(res, 200, html);
    }

    // 4. Reception 1-Tap Tracking Link (/track/:refCode)
    if (req.method === 'GET' && pathname.startsWith('/track/')) {
      const refCode = decodeURIComponent(pathname.replace('/track/', ''));
      const booking = db.prepare('SELECT * FROM bookings WHERE ref_code = ?').get(refCode);
      if (!booking) return sendHtml(res, 404, '<h1>Booking not found</h1>');
      return sendHtml(res, 200, renderReceptionTrackingPage(booking));
    }

    // 5. API: Dashboard Overview & Monthly Commission Ledger
    if (req.method === 'GET' && pathname === '/api/overview') {
      const totalClicks = db.prepare('SELECT COUNT(*) as c FROM utm_clicks').get().c;
      const leads = db.prepare('SELECT * FROM leads ORDER BY last_active_at DESC').all();
      const bookings = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all();
      const radarAlerts = db.prepare('SELECT * FROM radar_alerts ORDER BY id DESC LIMIT 15').all();

      const checkedInBookings = bookings.filter((b) => b.status === 'CHECKED_IN');
      const pendingBookings = bookings.filter((b) => b.status !== 'CHECKED_IN' && b.status !== 'CANCELLED');

      const confirmedGrossVnd = checkedInBookings.reduce((s, b) => s + b.gross_amount_vnd, 0);
      const confirmedCommissionVnd = checkedInBookings.reduce((s, b) => s + b.commission_vnd, 0);
      const pipelineCommissionVnd = pendingBookings.reduce((s, b) => s + b.commission_vnd, 0);

      const byUtmSource = db.prepare(`
        SELECT
          utm_source,
          COUNT(*) as bookings_count,
          SUM(gross_amount_vnd) as gross_vnd,
          SUM(commission_vnd) as commission_vnd
        FROM bookings
        GROUP BY utm_source
        ORDER BY commission_vnd DESC
      `).all();

      return sendJson(res, 200, {
        config: {
          baseUrl: BASE_URL,
          botUsername: BOT_USERNAME,
          hasRealBot: HAS_REAL_BOT,
          hotelCommRate: Number(process.env.HOTEL_COMMISSION_RATE || 0.15),
          spaCommRate: Number(process.env.SPA_COMMISSION_RATE || 0.20)
        },
        kpis: {
          totalClicks,
          totalLeads: leads.length,
          warmOrHotLeads: leads.filter((l) => l.stage !== 'COLD').length,
          totalBookings: bookings.length,
          checkedInCount: checkedInBookings.length,
          confirmedGrossVnd,
          confirmedCommissionVnd,
          pipelineCommissionVnd
        },
        byUtmSource,
        leads,
        bookings,
        radarAlerts
      });
    }

    // 6. API: Export Monthly Commission Settlement CSV
    if (req.method === 'GET' && pathname === '/api/export-csv') {
      const bookings = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all();
      const header = [
        'Ma_Booking', 'Thoi_Gian_Tao', 'Ten_Khach_Nga', 'Lien_He', 'Co_So',
        'Dich_Vu', 'Lich_Hen', 'Nguon_UTM', 'Chien_Dich_UTM', 'Don_Lap_Lai',
        'Trang_Thai', 'Doanh_Thu_VND', 'Ty_Le_HH', 'Hoa_Hong_VND'
      ];
      const rows = bookings.map((b) => [
        b.ref_code, b.created_at, b.guest_name, b.guest_contact, b.facility,
        b.service_name, b.booking_date, b.utm_source, `${b.utm_campaign}/${b.utm_content}`,
        b.is_repeat ? 'Upsell/Repeat' : 'Don_Dau', b.status,
        b.gross_amount_vnd, `${Math.round(b.commission_rate * 100)}%`, b.commission_vnd
      ]);
      const csv = '\uFEFF' + [header, ...rows]
        .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n');

      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="doi_soat_hoa_hong_thang.csv"'
      });
      res.end(csv);
      return;
    }

    // 7. API: Web Telegram Bot Simulator Messages & Actions
    if (req.method === 'GET' && pathname === '/api/sim/messages') {
      const telegramId = url.searchParams.get('telegram_id') || '';
      const lead = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(telegramId);
      const msgs = db.prepare('SELECT * FROM messages WHERE telegram_id = ? ORDER BY id ASC').all(telegramId);
      return sendJson(res, 200, { lead, messages: msgs });
    }

    if (req.method === 'POST' && pathname === '/api/sim/action') {
      const body = await readJsonBody(req);
      const telegramId = body.telegramId || `sim_${crypto.randomBytes(3).toString('hex')}`;
      const reqOrigin = getRequestOrigin(req);
      const reply = await handleIncomingBotAction({
        telegramId,
        username: body.username || 'ivan_tourist',
        firstName: body.firstName || 'Иван (Тест)',
        text: body.text || '',
        callbackData: body.callbackData || '',
        channelType: 'simulator',
        baseUrl: reqOrigin
      });
      const lead = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(telegramId);
      const messages = db.prepare('SELECT * FROM messages WHERE telegram_id = ? ORDER BY id ASC').all(telegramId);
      return sendJson(res, 200, { telegramId, reply, lead, messages });
    }

    // 8. API: Trigger Cold -> Warm Drip Nurture (+4h / +24h / +72h)
    if (req.method === 'POST' && pathname === '/api/nurture/trigger') {
      const body = await readJsonBody(req);
      const reply = await triggerNurtureStep(body.telegramId, body.step || null);
      const lead = db.prepare('SELECT * FROM leads WHERE telegram_id = ?').get(body.telegramId);
      const messages = db.prepare('SELECT * FROM messages WHERE telegram_id = ? ORDER BY id ASC').all(body.telegramId);
      return sendJson(res, 200, { ok: true, reply, lead, messages });
    }

    // 9. API: Reception Updates Booking Status (RESERVED / CHECKED_IN)
    if (req.method === 'POST' && pathname.startsWith('/api/bookings/') && pathname.endsWith('/status')) {
      const refCode = decodeURIComponent(pathname.replace('/api/bookings/', '').replace('/status', ''));
      const body = await readJsonBody(req);
      const updated = await updateBookingStatusFromOps(refCode, body.status, BASE_URL);
      return sendJson(res, 200, { ok: true, booking: updated });
    }

    // 10. API: Keyword Radar Analyzer (Step 1 Social Listening)
    if (req.method === 'POST' && pathname === '/api/radar/analyze') {
      const body = await readJsonBody(req);
      const result = analyzeRussianCommunityMessage({
        groupName: body.groupName,
        authorName: body.authorName,
        messageText: body.messageText,
        baseUrl: BASE_URL
      });
      return sendJson(res, 200, result);
    }

    // 10.5 Automation Engine APIs (Cold->Warm Flash Campaigns, Post-Booking 6-Stage Care & Review Shield)
    if (req.method === 'GET' && pathname === '/api/automation/events') {
      return sendJson(res, 200, { events: getRecentAutomationEvents() });
    }

    if (req.method === 'POST' && pathname === '/api/automation/capacity-campaign') {
      const body = await readJsonBody(req);
      const result = await runAutomatedCapacityCampaign({
        campaignType: body.campaignType || 'SPA_RAINY_OFFPEAK'
      });
      return sendJson(res, 200, { ...result, events: getRecentAutomationEvents() });
    }

    if (req.method === 'POST' && pathname === '/api/automation/post-booking') {
      const body = await readJsonBody(req);
      const result = runPostBookingStage({
        refCode: body.refCode,
        stageKey: body.stageKey,
        rating: body.rating ?? 5
      });
      return sendJson(res, 200, { ...result, events: getRecentAutomationEvents() });
    }

    // 11. Lead Hunter APIs (/api/hunter/*)
    if (req.method === 'GET' && pathname === '/api/hunter/data') {
      const huntedLeads = db.prepare('SELECT * FROM hunted_leads ORDER BY found_at DESC, id DESC LIMIT 100').all();
      return sendJson(res, 200, { groups: VERIFIED_RU_GROUPS, huntedLeads });
    }

    if (req.method === 'POST' && pathname === '/api/hunter/ingest') {
      const body = await readJsonBody(req);
      db.prepare(`
        INSERT OR IGNORE INTO hunted_leads (found_at, intent, group_handle, group_title, author, direct_dm_url, message_url, text)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        body.found_at || new Date().toISOString(),
        body.intent || 'HOTEL_NT',
        body.group_handle || '@group',
        body.group_title || '',
        body.author || '@guest',
        body.direct_dm_url || '',
        body.message_url || `local_${Date.now()}_${Math.random()}`,
        body.text || ''
      );
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/hunter/refresh-groups') {
      await Promise.all(
        VERIFIED_RU_GROUPS.map(async (g) => {
          try {
            const txt = await fetch(`https://t.me/${g.handle}`, {
              headers: { 'User-Agent': 'Mozilla/5.0' }
            }).then((r) => r.text());
            const extra = txt.match(/<div class="tgme_page_extra">([^<]+)<\/div>/)?.[1]?.trim();
            if (extra) g.members = extra;
          } catch (_) {}
        })
      );
      return sendJson(res, 200, { ok: true, groups: VERIFIED_RU_GROUPS });
    }

    if (req.method === 'GET' && pathname === '/api/pitch/data') {
      const reqOrigin = getRequestOrigin(req);
      const promoUrl = `${reqOrigin}/promo?utm_source=partner_pitch&utm_medium=qr_scan&utm_campaign=vip_demo`;
      const promoQrDataUrl = await QRCode.toDataURL(promoUrl, { width: 240, margin: 1 });
      const realLeads = getCuratedRealLeadsForPitch();
      const bookings = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC LIMIT 12').all();
      return sendJson(res, 200, {
        promoUrl,
        promoQrDataUrl,
        realLeads,
        bookings
      });
    }

    // Serve React + shadcn/ui SPA on /, /pitch, and /hunter
    if (
      req.method === 'GET' &&
      (pathname === '/' || pathname === '/index.html' || pathname === '/pitch' || pathname === '/hunter')
    ) {
      const spaPath = path.join(distDir, 'index.html');
      const html = fs.readFileSync(spaPath, 'utf8');
      return sendHtml(res, 200, html);
    }

    sendHtml(res, 404, '<h1>404 Not Found</h1>');
  } catch (err) {
    console.error('[Server Error]', err);
    sendJson(res, 500, { error: err.message });
  }
});

server.listen(PORT, () => {
  console.log(`✅ [MVP Server] Đang chạy tại: ${BASE_URL}`);
  console.log(`   • Dashboard Đối Soát & Simulator: ${BASE_URL}`);
  console.log(`   • Russian Landing Page (UTM):     ${BASE_URL}/promo?utm_source=yandex&utm_campaign=winter_ru`);
  startTelegramBotIfConfigured(BASE_URL);
});
