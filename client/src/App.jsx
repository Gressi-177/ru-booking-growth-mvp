import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Globe,
  Info,
  Layers,
  Play,
  QrCode,
  Radio,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Star,
  ThumbsUp,
  Users,
  Workflow,
  X,
  Zap
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Separator,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  cn
} from './components/ui/shadcn.jsx';

const PITCH_STEPS = [
  {
    id: 1,
    code: 'Mô-đun 01',
    title: 'Bắt sóng & Thu Lead (UTM)',
    subtitle: 'Quét nhu cầu thật trên 28 cộng đồng Nga',
    guideGoal: 'Chứng minh đầu vào: Hệ thống tự bắt sóng khách Nga đang tìm phòng & Spa thật, kèm khóa mã UTM.',
    guideSay:
      '"Khác với chạy quảng cáo mù mờ, hệ thống bên em kết nối thẳng 28 cộng đồng Nga tại Nha Trang – Cam Ranh (165.000+ thành viên) và bản đồ Yandex/2GIS. Đây là 19 khách Nga thật vừa mở miệng hỏi thuê phòng dài ngày và chỗ đi Spa mà máy tự lọc về."'
  },
  {
    id: 2,
    code: 'Mô-đun 02',
    title: 'AI Sales Tiếng Nga 24/7',
    subtitle: 'Xử lý ca khó, tính tỷ giá RUB & ghép Combo',
    guideGoal: 'Điểm ăn tiền số 1: Không chỉ là form đặt phòng, AI trả lời câu hỏi hóc búa như sale người Nga bản xứ.',
    guideSay:
      'Bấm thử 1 trong 3 nút "Tình huống khách hỏi khó" phía trên khung chat: "Lễ tân người Việt không thể chat tiếng Nga lúc 2h sáng. AI của bên em tự quy đổi đồng Rúp sang VNĐ, thấy khách bay hạ cánh 6h sáng chưa nhận được phòng Nha Trang là tự chốt luôn gói ghé 60 phòng Spa Cam Lâm tắm nghỉ buổi sáng rồi trưa về nhận phòng Hotel."'
  },
  {
    id: 3,
    code: 'Mô-đun 03',
    title: 'Auto-Nurture & Lấp giờ trống',
    subtitle: 'Biến Cold thành Warm & Flash-Sale tự động',
    guideGoal: 'Điểm ăn tiền số 2: Vét cạn 80% khách hỏi giá xong im lặng và tự lấp khung giờ thấp điểm của 60 phòng Spa.',
    guideSay:
      'Bấm nút "Chạy Chiến dịch Lấp Giờ Trống Spa 10:00–14:00": "80% khách hỏi giá xong sẽ im lặng đi so sánh. Hệ thống tự chấm điểm nhiệt độ, tự bám đuổi sau 30p – 24h – 72h, và hễ khung 10h–14h trưa Spa vắng khách hoặc trời mưa là máy tự bắn ưu đãi kéo tệp khách lạnh quanh Bãi Dài vào lấp đầy phòng."'
  },
  {
    id: 4,
    code: 'Mô-đun 04',
    title: 'CSKH Sau Đặt & Lá chắn Review',
    subtitle: 'Chống hủy kèo, Quản gia AI, Bán chéo & Lọc 5 sao',
    guideGoal: 'Điểm ăn tiền số 3: Tự động chăm sóc suốt kỳ nghỉ để chống No-show, nhân đôi doanh thu và chặn phốt review xấu.',
    guideSay:
      'Bấm lần lượt các nút kích hoạt bên trái (đặc biệt là 2 nút Khách chấm 5 Sao vs 2 Sao): "Sau khi khách đặt, máy tự nhắc lịch chống bùng kèo, làm lễ tân tiếng Nga gửi Wifi/menu tại phòng, tự bán chéo khách trả phòng Hotel 12h trưa xuống Spa Cam Lâm chờ bay đêm. Đặc biệt: khách chấm 5 sao máy đẩy thẳng lên Top Yandex Maps; khách chấm 1–3 sao máy CHẶN link bản đồ lại và báo Quản lý xử lý nội bộ ngay."'
  },
  {
    id: 5,
    code: 'Mô-đun 05',
    title: 'Đối soát & Dự toán Doanh thu',
    subtitle: 'Sổ cái QR minh bạch & Cam kết 0đ rủi ro',
    guideGoal: 'Chốt ký hợp đồng: Cơ sở cầm 100% tiền tại quầy, cuối tháng mới đối soát trả % phí dịch vụ.',
    guideSay:
      'Kéo thanh trượt doanh thu: "Toàn bộ 4 động cơ tự động hóa trên bên em đầu tư 100%, anh/chị tốn 0đ chi phí cố định và không phải sửa phần mềm PMS hiện tại. Khách đến quầy quét QR thu tiền thật xong, cuối tháng hai bên xuất đúng file đối soát này mới trích % hoa hồng."'
  }
];

const HARD_RUSSIAN_SCENARIOS = [
  {
    id: 'early_flight',
    labelVi: 'Ca khó 1: Bay đêm hạ cánh 6h sáng + có con nhỏ (AI tự ghép Spa Cam Lâm + Hotel)',
    textRu:
      'Здравствуйте! Прилетаем в Камрань в 6:30 утра с двумя детьми, заселение только в 14:00? Где оставить чемоданы и отдохнуть с дороги?'
  },
  {
    id: 'rub_payment',
    labelVi: 'Ca khó 2: Thẻ Nga bị chặn Visa, hỏi chuyển khoản đồng Rúp (Sberbank) & tiền cọc',
    textRu:
      'Подскажите, зарубежной карты нет, только карта Мир и Сбер. Нужна ли предоплата и сколько стоит номер в рублях?'
  },
  {
    id: 'sunburn_resort',
    labelVi: 'Ca khó 3: Khách ở Selectum Bãi Dài bị cháy nắng, hỏi xe đón đi Spa ngay',
    textRu:
      'Мы отдыхаем в Selectum Noa на Бай Зай, сильно обгорели на солнце. Есть ли бесплатный трансфер в СПА на сегодня?'
  }
];

function formatVnd(n) {
  return Number(n || 0).toLocaleString('vi-VN') + ' ₫';
}

const APP_BASE = window.location.pathname.startsWith('/telegram-leads') ? '/telegram-leads' : '';
const apiUrl = (p) => `${APP_BASE}${p}`;

