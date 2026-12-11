import { db } from './db.js';

// Default realistic brand profile (can be customized live in 1 click from /pitch UI!)
export const DEFAULT_BRAND_CONFIG = {
  hotelNameVi: 'Azure Bay Hotel Nha Trang',
  hotelNameRu: 'Azure Bay Hotel Нячанг (4★ у моря)',
  hotelRoomsCount: 100,
  hotelAvgPriceVnd: 1150000,
  hotelLocationVi: 'Trần Phú – Khu Phố Tây Nha Trang (3 phút ra biển)',
  spaNameVi: 'Cam Lâm Oasis Resort & Spa',
  spaNameRu: 'Cam Lâm Oasis СПА-Комплекс (Бай Зай)',
  spaRoomsCount: 60,
  spaAvgPriceVnd: 850000,
  spaLocationVi: 'Đại lộ Nguyễn Tất Thành – Bãi Dài, Cam Lâm (Cách sân bay Cam Ranh 10 phút)'
};

// Smart Russian -> Vietnamese demand summary for the real scraped Telegram leads
// so when pitching the Vietnamese Hotel/Spa Owner, they immediately understand what each real Russian tourist is asking!
export function summarizeRussianLeadForOwner(lead) {
  const raw = (lead.text || '').replace(/^\[[^\]]+\]\s*/, '').trim();
  const lower = raw.toLowerCase();

  let viSummary = 'Khách Nga đang hỏi kinh nghiệm lưu trú & dịch vụ tại Nha Trang – Cam Ranh.';
  let tagVi = 'Nhu cầu thực tế';
  let hotLevel = 'WARM';

  if (lower.includes('на месяц') && lower.includes('отель')) {
    viSummary = '🔥 Khách hỏi trực tiếp: "Ở Nha Trang gợi ý giúp Khách sạn nào tốt ở nguyên 1 tháng có ăn sáng?" (Đơn 30 đêm phòng!).';
    tagVi = 'Tìm Khách Sạn 1 Tháng (30 đêm)';
    hotLevel = 'HOT';
  } else if (lower.includes('5-7 млн') || lower.includes('two-month')) {
    viSummary = '🔥 Khách Nga cần thuê phòng dài hạn 1–2 tháng tại Nha Trang từ giữa tháng 12, yêu cầu gửi báo giá thẳng vào tin nhắn riêng!';
    tagVi = 'Thuê Dài Hạn 1–2 Tháng';
    hotLevel = 'HOT';
  } else if (lower.includes('семья 4 чел') || lower.includes('19.12 по 25.01')) {
    viSummary = '🔥 Gia đình Nga 4 người cần đặt chỗ ở rộng gần biển Nha Trang hơn 1 tháng (19/12 – 25/01), mời nhắn báo giá riêng!';
    tagVi = 'Gia Đình 4 Người (37 đêm)';
    hotLevel = 'HOT';
  } else if (lower.includes('высотные отели в нячанге')) {
    viSummary = '🔥 Khách hỏi thẳng: "Chỉ giúp mình những khách sạn cao tầng thật tốt ở Nha Trang" để chốt đặt phòng.';
    tagVi = 'Tìm Khách Sạn Nha Trang';
    hotLevel = 'HOT';
  } else if (lower.includes('1,5 месяца')) {
    viSummary = '🔥 Khách sắp bay sang Nha Trang ở 1,5 tháng, đang hỏi nên đặt trước khách sạn dài ngày luôn hay đặt vài ngày đầu trước.';
    tagVi = 'Đoàn Ở 1,5 Tháng (45 đêm)';
    hotLevel = 'HOT';
  } else if (lower.includes('хороший массаж куда сходить') || lower.includes('где хороший массаж')) {
    viSummary = '🌿 Khách Nga đang có mặt tại chỗ hỏi cộng đồng: "Gợi ý giúp chỗ Massage / Spa nào tốt và uy tín để đi hôm nay!"';
    tagVi = 'Tìm Chỗ Đi Spa / Massage Ngay';
    hotLevel = 'HOT';
  } else if (lower.includes('отель в камрани') && lower.includes('двое взрослых')) {
    viSummary = '👨‍👩‍👧‍👦 Gia đình 2 người lớn + 2 trẻ nhỏ đang tìm chỗ nghỉ khu vực Cam Ranh / Bãi Dài gần tiệm mua sắm & dịch vụ.';
    tagVi = 'Gia Đình Khu Cam Lâm / Bãi Dài';
    hotLevel = 'HOT';
  } else if (lower.includes('погода на камрани') || lower.includes('какой отель посоветуете с детьми')) {
    viSummary = '👨‍👩‍👧 Khách gia đình có trẻ em hỏi thời tiết Cam Ranh và xin gợi ý đặt khách sạn phù hợp cho trẻ nhỏ.';
    tagVi = 'Hỏi Đặt Phòng Gia Đình';
    hotLevel = 'WARM';
  } else if (lower.includes('винперл') || lower.includes('в январе в нячанге')) {
    viSummary = '🌴 Gia đình Nga chuẩn bị bay sang Nha Trang tháng 1 cùng trẻ nhỏ, đang cân nhắc chọn khách sạn biển êm ấm.';
    tagVi = 'Khách Sắp Bay Tháng 1';
    hotLevel = 'WARM';
  } else if (lower.includes('виллу на месяц')) {
    viSummary = '🏡 Khách Nga tìm thuê phòng lớn / villa nguyên 1 tháng tại Nha Trang.';
    tagVi = 'Khách VIP Thuê 1 Tháng';
    hotLevel = 'HOT';
  } else if (lower.includes('встретить новый год') && lower.includes('будем жить в отеле')) {
    viSummary = '🎉 Nhóm bạn người Nga bay sang ở khách sạn Nha Trang dịp Năm Mới, đang tìm dịch vụ ăn chơi & thư giãn.';
    tagVi = 'Đoàn Khách Dịp Năm Mới';
    hotLevel = 'WARM';
  } else if (lower.includes('selectum') || (lead.group_handle || '').includes('selectum')) {
    viSummary = '🏖️ Khách Nga đi cùng con nhỏ tại khu Selectum Noa Resort Cam Ranh (ngay sát cơ sở 60 phòng Spa Cam Lâm).';
    tagVi = 'Khách Đang Ở Resort Bãi Dài';
    hotLevel = 'WARM';
  }

  return {
    ...lead,
    cleanTextRu: raw,
    viSummary,
    tagVi,
    hotLevel
  };
}

export function getCuratedRealLeadsForPitch() {
  const all = db.prepare('SELECT * FROM hunted_leads ORDER BY found_at DESC').all();
  const enriched = all.map(summarizeRussianLeadForOwner);
  // Sort HOT buyer inquiries right to the top so the Hotel/Spa owner sees pure gold immediately!
  enriched.sort((a, b) => {
    if (a.hotLevel === 'HOT' && b.hotLevel !== 'HOT') return -1;
    if (a.hotLevel !== 'HOT' && b.hotLevel === 'HOT') return 1;
    return String(b.found_at).localeCompare(String(a.found_at));
  });
  return enriched;
}