export default function App() {
  const initialMode = window.location.pathname.endsWith('/hunter') ? 'admin' : 'pitch';
  const [mode, setMode] = useState(initialMode);
  const [pitchStep, setPitchStep] = useState(1);
  const [showGuide, setShowGuide] = useState(true);
  const [adminTab, setAdminTab] = useState(window.location.pathname.endsWith('/hunter') ? 'hunter' : 'utm');

  const [brandOpen, setBrandOpen] = useState(false);
  const [brand, setBrand] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('ru_mvp_brand') || 'null');
      if (saved) return saved;
    } catch (_) {}
    return {
      hotelName: 'Azure Bay Hotel Nha Trang',
      hotelRooms: 100,
      hotelPrice: 1150000,
      hotelComm: 15,
      spaName: 'Cam Lâm Oasis Spa',
      spaRooms: 60,
      spaPrice: 850000,
      spaComm: 20
    };
  });

  const [overview, setOverview] = useState(null);
  const [pitchData, setPitchData] = useState(null);
  const [hunterData, setHunterData] = useState({ groups: [], huntedLeads: [] });
  const [autoEvents, setAutoEvents] = useState([]);
  const [leadFilter, setLeadFilter] = useState('ALL');
  const [copiedId, setCopiedId] = useState('');
  const [busyAction, setBusyAction] = useState('');

  // Simulator state
  const [simId, setSimId] = useState('');
  const [simLead, setSimLead] = useState(null);
  const [simMessages, setSimMessages] = useState([]);
  const [freeText, setFreeText] = useState('');
  const chatScrollRef = useRef(null);

  // Selected booking for Post-Booking Lifecycle Step 4
  const [selectedRef, setSelectedRef] = useState('');

  // ROI sliders
  const [roiHotelRooms, setRoiHotelRooms] = useState(22);
  const [roiSpaGuests, setRoiSpaGuests] = useState(38);

  // Admin UTM Builder
  const [utmSource, setUtmSource] = useState('telegram');
  const [utmMedium, setUtmMedium] = useState('seeding');
  const [utmContent, setUtmContent] = useState('nyachang_vietnam');
  const [utmBranch, setUtmBranch] = useState('all');

  async function refreshAllData() {
    const [ovRes, ptRes, htRes, evRes] = await Promise.all([
      fetch(apiUrl('/api/overview')).then((r) => r.json()),
      fetch(apiUrl('/api/pitch/data')).then((r) => r.json()),
      fetch(apiUrl('/api/hunter/data')).then((r) => r.json()),
      fetch(apiUrl('/api/automation/events')).then((r) => r.json())
    ]);
    setOverview(ovRes);
    setPitchData(ptRes);
    setHunterData(htRes);
    setAutoEvents(evRes.events || []);
    if (!selectedRef && ovRes?.bookings?.length) {
      setSelectedRef(ovRes.bookings[0].ref_code);
    }
  }

  async function startBotScenario(branch = 'all', customCid = '') {
    const newId = 'sim_' + Math.random().toString(36).slice(2, 8);
    setSimId(newId);
    const payload =
      customCid ||
      (branch === 'hotel' ? 'cid_demo02' : branch === 'spa' ? 'cid_demo01' : 'grp_nyachang_vip');

    const res = await fetch(apiUrl('/api/sim/action'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telegramId: newId,
        firstName: 'Александр М.',
        username: 'alex_msk',
        text: `/start ${payload}`
      })
    }).then((r) => r.json());

    setSimLead(res.lead);
    setSimMessages(res.messages || []);
    await refreshAllData();
  }

  async function sendSimulatedQuestion(textRu) {
    const activeId = simId || 'sim_' + Math.random().toString(36).slice(2, 8);
    if (!simId) setSimId(activeId);
    setBusyAction('ai_chat');
    const res = await fetch(apiUrl('/api/sim/action'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telegramId: activeId,
        firstName: 'Александр М.',
        text: textRu
      })
    }).then((r) => r.json());
    setSimLead(res.lead);
    setSimMessages(res.messages || []);
    setBusyAction('');
    await refreshAllData();
  }

  async function clickBotButton(callbackData, label) {
    if (!simId) return;
    const res = await fetch(apiUrl('/api/sim/action'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        telegramId: simId,
        text: label,
        callbackData
      })
    }).then((r) => r.json());

    setSimLead(res.lead);
    setSimMessages(res.messages || []);
    await refreshAllData();
    if (res.reply?.tag?.startsWith('BOOKING_CREATED:')) {
      const code = res.reply.tag.replace('BOOKING_CREATED:', '');
      setSelectedRef(code);
    }
  }

  async function sendChatText(e) {
    e?.preventDefault();
    if (!freeText.trim()) return;
    const msg = freeText.trim();
    setFreeText('');
    await sendSimulatedQuestion(msg);
  }

  async function triggerNurture(step = 1, targetTgId = null) {
    const idToUse = targetTgId || simId;
    if (!idToUse) return;
    setBusyAction(`nurture_${step}`);
    const res = await fetch(apiUrl('/api/nurture/trigger'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ telegramId: idToUse, step })
    }).then((r) => r.json());

    if (idToUse === simId) {
      setSimLead(res.lead);
      setSimMessages(res.messages || []);
    }
    setBusyAction('');
    await refreshAllData();
  }

  async function triggerCapacityFlashCampaign(campaignType) {
    setBusyAction(campaignType);
    await fetch(apiUrl('/api/automation/capacity-campaign'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ campaignType })
    });
    setBusyAction('');
    await refreshAllData();
    if (simId) {
      const r = await fetch(apiUrl(`/api/sim/messages?telegram_id=${encodeURIComponent(simId)}`)).then((x) =>
        x.json()
      );
      if (r.messages) {
        setSimLead(r.lead);
        setSimMessages(r.messages);
      }
    }
  }

  async function triggerPostBookingStage(stageKey, rating = 5) {
    const ref = selectedRef || overview?.bookings?.[0]?.ref_code;
    if (!ref) return;
    setBusyAction(`${stageKey}_${rating}`);
    await fetch(apiUrl('/api/automation/post-booking'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refCode: ref, stageKey, rating })
    });
    setBusyAction('');
    await refreshAllData();
  }

  async function updateBookingStatus(refCode, status) {
    await fetch(apiUrl(`/api/bookings/${encodeURIComponent(refCode)}/status`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    await refreshAllData();
    if (simId) {
      const r = await fetch(apiUrl(`/api/sim/messages?telegram_id=${encodeURIComponent(simId)}`)).then((x) =>
        x.json()
      );
      if (r.messages) {
        setSimLead(r.lead);
        setSimMessages(r.messages);
      }
    }
  }

  function copyToClipboard(text, id) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 1800);
  }

  function saveBrand(e) {
    e.preventDefault();
    localStorage.setItem('ru_mvp_brand', JSON.stringify(brand));
    setBrandOpen(false);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const simCid = params.get('sim_cid');
    refreshAllData().then(() => {
      if (simCid) {
        window.history.replaceState({}, '', window.location.pathname);
        setPitchStep(2);
        startBotScenario('all', simCid);
      } else {
        startBotScenario('all');
      }
    });
  }, []);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [simMessages]);

  const filteredRealLeads = useMemo(() => {
    const list = pitchData?.realLeads || [];
    if (leadFilter === 'ALL') return list;
    return list.filter((l) => l.intent === leadFilter);
  }, [pitchData, leadFilter]);

  const latestBooking = useMemo(() => {
    const list = overview?.bookings || [];
    return list[0] || null;
  }, [overview]);

  const activeBookingForCare = useMemo(() => {
    const list = overview?.bookings || [];
    return list.find((b) => b.ref_code === selectedRef) || list[0] || null;
  }, [overview, selectedRef]);

  const leadsByStage = useMemo(() => {
    const all = overview?.leads || [];
    return {
      cold: all.filter((l) => l.stage === 'COLD'),
      warm: all.filter((l) => l.stage === 'WARM' || l.stage === 'HOT'),
      booked: all.filter((l) => l.stage === 'BOOKED' || l.stage === 'CHECKED_IN')
    };
  }, [overview]);

  // ROI Calculations
  const hotelMonthlyGross = roiHotelRooms * brand.hotelPrice * 30;
  const spaMonthlyGross = roiSpaGuests * brand.spaPrice * 30;
  const totalMonthlyGross = hotelMonthlyGross + spaMonthlyGross;
  const totalMonthlyFee = Math.round(
    hotelMonthlyGross * (brand.hotelComm / 100) + spaMonthlyGross * (brand.spaComm / 100)
  );
  const ownerNetMonthly = totalMonthlyGross - totalMonthlyFee;

  const activeStepMeta = PITCH_STEPS.find((s) => s.id === pitchStep) || PITCH_STEPS[0];
  const generatedUtmLink = `${window.location.origin}${APP_BASE}/go?utm_source=${encodeURIComponent(utmSource)}&utm_medium=${encodeURIComponent(utmMedium)}&utm_campaign=ru_direct&utm_content=${encodeURIComponent(utmContent)}&branch=${encodeURIComponent(utmBranch)}`;

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50/70 text-zinc-950">
      {/* TOP HEADER BAR */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-zinc-900 text-zinc-50 flex items-center justify-center shrink-0">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-zinc-950 truncate">
                  {brand.hotelName} & {brand.spaName}
                </span>
                <Badge variant="secondary" className="hidden md:inline-flex">
                  {brand.hotelRooms} Phòng Hotel • {brand.spaRooms} Phòng Spa
                </Badge>
              </div>
              <p className="text-xs text-zinc-500 truncate">
                Hệ điều hành Tự động hóa Khai thác, Nuôi dưỡng & CSKH Khách Nga 24/7
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-lg bg-zinc-100 p-1 border border-zinc-200/80">
              <button
                type="button"
                onClick={() => setMode('pitch')}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer',
                  mode === 'pitch'
                    ? 'bg-white text-zinc-950 shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                )}
              >
                Trình chiếu Đối tác (5 Mô-đun)
              </button>
              <button
                type="button"
                onClick={() => setMode('admin')}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-all cursor-pointer',
                  mode === 'admin'
                    ? 'bg-white text-zinc-950 shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                )}
              >
                Vận hành Nội bộ
              </button>
            </div>

            {mode === 'pitch' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowGuide((v) => !v)}
                title="Bật/tắt gợi ý lời thoại khi đi Pitch"
              >
                {showGuide ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{showGuide ? 'Ẩn lời thoại' : 'Hiện lời thoại'}</span>
              </Button>
            )}

            <Button variant="outline" size="sm" onClick={() => setBrandOpen(true)}>
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Cấu hình cơ sở</span>
            </Button>
          </div>
        </div>
      </header>

      {/* ===================== MODE 1: 5-MODULE AUTOMATION PITCH ===================== */}
      {mode === 'pitch' && (
        <main className="mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 space-y-6 flex-1">
          {/* 5-STEP MODULE NAVIGATION */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {PITCH_STEPS.map((st) => {
              const active = pitchStep === st.id;
              const done = pitchStep > st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setPitchStep(st.id)}
                  className={cn(
                    'text-left rounded-xl border p-3.5 transition-all cursor-pointer',
                    active
                      ? 'border-zinc-900 bg-white ring-1 ring-zinc-900 shadow-xs'
                      : 'border-zinc-200 bg-white hover:border-zinc-300 hover:bg-zinc-50/50'
                  )}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={cn(
                        'text-[11px] font-semibold uppercase tracking-wider',
                        active ? 'text-zinc-950' : 'text-zinc-400'
                      )}
                    >
                      {st.code}
                    </span>
                    <span
                      className={cn(
                        'h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-semibold',
                        active
                          ? 'bg-zinc-900 text-white'
                          : done
                            ? 'bg-zinc-200 text-zinc-800'
                            : 'bg-zinc-100 text-zinc-400'
                      )}
                    >
                      {done ? <Check className="h-3 w-3" /> : st.id}
                    </span>
                  </div>
                  <div className="font-semibold text-xs sm:text-sm text-zinc-950 truncate">{st.title}</div>
                  <div className="text-[11.5px] text-zinc-500 mt-0.5 line-clamp-1">{st.subtitle}</div>
                </button>
              );
            })}
          </div>

          {/* PRESENTER SCRIPT CALLOUT */}
          {showGuide && (
            <div className="rounded-xl border border-zinc-200 bg-zinc-100/70 px-4 py-3.5 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <Info className="h-4 w-4 text-zinc-700 mt-0.5 shrink-0" />
                <div className="space-y-1 text-xs leading-relaxed">
                  <div className="font-semibold text-zinc-900">
                    Điểm chốt với Chủ đầu tư ({activeStepMeta.code}): {activeStepMeta.guideGoal}
                  </div>
                  <p className="text-zinc-600">{activeStepMeta.guideSay}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="text-zinc-400 hover:text-zinc-700 shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* ---------------- MODULE 1: REAL DEMAND & UTM CAPTURE ---------------- */}
          {pitchStep === 1 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <Card className="lg:col-span-5 overflow-hidden flex flex-col justify-between">
                  <div className="grid grid-cols-2 gap-px bg-zinc-200 border-b border-zinc-200">
                    <div className="relative h-36 bg-zinc-100">
                      <img
                        src={apiUrl("/assets/hotel_nhatrang.jpg")}
                        alt={brand.hotelName}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-2.5 text-white">
                        <div className="text-[11px] font-medium opacity-80">{brand.hotelRooms} phòng • Nha Trang</div>
                        <div className="text-xs font-semibold truncate">{brand.hotelName}</div>
                      </div>
                    </div>
                    <div className="relative h-36 bg-zinc-100">
                      <img
                        src={apiUrl("/assets/spa_camlam.jpg")}
                        alt={brand.spaName}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-2.5 text-white">
                        <div className="text-[11px] font-medium opacity-80">{brand.spaRooms} phòng • Cam Lâm</div>
                        <div className="text-xs font-semibold truncate">{brand.spaName}</div>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="text-xs font-semibold text-zinc-900">
                      Hệ sinh thái khép kín nối 100 Phòng Hotel Nha Trang ↔ 60 Phòng Spa Cam Lâm
                    </div>
                    <p className="text-xs text-zinc-500 leading-relaxed">
                      Tự động hóa trọn vòng đời khách Nga: Bắt sóng nhu cầu (gắn UTM) → AI tiếng Nga chốt ca khó & quy
                      đổi RUB → Tự nuôi khách lạnh thành khách ấm → Quản gia CSKH sau đặt, bán chéo giữa 2 cơ sở & lọc
                      Review 5 sao đẩy Top Yandex Maps.
                    </p>
                  </div>
                </Card>

                <div className="lg:col-span-7 grid grid-cols-2 gap-4">
                  <Card className="p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-zinc-500">
                      <span className="text-xs font-medium">Mạng lưới cộng đồng Nga giám sát</span>
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold tracking-tight tabular-nums mt-2">165.000+</div>
                      <p className="text-xs text-zinc-500 mt-1">28 nhóm Nha Trang, Cam Ranh, Selectum, Alma</p>
                    </div>
                  </Card>

                  <Card className="p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-zinc-500">
                      <span className="text-xs font-medium">Khách Nga hỏi đặt mới lọc tự động</span>
                      <Radio className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold tracking-tight tabular-nums mt-2">
                        {pitchData?.realLeads?.length || 19} khách thật
                      </div>
                      <p className="text-xs text-zinc-500 mt-1">AI ngữ pháp Nga loại bỏ 100% bài rao môi giới</p>
                    </div>
                  </Card>

                  <Card className="p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-zinc-500">
                      <span className="text-xs font-medium">Định danh UTM xuyên suốt vào Telegram</span>
                      <Workflow className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold tracking-tight mt-2">100% Attribution</div>
                      <p className="text-xs text-zinc-500 mt-1">Giữ dấu nguồn quảng cáo từ click đầu đến khi trả phòng</p>
                    </div>
                  </Card>

                  <Card className="p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between text-zinc-500">
                      <span className="text-xs font-medium">Tự động hóa sau điểm chạm đầu</span>
                      <Bot className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-2xl font-bold tracking-tight tabular-nums mt-2">85% Tự vận hành</div>
                      <p className="text-xs text-zinc-500 mt-1">Báo giá, nuôi khách lạnh, nhắc lịch, bán chéo, lọc review</p>
                    </div>
                  </Card>
                </div>
              </div>

              <Card>
                <CardHeader className="pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-100">
                  <div>
                    <CardTitle className="text-base">
                      Radar bắt sóng trực tiếp khách Nga đang hỏi Phòng & Spa
                    </CardTitle>
                    <CardDescription className="mt-1">
                      Bấm "Mở bài gốc" để đối chiếu tin nhắn thật trên Telegram của du khách Nga.
                    </CardDescription>
                  </div>
                  <div className="inline-flex rounded-lg border border-zinc-200 p-0.5 bg-zinc-50 shrink-0">
                    {[
                      { k: 'ALL', label: 'Tất cả' },
                      { k: 'HOTEL_NT', label: 'Tìm Khách sạn' },
                      { k: 'SPA_CL', label: 'Tìm Spa / Massage' }
                    ].map((f) => (
                      <button
                        key={f.k}
                        type="button"
                        onClick={() => setLeadFilter(f.k)}
                        className={cn(
                          'px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer',
                          leadFilter === f.k ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-950'
                        )}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-[140px]">Thời gian</TableHead>
                        <TableHead className="w-[165px]">Phân nhóm</TableHead>
                        <TableHead>Tóm tắt nhu cầu (Tiếng Việt) & Tin nhắn gốc</TableHead>
                        <TableHead className="w-[170px]">Khách hàng / Nguồn</TableHead>
                        <TableHead className="w-[130px] text-right">Kiểm chứng</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRealLeads.slice(0, 10).map((item) => (
                        <TableRow key={item.id || item.message_url}>
                          <TableCell className="text-xs text-zinc-500 tabular-nums align-top">
                            {item.found_at}
                          </TableCell>
                          <TableCell className="align-top">
                            <Badge variant={item.intent === 'SPA_CL' ? 'secondary' : 'outline'}>
                              {item.tagVi}
                            </Badge>
                          </TableCell>
                          <TableCell className="align-top space-y-1">
                            <div className="font-medium text-zinc-950 text-sm">
                              {item.viSummary.replace(/^[^\wА-Яа-яÀ-ỹ]+/, '')}
                            </div>
                            <div className="text-xs text-zinc-500 line-clamp-2 italic">
                              "{item.cleanTextRu}"
                            </div>
                          </TableCell>
                          <TableCell className="align-top">
                            <div className="font-medium text-xs text-zinc-900">{item.author}</div>
                            <div className="text-xs text-zinc-500">{item.group_handle}</div>
                          </TableCell>
                          <TableCell className="align-top text-right">
                            <a
                              href={item.message_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-900 hover:underline"
                            >
                              Mở bài gốc
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
                <CardFooter className="border-t border-zinc-100 py-4 flex justify-between items-center bg-zinc-50/40">
                  <span className="text-xs text-zinc-500">
                    Tiếp theo: Xem AI tiếng Nga tự động xử lý các câu hỏi hóc búa và chốt đơn ra sao (không cần nhân sự
                    biết tiếng Nga).
                  </span>
                  <Button onClick={() => setPitchStep(2)}>
                    Sang Mô-đun 02: AI Sales Tiếng Nga 24/7
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            </div>
          )}

          {/* ---------------- MODULE 2: CONVERSATIONAL RUSSIAN AI SALES CLOSER ---------------- */}
          {pitchStep === 2 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Left: QR + Hard Russian Question Scenarios */}
                <Card className="lg:col-span-4 flex flex-col justify-between">
                  <CardHeader className="pb-3">
                    <Badge variant="outline" className="w-fit mb-1">
                      Bấm thử tình huống khó
                    </Badge>
                    <CardTitle className="text-base">AI xử lý câu hỏi tự do & Quy đổi RUB</CardTitle>
                    <CardDescription>
                      Khách Nga hiếm khi chỉ bấm nút — họ hỏi về chuyến bay hạ cánh sớm, trẻ nhỏ, thẻ Mir/Sberbank bị
                      chặn. Bấm thử 1 câu dưới đây để xem AI tự chốt:
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {HARD_RUSSIAN_SCENARIOS.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        disabled={busyAction === 'ai_chat'}
                        onClick={() => sendSimulatedQuestion(sc.textRu)}
                        className="w-full text-left rounded-xl border border-zinc-200 bg-zinc-50/70 hover:bg-zinc-100 p-3 transition-colors cursor-pointer space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-zinc-900">{sc.labelVi}</span>
                          <Play className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
                        </div>
                        <p className="text-[11px] text-zinc-500 line-clamp-2 italic">"{sc.textRu}"</p>
                      </button>
                    ))}

                    <Separator className="my-2" />

                    <div className="flex items-center gap-3 pt-1">
                      {pitchData?.promoQrDataUrl && (
                        <img
                          src={pitchData.promoQrDataUrl}
                          alt="QR Promo"
                          className="w-20 h-20 rounded-lg border border-zinc-200 p-1 shrink-0"
                        />
                      )}
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-zinc-900">Quét QR bằng điện thoại</div>
                        <p className="text-[11px] text-zinc-500">
                          Mở trang đích tiếng Nga của cơ sở ngay trên di động.
                        </p>
                        <a href={pitchData?.promoUrl || apiUrl('/promo')} target="_blank" rel="noreferrer">
                          <Button variant="outline" size="sm" className="h-7 text-xs">
                            <Globe className="h-3 w-3" />
                            Mở trang khách Nga
                          </Button>
                        </a>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Center: AI Russian Telegram Conversation */}
                <Card className="lg:col-span-5 flex flex-col overflow-hidden">
                  <CardHeader className="pb-3 border-b border-zinc-100 flex flex-row items-center justify-between space-y-0">
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-base">AI Sales Closer (Tiếng Nga 24/7)</CardTitle>
                        {simLead && (
                          <Badge variant={simLead.lead_score >= 70 ? 'default' : 'secondary'}>
                            {simLead.stage} • {simLead.lead_score}đ
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="text-xs mt-0.5">
                        Nguồn gắn cứng: <code>{simLead?.utm_source || 'telegram'}</code> /{' '}
                        <code>{simLead?.utm_content || 'nyachang_vip'}</code>
                      </CardDescription>
                    </div>
                    <div className="flex gap-1.5">
                      <Button variant="outline" size="sm" onClick={() => startBotScenario('hotel')}>
                        Luồng Hotel
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => startBotScenario('spa')}>
                        Luồng Spa
                      </Button>
                    </div>
                  </CardHeader>

                  <div
                    ref={chatScrollRef}
                    className="flex-1 bg-zinc-50/80 p-4 overflow-y-auto space-y-3 min-h-[380px] max-h-[430px]"
                  >
                    {simMessages.map((m) => {
                      let btns = [];
                      try {
                        btns = JSON.parse(m.buttons_json || '[]');
                      } catch (_) {}
                      const isOut = m.direction === 'out';
                      return (
                        <div
                          key={m.id}
                          className={cn('flex flex-col', isOut ? 'items-start' : 'items-end')}
                        >
                          <div
                            className={cn(
                              'max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap',
                              isOut
                                ? 'bg-white border border-zinc-200 text-zinc-900 shadow-2xs'
                                : 'bg-zinc-900 text-zinc-50'
                            )}
                          >
                            {m.text}
                          </div>
                          {isOut && btns.length > 0 && (
                            <div className="mt-2 flex flex-col gap-1.5 w-full max-w-[90%]">
                              {btns.map((b, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => clickBotButton(b.data, b.label)}
                                  className="w-full text-left px-3 py-2 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 text-xs font-medium text-zinc-900 transition-colors shadow-2xs cursor-pointer flex items-center justify-between"
                                >
                                  <span>{b.label}</span>
                                  <ArrowRight className="h-3 w-3 text-zinc-400 shrink-0" />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-3 bg-white border-t border-zinc-200">
                    <form onSubmit={sendChatText} className="flex gap-2">
                      <Input
                        value={freeText}
                        onChange={(e) => setFreeText(e.target.value)}
                        placeholder="Gõ bất kỳ câu hỏi tiếng Nga nào (VD: оплата в рублях, прилетаем утром)..."
                        className="text-xs"
                      />
                      <Button type="submit" size="sm">
                        <Send className="h-3.5 w-3.5" />
                      </Button>
                    </form>
                  </div>
                </Card>

                {/* Right: Reception Ticket & Instant QR Pass */}
                <Card className="lg:col-span-3 flex flex-col justify-between">
                  <CardHeader className="border-b border-zinc-100 pb-4">
                    <Badge variant="outline" className="w-fit mb-1">
                      Đầu ra cho Lễ tân
                    </Badge>
                    <CardTitle className="text-base">Phiếu đặt & Thẻ QR</CardTitle>
                    <CardDescription>
                      Lễ tân chỉ nhận đơn đã chốt sạch sẽ bằng tiếng Việt, không phải chat 1 chữ tiếng Nga nào.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 flex-1 flex flex-col justify-between space-y-4">
                    {latestBooking && (
                      <div className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-3.5 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-zinc-950">#{latestBooking.ref_code}</span>
                          <Badge variant={latestBooking.status === 'CHECKED_IN' ? 'success' : 'warning'}>
                            {latestBooking.status === 'CHECKED_IN' ? 'Đã đến quầy' : 'Chờ khách đến'}
                          </Badge>
                        </div>
                        <Separator />
                        <div>
                          <span className="text-zinc-500">Khách: </span>
                          <strong className="text-zinc-900">{latestBooking.guest_name}</strong>
                        </div>
                        <div>
                          <span className="text-zinc-500">Dịch vụ: </span>
                          <span className="font-medium text-zinc-900">{latestBooking.service_name}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500">Thu tại quầy: </span>
                          <strong className="text-zinc-950 tabular-nums">
                            {formatVnd(latestBooking.gross_amount_vnd)}
                          </strong>
                        </div>
                      </div>
                    )}

                    {latestBooking && (
                      <div className="space-y-2">
                        <a
                          href={apiUrl(`/voucher/${encodeURIComponent(latestBooking.ref_code)}`)}
                          target="_blank"
                          rel="noreferrer"
                          className="block"
                        >
                          <Button variant="outline" size="sm" className="w-full">
                            <QrCode className="h-3.5 w-3.5" />
                            Xem Thẻ QR của khách
                          </Button>
                        </a>
                        <a
                          href={apiUrl(`/track/${encodeURIComponent(latestBooking.ref_code)}`)}
                          target="_blank"
                          rel="noreferrer"
                          className="block"
                        >
                          <Button variant="outline" size="sm" className="w-full">
                            <ExternalLink className="h-3.5 w-3.5" />
                            Màn hình Lễ tân 1 chạm
                          </Button>
                        </a>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-between items-center pt-1">
                <Button variant="outline" onClick={() => setPitchStep(1)}>
                  <ArrowLeft className="h-4 w-4" />
                  Mô-đun 01
                </Button>
                <Button onClick={() => setPitchStep(3)}>
                  Sang Mô-đun 03: Tự động Nuôi Cold → Warm & Lấp giờ trống
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* ---------------- MODULE 3: COLD -> WARM NURTURE & EMPTY-SLOT AUTO-FILLER ---------------- */}
          {pitchStep === 3 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Capacity Gap & 1-Click Automation Campaigns */}
                <Card className="lg:col-span-6">
                  <CardHeader>
                    <Badge variant="outline" className="w-fit mb-1">
                      Tự động lấp công suất rỗng
                    </Badge>
                    <CardTitle className="text-base">
                      Biểu đồ Công suất & Kích hoạt Chiến dịch Nuôi Lead Tự động
                    </CardTitle>
                    <CardDescription>
                      Khi khung giờ buổi trưa của 60 phòng Spa Cam Lâm vắng khách hoặc khách hỏi phòng Hotel rồi im lặng,
                      hệ thống tự động bắn kịch bản hâm nóng tệp Cold/Warm Leads.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    {/* Visual Slot Utilization Bars */}
                    <div className="rounded-xl border border-zinc-200 p-4 space-y-3 bg-zinc-50/50">
                      <div className="text-xs font-semibold text-zinc-900">
                        Trạng thái lấp đầy công suất trong ngày (Thời gian thực)
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-600">60 Phòng Spa Cam Lâm • Ca trưa (10:00 – 14:00)</span>
                          <span className="font-semibold text-amber-700 tabular-nums">26% (Đang trống 44 phòng)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-zinc-200 overflow-hidden">
                          <div className="h-full bg-amber-500 rounded-full" style={{ width: '26%' }} />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-600">60 Phòng Spa Cam Lâm • Ca chiều tối (15:00 – 20:00)</span>
                          <span className="font-semibold text-zinc-900 tabular-nums">78% (47/60 phòng)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-zinc-200 overflow-hidden">
                          <div className="h-full bg-zinc-900 rounded-full" style={{ width: '78%' }} />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-600">100 Phòng Hotel Nha Trang • Quỹ phòng 7 ngày tới</span>
                          <span className="font-semibold text-zinc-900 tabular-nums">64% (Còn trống 36 phòng)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-zinc-200 overflow-hidden">
                          <div className="h-full bg-zinc-900 rounded-full" style={{ width: '64%' }} />
                        </div>
                      </div>
                    </div>

                    {/* Automation Campaign Triggers */}
                    <div className="space-y-2.5">
                      <div className="text-xs font-semibold text-zinc-900">
                        Bấm chạy thử Workflow tự động hâm nóng tệp khách chưa đặt:
                      </div>
                      <Button
                        className="w-full justify-between"
                        disabled={busyAction === 'SPA_RAINY_OFFPEAK'}
                        onClick={() => triggerCapacityFlashCampaign('SPA_RAINY_OFFPEAK')}
                      >
                        <span className="flex items-center gap-2">
                          <Zap className="h-4 w-4" />
                          Kích hoạt Auto-Fill: Lấp 44 phòng Spa trống ca 10:00–14:00 (Happy Hour)
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="outline"
                        className="w-full justify-between"
                        disabled={busyAction === 'HOTEL_WEEKEND_FILL'}
                        onClick={() => triggerCapacityFlashCampaign('HOTEL_WEEKEND_FILL')}
                      >
                        <span className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          Kích hoạt Chuỗi bám đuổi khách hỏi Hotel chưa chốt (+24h / Giữ phòng 0đ cọc)
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Right: Cold -> Warm -> Booked Pipeline */}
                <Card className="lg:col-span-6">
                  <CardHeader>
                    <Badge variant="outline" className="w-fit mb-1">
                      Lead Scoring tự động (0 → 100 điểm)
                    </Badge>
                    <CardTitle className="text-base">Phễu chuyển hóa Cold Leads → Warm Leads → Đặt chỗ</CardTitle>
                    <CardDescription>
                      Mọi hành vi hỏi giá, mở xem phòng hoặc nhận tin nuôi dưỡng đều tự động cộng điểm nhiệt độ.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-xl border border-zinc-200 p-3 bg-zinc-50">
                        <div className="text-xs text-zinc-500">Cold Leads</div>
                        <div className="text-xl font-bold tabular-nums mt-1">{leadsByStage.cold.length}</div>
                        <div className="text-[11px] text-zinc-400">Mới hỏi giá (0–44đ)</div>
                      </div>
                      <div className="rounded-xl border border-zinc-200 p-3 bg-white">
                        <div className="text-xs text-zinc-600 font-medium">Warm / Hot Leads</div>
                        <div className="text-xl font-bold tabular-nums mt-1">{leadsByStage.warm.length}</div>
                        <div className="text-[11px] text-zinc-500">Đã hâm nóng (45–89đ)</div>
                      </div>
                      <div className="rounded-xl border border-zinc-900 p-3 bg-zinc-900 text-zinc-50">
                        <div className="text-xs text-zinc-300">Đã Chốt Đặt QR</div>
                        <div className="text-xl font-bold tabular-nums mt-1">{leadsByStage.booked.length}</div>
                        <div className="text-[11px] text-zinc-400">Sẵn sàng đến quầy</div>
                      </div>
                    </div>

                    <div className="border border-zinc-200 rounded-xl overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Khách Nga</TableHead>
                            <TableHead>Nguồn UTM gốc</TableHead>
                            <TableHead>Nhiệt độ</TableHead>
                            <TableHead className="text-right">Bắn tin lẻ</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(overview?.leads || []).slice(0, 5).map((l) => (
                            <TableRow key={l.telegram_id}>
                              <TableCell className="font-medium text-xs">{l.first_name}</TableCell>
                              <TableCell className="text-xs text-zinc-500 font-mono">
                                {l.utm_source}/{l.utm_content || l.utm_campaign}
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant={
                                    l.stage === 'CHECKED_IN' || l.stage === 'BOOKED'
                                      ? 'success'
                                      : l.stage === 'COLD'
                                        ? 'outline'
                                        : 'warning'
                                  }
                                >
                                  {l.stage} • {l.lead_score}đ
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 text-xs"
                                  onClick={() => triggerNurture(2, l.telegram_id)}
                                >
                                  Đốt ấm (+24h)
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-between items-center">
                <Button variant="outline" onClick={() => setPitchStep(2)}>
                  <ArrowLeft className="h-4 w-4" />
                  Mô-đun 02
                </Button>
                <Button onClick={() => setPitchStep(4)}>
                  Sang Mô-đun 04: Tự động CSKH Sau Đặt & Lá chắn Review
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* ---------------- MODULE 4: POST-BOOKING CARE & SMART REVIEW SHIELD ---------------- */}
          {pitchStep === 4 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: 4 Automated Post-Order Lifecycle Triggers */}
                <Card className="lg:col-span-6">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">Chăm sóc tự động sau khi đặt & order</Badge>
                      <Select
                        value={selectedRef}
                        onChange={(e) => setSelectedRef(e.target.value)}
                        className="w-44 h-8 text-xs font-mono"
                      >
                        {(overview?.bookings || []).map((b) => (
                          <option key={b.ref_code} value={b.ref_code}>
                            #{b.ref_code} ({b.guest_name.slice(0, 12)})
                          </option>
                        ))}
                      </Select>
                    </div>
                    <CardTitle className="text-base mt-2">
                      Chuỗi Quản gia Tự động & Lá chắn Bảo vệ Thương hiệu
                    </CardTitle>
                    <CardDescription>
                      Chọn một đơn đặt chỗ và bấm chạy thử 4 kịch bản tự động giúp giữ khách, giảm tải lễ tân, bán chéo
                      nhân đôi doanh thu và đẩy SEO bản đồ Nga.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="rounded-xl border border-zinc-200 p-3.5 flex items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-zinc-950">
                          1. Trước giờ đến 24h: Nhắc lịch & Gửi bản đồ offline 2GIS / Yandex
                        </div>
                        <p className="text-xs text-zinc-500">
                          Giảm tỷ lệ khách đặt không cọc bị quên lịch (No-show) từ 25% xuống dưới 4%.
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => triggerPostBookingStage('PRE_ARRIVAL_REMIND')}
                      >
                        Chạy thử
                      </Button>
                    </div>

                    <div className="rounded-xl border border-zinc-200 p-3.5 flex items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-zinc-950">
                          2. Vừa Check-in xong: Quản gia AI tiếng Nga phục vụ trong kỳ nghỉ
                        </div>
                        <p className="text-xs text-zinc-500">
                          Tự gửi Wifi, giờ ăn sáng, menu gọi thêm giặt ủi / Spa tại phòng không cần lễ tân biết tiếng Nga.
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => triggerPostBookingStage('AI_CONCIERGE_WELCOME')}
                      >
                        Chạy thử
                      </Button>
                    </div>

                    <div className="rounded-xl border border-zinc-200 p-3.5 flex items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-zinc-950">
                          3. Trước ngày về 18h: Bán chéo 100 Hotel Nha Trang → 60 Spa Cam Lâm
                        </div>
                        <p className="text-xs text-zinc-500">
                          Mời khách trả phòng 12:00 trưa ghé khu Spa sát sân bay Cam Ranh gửi hành lý, tắm & massage.
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => triggerPostBookingStage('CROSS_SELL_AIRPORT_SPA')}
                      >
                        Chạy thử
                      </Button>
                    </div>

                    <div className="rounded-xl border border-zinc-900 bg-zinc-50 p-4 space-y-3">
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-zinc-950 flex items-center gap-1.5">
                          <ShieldCheck className="h-4 w-4" />
                          4. Sau dịch vụ 2h: "Lá chắn Review" (Đẩy 5 Sao lên Yandex Maps / Chặn 1–3 Sao)
                        </div>
                        <p className="text-xs text-zinc-500">
                          Bấm thử cả 2 trường hợp để thấy cách hệ thống tự kéo Top bản đồ Nga và chặn khủng hoảng truyền
                          thông trên các group 70.000 người:
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <Button
                          size="sm"
                          onClick={() => triggerPostBookingStage('REVIEW_SHIELD', 5)}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                          Khách chấm 5★ (Đẩy Yandex)
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => triggerPostBookingStage('REVIEW_SHIELD', 2)}
                        >
                          <ShieldAlert className="h-3.5 w-3.5" />
                          Khách chấm 2★ (Chặn phốt)
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Right: Live Automation Execution Audit Stream */}
                <Card className="lg:col-span-6">
                  <CardHeader className="border-b border-zinc-100 pb-4">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary">Nhật ký Tự động hóa thời gian thực</Badge>
                      <Activity className="h-4 w-4 text-zinc-400" />
                    </div>
                    <CardTitle className="text-base mt-2">Luồng tác vụ máy vừa tự động thực thi</CardTitle>
                    <CardDescription>
                      Mỗi hành động nuôi khách, nhắc lịch, bán chéo và lọc đánh giá đều được hệ thống xử lý và ghi vết.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3 max-h-[500px] overflow-y-auto">
                    {autoEvents.map((ev) => {
                      const isCrisisBlock = ev.impact_tag?.includes('Chặn khủng hoảng');
                      return (
                        <div
                          key={ev.id}
                          className={cn(
                            'rounded-xl border p-3.5 space-y-1.5 text-xs',
                            isCrisisBlock
                              ? 'border-amber-300 bg-amber-50/50'
                              : 'border-zinc-200 bg-white'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-zinc-950">{ev.title_vi}</span>
                            <Badge variant={isCrisisBlock ? 'warning' : 'secondary'} className="shrink-0">
                              {ev.impact_tag}
                            </Badge>
                          </div>
                          <p className="text-zinc-600 leading-relaxed">{ev.detail_vi}</p>
                          <div className="rounded-lg bg-zinc-50 border border-zinc-200/80 px-2.5 py-2 text-[11px] text-zinc-500 italic line-clamp-2">
                            Tin nhắn tiếng Nga đã gửi: "{ev.message_ru}"
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-between items-center">
                <Button variant="outline" onClick={() => setPitchStep(3)}>
                  <ArrowLeft className="h-4 w-4" />
                  Mô-đun 03
                </Button>
                <Button onClick={() => setPitchStep(5)}>
                  Sang Mô-đun 05: Sổ đối soát & Dự toán Doanh thu
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* ---------------- MODULE 5: MONTHLY RECONCILIATION & ROI CALCULATOR ---------------- */}
          {pitchStep === 5 && (
            <div className="space-y-6">
              {/* ROI Calculator Top */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <Card className="lg:col-span-7">
                  <CardHeader>
                    <CardTitle className="text-base">Dự toán Doanh thu tăng thêm hàng tháng</CardTitle>
                    <CardDescription>
                      Ước tính dòng tiền thuần mang về cho cơ sở nhờ kết hợp kéo khách mới + nuôi khách lạnh + bán chéo
                      tự động giữa Nha Trang và Cam Lâm.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-3">
                      <div className="flex justify-between items-baseline">
                        <label className="text-sm font-medium text-zinc-900">
                          Số phòng lấp thêm mỗi đêm tại {brand.hotelName} (trên {brand.hotelRooms} phòng)
                        </label>
                        <span className="text-base font-bold tabular-nums text-zinc-950">
                          {roiHotelRooms} phòng / đêm
                        </span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max={brand.hotelRooms}
                        value={roiHotelRooms}
                        onChange={(e) => setRoiHotelRooms(Number(e.target.value))}
                        className="shadcn-slider"
                      />
                      <div className="flex justify-between text-xs text-zinc-500">
                        <span>Đơn giá trung bình: {formatVnd(brand.hotelPrice)} / đêm</span>
                        <span>Phí hiệu quả: {brand.hotelComm}%</span>
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-3">
                      <div className="flex justify-between items-baseline">
                        <label className="text-sm font-medium text-zinc-900">
                          Số lượt khách Nga mỗi ngày tại {brand.spaName} (trên {brand.spaRooms} phòng Spa)
                        </label>
                        <span className="text-base font-bold tabular-nums text-zinc-950">
                          {roiSpaGuests} khách / ngày
                        </span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="160"
                        value={roiSpaGuests}
                        onChange={(e) => setRoiSpaGuests(Number(e.target.value))}
                        className="shadcn-slider"
                      />
                      <div className="flex justify-between text-xs text-zinc-500">
                        <span>Chi tiêu trung bình: {formatVnd(brand.spaPrice)} / khách</span>
                        <span>Phí hiệu quả: {brand.spaComm}%</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                      <div className="rounded-lg border border-zinc-200 p-3 bg-zinc-50/50">
                        <div className="text-xs font-semibold text-zinc-900 mb-1">0đ Chi phí cố định</div>
                        <p className="text-xs text-zinc-500">
                          Không tốn phí cài đặt phần mềm hay ứng vốn quảng cáo ban đầu.
                        </p>
                      </div>
                      <div className="rounded-lg border border-zinc-200 p-3 bg-zinc-50/50">
                        <div className="text-xs font-semibold text-zinc-900 mb-1">Độc lập với PMS</div>
                        <p className="text-xs text-zinc-500">
                          Lễ tân chỉ quét QR hoặc bấm xác nhận 1 chạm, không đổi quy trình cũ.
                        </p>
                      </div>
                      <div className="rounded-lg border border-zinc-200 p-3 bg-zinc-50/50">
                        <div className="text-xs font-semibold text-zinc-900 mb-1">Cơ sở thu tiền trước</div>
                        <p className="text-xs text-zinc-500">
                          Thu trực tiếp 100% tại quầy, đối soát vào ngày 01–05 hàng tháng.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="lg:col-span-5 border-zinc-900">
                  <CardHeader className="bg-zinc-900 text-zinc-50 rounded-t-xl">
                    <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                      Doanh thu thuần chủ đầu tư giữ lại / tháng
                    </div>
                    <div className="text-3xl font-bold tracking-tight tabular-nums pt-1">
                      {formatVnd(ownerNetMonthly)}
                    </div>
                    <CardDescription className="text-zinc-400 text-xs">
                      Sau khi đã trừ phí dịch vụ theo hiệu quả thực tế
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-5 space-y-2.5 text-sm">
                    <div className="flex justify-between py-1.5 border-b border-zinc-100">
                      <span className="text-zinc-600">Doanh thu gộp {brand.hotelName}:</span>
                      <span className="font-medium tabular-nums">{formatVnd(hotelMonthlyGross)}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-zinc-100">
                      <span className="text-zinc-600">Doanh thu gộp {brand.spaName}:</span>
                      <span className="font-medium tabular-nums">{formatVnd(spaMonthlyGross)}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-zinc-100">
                      <span className="text-zinc-600">Tổng doanh thu mới tại quầy:</span>
                      <span className="font-semibold tabular-nums">{formatVnd(totalMonthlyGross)}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-zinc-100">
                      <span className="text-zinc-600">Phí dịch vụ đối tác ({brand.hotelComm}% – {brand.spaComm}%):</span>
                      <span className="text-zinc-600 tabular-nums">- {formatVnd(totalMonthlyFee)}</span>
                    </div>
                    <div className="flex justify-between py-2 text-base font-bold text-zinc-950">
                      <span>Thực thu về cơ sở:</span>
                      <span className="tabular-nums">{formatVnd(ownerNetMonthly)}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Monthly Reconciliation Table */}
              <Card>
                <CardHeader className="pb-4 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle className="text-base">Sổ cái đối soát Mã QR định kỳ cuối tháng</CardTitle>
                    <CardDescription className="mt-1">
                      Ghi nhận minh bạch cả đơn đặt lần đầu và đơn khách đặt thêm / bán chéo tự động qua hệ thống.
                    </CardDescription>
                  </div>
                  <a href={apiUrl("/api/export-csv")}>
                    <Button size="sm">
                      <Download className="h-4 w-4" />
                      Xuất báo cáo đối soát Excel (CSV)
                    </Button>
                  </a>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Mã QR đối soát</TableHead>
                        <TableHead>Khách hàng</TableHead>
                        <TableHead>Cơ sở</TableHead>
                        <TableHead>Dịch vụ</TableHead>
                        <TableHead>Trạng thái quầy</TableHead>
                        <TableHead className="text-right">Doanh thu tại quầy</TableHead>
                        <TableHead className="text-right">Phí dịch vụ</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(overview?.bookings || []).map((b) => (
                        <TableRow key={b.ref_code}>
                          <TableCell className="font-mono text-xs font-semibold">
                            <a
                              href={apiUrl(`/voucher/${encodeURIComponent(b.ref_code)}`)}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:underline"
                            >
                              #{b.ref_code}
                            </a>
                            {b.is_repeat ? (
                              <Badge variant="secondary" className="ml-2 text-[10px] px-1.5 py-0">
                                Auto-Upsell
                              </Badge>
                            ) : null}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium text-xs">{b.guest_name}</div>
                            <div className="text-[11px] text-zinc-500">{b.booking_date}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {b.facility === 'SPA_CL' ? brand.spaName : brand.hotelName}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-zinc-700 max-w-[260px]">{b.service_name}</TableCell>
                          <TableCell>
                            {b.status === 'CHECKED_IN' ? (
                              <Badge variant="success">Đã check-in</Badge>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={() => updateBookingStatus(b.ref_code, 'CHECKED_IN')}
                              >
                                Duyệt khách đến
                              </Button>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-medium tabular-nums">
                            {formatVnd(b.gross_amount_vnd)}
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatVnd(b.commission_vnd)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}
        </main>
      )}

      {/* ===================== MODE 2: INTERNAL TEAM ADMIN WORKSPACE ===================== */}
      {mode === 'admin' && (
        <main className="mx-auto max-w-7xl w-full px-4 sm:px-6 py-6 space-y-6 flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold text-zinc-950">Khu vực Vận hành Nội bộ (Agency Team)</h1>
              <p className="text-xs text-zinc-500">
                Quản lý nguồn UTM, danh bạ 14 cộng đồng Telegram Nga và lệnh quét khách thực tế.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setAdminTab('utm')}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer',
                  adminTab === 'utm' ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-950'
                )}
              >
                UTM Builder & Hiệu quả kênh
              </button>
              <button
                type="button"
                onClick={() => setAdminTab('hunter')}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer',
                  adminTab === 'hunter' ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:text-zinc-950'
                )}
              >
                14 Group Nga & Lead Hunter ({hunterData.huntedLeads?.length || 0})
              </button>
            </div>
          </div>

          {adminTab === 'utm' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle className="text-base">Tạo Link Tracking UTM đổ về Bot</CardTitle>
                  <CardDescription>
                    Cổng <code>/go</code> tự động cấp <code>click_id</code> khóa nguồn khách vào ID Telegram vĩnh viễn.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-zinc-700 block mb-1">utm_source</label>
                      <Select value={utmSource} onChange={(e) => setUtmSource(e.target.value)}>
                        <option value="telegram">telegram</option>
                        <option value="yandex">yandex</option>
                        <option value="2gis">2gis</option>
                        <option value="hunter_dm">hunter_dm</option>
                        <option value="rub_partner">rub_partner</option>
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-zinc-700 block mb-1">utm_medium</label>
                      <Select value={utmMedium} onChange={(e) => setUtmMedium(e.target.value)}>
                        <option value="seeding">seeding</option>
                        <option value="cpc">cpc</option>
                        <option value="maps_btn">maps_btn</option>
                        <option value="direct_outreach">direct_outreach</option>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-zinc-700 block mb-1">utm_content</label>
                      <Input value={utmContent} onChange={(e) => setUtmContent(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-zinc-700 block mb-1">Nhánh đích</label>
                      <Select value={utmBranch} onChange={(e) => setUtmBranch(e.target.value)}>
                        <option value="all">Cho khách chọn</option>
                        <option value="hotel">Hotel Nha Trang</option>
                        <option value="spa">Spa Cam Lâm</option>
                      </Select>
                    </div>
                  </div>
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs font-mono break-all text-zinc-700">
                    {generatedUtmLink}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      className="flex-1"
                      onClick={() => copyToClipboard(generatedUtmLink, 'utm_builder')}
                    >
                      {copiedId === 'utm_builder' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copiedId === 'utm_builder' ? 'Đã copy Link' : 'Copy Link UTM'}
                    </Button>
                    <a href={`${generatedUtmLink}&sim=1`}>
                      <Button variant="outline">Bấm chạy thử</Button>
                    </a>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle className="text-base">Hiệu quả Hoa hồng theo Nguồn UTM (Chỉ nội bộ thấy)</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nguồn (utm_source)</TableHead>
                        <TableHead>Số đơn</TableHead>
                        <TableHead className="text-right">Doanh thu</TableHead>
                        <TableHead className="text-right">Hoa hồng</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(overview?.byUtmSource || []).map((u) => (
                        <TableRow key={u.utm_source}>
                          <TableCell className="font-mono text-xs font-semibold">{u.utm_source}</TableCell>
                          <TableCell className="tabular-nums">{u.bookings_count} đơn</TableCell>
                          <TableCell className="text-right tabular-nums">{formatVnd(u.gross_vnd)}</TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">
                            {formatVnd(u.commission_vnd)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}

          {adminTab === 'hunter' && (
            <div className="space-y-6">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Lệnh chạy quét khách Nga thật trên Terminal</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-zinc-950 text-zinc-100 px-4 py-3 font-mono text-xs">
                    <span className="truncate">
                      bash /Users/doantran/.gemini/antigravity/scratch/ru-booking-growth-mvp/hunter/run_hunter.sh
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        copyToClipboard(
                          'bash /Users/doantran/.gemini/antigravity/scratch/ru-booking-growth-mvp/hunter/run_hunter.sh',
                          'cmd_hunter'
                        )
                      }
                    >
                      {copiedId === 'cmd_hunter' ? 'Đã copy' : 'Copy lệnh'}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-4 border-b border-zinc-100">
                  <CardTitle className="text-base">Danh bạ 14 Cộng đồng Telegram Nga đã xác thực</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Group Handle</TableHead>
                        <TableHead>Quy mô</TableHead>
                        <TableHead>Mục tiêu</TableHead>
                        <TableHead>Chiến thuật</TableHead>
                        <TableHead className="text-right">Thao tác</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(hunterData.groups || []).map((g) => {
                        const grpUtm = `${window.location.origin}${APP_BASE}/go?utm_source=telegram&utm_medium=group_seeding&utm_campaign=ru_direct&utm_content=${g.handle}&branch=${g.target === 'SPA_CL' ? 'spa' : g.target === 'HOTEL_NT' ? 'hotel' : 'all'}`;
                        return (
                          <TableRow key={g.handle}>
                            <TableCell>
                              <div className="font-mono text-xs font-semibold">@{g.handle}</div>
                              <div className="text-xs text-zinc-500">{g.title}</div>
                            </TableCell>
                            <TableCell className="text-xs font-medium tabular-nums">{g.members}</TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {g.target === 'SPA_CL'
                                  ? '60 Spa Cam Lâm'
                                  : g.target === 'HOTEL_NT'
                                    ? '100 Hotel Nha Trang'
                                    : 'Hotel & Spa'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs text-zinc-600 max-w-md">{g.tactic}</TableCell>
                            <TableCell className="text-right space-x-2 whitespace-nowrap">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => copyToClipboard(grpUtm, g.handle)}
                              >
                                {copiedId === g.handle ? 'Đã copy' : 'Link UTM'}
                              </Button>
                              <a href={`https://t.me/${g.handle}`} target="_blank" rel="noreferrer">
                                <Button variant="ghost" size="sm">
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Button>
                              </a>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}
        </main>
      )}

      {/* BRAND CUSTOMIZATION MODAL */}
      {brandOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <form onSubmit={saveBrand}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-zinc-100">
                <div>
                  <CardTitle className="text-base">Cấu hình thông tin Cơ sở Đối tác</CardTitle>
                  <CardDescription className="mt-1">
                    Điền tên thật của Hotel & Spa khách hàng trước buổi Pitch.
                  </CardDescription>
                </div>
                <button
                  type="button"
                  onClick={() => setBrandOpen(false)}
                  className="text-zinc-400 hover:text-zinc-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                <div>
                  <label className="text-xs font-medium text-zinc-700 block mb-1">Tên Khách sạn tại Nha Trang</label>
                  <Input
                    value={brand.hotelName}
                    onChange={(e) => setBrand({ ...brand, hotelName: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-zinc-700 block mb-1">Giá TB / đêm (VNĐ)</label>
                    <Input
                      type="number"
                      value={brand.hotelPrice}
                      onChange={(e) => setBrand({ ...brand, hotelPrice: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-zinc-700 block mb-1">% Phí hoa hồng Hotel</label>
                    <Input
                      type="number"
                      value={brand.hotelComm}
                      onChange={(e) => setBrand({ ...brand, hotelComm: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <Separator />
                <div>
                  <label className="text-xs font-medium text-zinc-700 block mb-1">Tên Khu Spa tại Cam Lâm</label>
                  <Input
                    value={brand.spaName}
                    onChange={(e) => setBrand({ ...brand, spaName: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-zinc-700 block mb-1">Chi tiêu TB / khách (VNĐ)</label>
                    <Input
                      type="number"
                      value={brand.spaPrice}
                      onChange={(e) => setBrand({ ...brand, spaPrice: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-zinc-700 block mb-1">% Phí hoa hồng Spa</label>
                    <Input
                      type="number"
                      value={brand.spaComm}
                      onChange={(e) => setBrand({ ...brand, spaComm: Number(e.target.value) })}
                    />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t border-zinc-100 pt-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setBrandOpen(false)}>
                  Hủy
                </Button>
                <Button type="submit">Lưu cấu hình</Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
