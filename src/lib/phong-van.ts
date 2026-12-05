// Công cụ "Video phỏng vấn podcast AI": kịch bản -> câu lệnh Google Flow từng cảnh + kiểm lỗi + ước tín dụng.
// Bản web của D:\Git\antigravity-video\mau\phong-van-podcast\tao_prompt.py (giữ cùng luật, chạy trong trình duyệt).

export type Ai = "mc" | "cg";
export type Kieu =
  | "hoi" | "hoi_nghi" | "dong_y" | "chot"
  | "giai_thich" | "liet_ke" | "tra_loi" | "chot_cg";

export type Canh = { id: string; ai: Ai; kieu: Kieu; thoai: string };

export const KIEU_MC: { v: Kieu; label: string }[] = [
  { v: "hoi", label: "Hỏi (tò mò)" },
  { v: "hoi_nghi", label: "Hỏi (hoài nghi)" },
  { v: "dong_y", label: "Đồng ý / dẫn dắt" },
  { v: "chot", label: "Chốt: nhìn thẳng ống kính" },
];
export const KIEU_CG: { v: Kieu; label: string }[] = [
  { v: "giai_thich", label: "Giải thích" },
  { v: "liet_ke", label: "Liệt kê (giơ 3 ngón)" },
  { v: "tra_loi", label: "Trả lời thẳng" },
  { v: "chot_cg", label: "Chốt: nhìn thẳng ống kính" },
];

const BOI_CANH: Record<Ai, string> = {
  mc:
    "is a podcast host sitting at a desk with a podcast microphone, in a studio with a soft blue-teal gradient wall. " +
    "Vertical medium close-up, static camera, soft studio light. ",
  cg:
    "is a marketing expert guest in a navy blazer, sitting at a podcast desk with a podcast microphone, in a studio with a soft blue-teal gradient wall. " +
    "Vertical medium close-up, static camera, soft studio light. ",
};

const HANH_DONG: Record<Kieu, string> = {
  hoi: "She looks at a guest off-screen to the right and asks in Vietnamese with a curious, natural tone:",
  hoi_nghi:
    "She tilts her head slightly, looks at a guest off-screen to the right and asks in Vietnamese with a slightly skeptical, natural tone:",
  dong_y: "She looks at a guest off-screen to the right, smiles and says in Vietnamese with an agreeing, friendly tone:",
  chot:
    "She starts by glancing at the guest off-screen to the right, then turns her head and looks directly into the camera lens, " +
    "making steady eye contact with the viewer for the rest of the shot, smiles and says in Vietnamese with a warm, friendly tone:",
  giai_thich:
    "He looks at the host off-screen to the left and explains in Vietnamese, calm and confident, with small hand gestures, at a brisk pace:",
  liet_ke: "He raises three fingers, looks at the host off-screen to the left and explains in Vietnamese, calm and confident, at a brisk pace:",
  tra_loi: "He looks at the host off-screen to the left and answers in Vietnamese, honest and calm:",
  chot_cg:
    "He starts by glancing at the host off-screen to the left, then turns his head and looks directly into the camera lens, " +
    "making steady eye contact with the viewer for the rest of the shot, and says in Vietnamese, warm and confident:",
};

const DUOI = " No music, no on-screen text, no subtitles.";
/** Từ làm Flow chặn (thương hiệu / "người nổi tiếng") hoặc dễ vi phạm chính sách quảng cáo */
const CAM = ["facebook", "tiktok", "youtube", "google", "zalo", "shopee", "meta", "đảm bảo", "100%", "cam kết"];
export const TU_TOI_DA = 30;
export const GIAY_MIN = 4;
export const GIAY_MAX = 10;

const dem = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Độ dài clip vừa câu thoại: ~3,2 chữ/giây + 1 giây đệm, trong 4–10 giây */
export const soGiay = (thoai: string) => Math.max(GIAY_MIN, Math.min(GIAY_MAX, Math.ceil(dem(thoai) / 3.2) + 1));

/** Chữ viết -> cách đọc cho giọng AI (AI đọc "ây ai") */
const docDung = (s: string) => s.replace(/\bAI\b/g, "ây ai");

export function cauLenh(c: Canh) {
  return `${BOI_CANH[c.ai]}${HANH_DONG[c.kieu]} "${docDung(c.thoai.trim())}"${DUOI}`;
}

export function kiemLoi(c: Canh): string[] {
  const loi: string[] = [];
  const n = dem(c.thoai);
  if (!n) loi.push("chưa có lời thoại");
  if (n > TU_TOI_DA) loi.push(`${n} chữ — quá dài cho 1 cảnh (tối đa ${TU_TOI_DA}), nên tách đôi`);
  if (/\d/.test(c.thoai)) loi.push("có chữ số — viết bằng chữ để giọng đọc đúng (vd: hai mươi phần trăm)");
  const lower = c.thoai.toLowerCase();
  for (const w of CAM) if (lower.includes(w)) loi.push(`có "${w}" — Flow hay chặn hoặc dễ vi phạm chính sách, thay từ khác`);
  return loi;
}

/** Tách câu dài quá 30 chữ tại ranh giới câu (dấu . ? !), giữ mỗi phần ≤ 30 chữ nếu được */
function tachCau(thoai: string): string[] {
  if (dem(thoai) <= TU_TOI_DA) return [thoai];
  const cau = thoai.match(/[^.?!]+[.?!]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [thoai];
  const out: string[] = [];
  let cur = "";
  for (const s of cau) {
    if (cur && dem(cur + " " + s) > TU_TOI_DA) { out.push(cur); cur = s; }
    else cur = cur ? cur + " " + s : s;
  }
  if (cur) out.push(cur);
  return out;
}

const LA_MC = /^(mc|người hỏi|nguoi hoi|host|hỏi|q|h)\s*[:：\-–]/i;
const LA_CG = /^(cg|chuyên gia|chuyen gia|khách mời|guest|đáp|trả lời|a|e)\s*[:：\-–]/i;
const BO_NHAN = /^[^:：]{1,30}[:：]\s*/;

/** Đoán kiểu cảnh từ lời thoại */
function doanKieu(ai: Ai, thoai: string, cuoi: boolean): Kieu {
  const t = thoai.toLowerCase();
  const keuGoi = /(bấm|nhấn|đăng ký|link|bên dưới|dưới mô tả|tham khảo khóa|inbox|nhắn tin)/.test(t);
  if (ai === "mc") {
    if (cuoi && keuGoi) return "chot";
    if (/(chắc|thật không|có nên|nhưng|liệu)/.test(t)) return "hoi_nghi";
    if (!t.includes("?")) return "dong_y";
    return "hoi";
  }
  if (keuGoi || (cuoi && /(đừng|hãy)/.test(t))) return "chot_cg";
  if (/(^|\s)(có )?(ba|bốn|năm|hai) (sai lầm|bước|cách|việc|điều|lý do)|\bmột,/.test(t)) return "liet_ke";
  if (dem(thoai) <= 18) return "tra_loi";
  return "giai_thich";
}

/**
 * Đọc kịch bản dán vào. Mỗi lượt nói 1 dòng, mở đầu "MC:" (người hỏi) hoặc "CG:" (chuyên gia).
 * Chấp nhận "Người hỏi:", "Chuyên gia:", hoặc tên riêng (dòng có ? coi là câu hỏi).
 * Dòng không có nhãn nối vào lượt trước. Câu > 30 chữ tự tách thành nhiều cảnh.
 */
export function docKichBan(text: string): Canh[] {
  const luot: { ai: Ai; thoai: string }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^(#|\[|\(|-{3,})/.test(line) || /^[A-ZÀ-Ỹ\s\d.:\-–]+$/.test(line)) continue; // bỏ tiêu đề kiểu "HOOK", "1. ĐÀO SÂU"
    let ai: Ai | null = null;
    if (LA_MC.test(line)) ai = "mc";
    else if (LA_CG.test(line)) ai = "cg";
    else if (BO_NHAN.test(line)) ai = /\?\s*$/.test(line) ? "mc" : "cg";
    const thoai = ai ? line.replace(BO_NHAN, "").replace(/^["“]|["”]$/g, "").trim() : line;
    if (!thoai) continue;
    if (ai) luot.push({ ai, thoai });
    else if (luot.length) luot[luot.length - 1].thoai += " " + thoai;
    else luot.push({ ai: "mc", thoai });
  }
  const canh: Canh[] = [];
  const dem2 = { mc: 0, cg: 0 };
  luot.forEach((l, i) => {
    const phan = tachCau(l.thoai);
    const so = ++dem2[l.ai];
    phan.forEach((p, k) => {
      const cuoi = i >= luot.length - 2;
      canh.push({
        id: `${l.ai === "mc" ? "h" : "e"}${so}${phan.length > 1 ? String.fromCharCode(97 + k) : ""}`,
        ai: l.ai,
        kieu: doanKieu(l.ai, p, cuoi),
        thoai: p,
      });
    });
  });
  return canh;
}

export function xuatMarkdown(canh: Canh[], ten: Record<Ai, string>) {
  const tong = canh.reduce((s, c) => s + soGiay(c.thoai), 0);
  const parts = [
    "# Câu lệnh Google Flow — video phỏng vấn podcast\n",
    "Chế độ Thành phần, Omni 1.2 Flash, 360p, 9:16, x1. Mỗi cảnh: chỉnh Độ dài đúng số giây, gõ @ + tên nhân vật, chọn, bấm Thêm vào câu lệnh, rồi dán câu lệnh.\n",
    ...canh.map((c) => `## ${c.id} · @${ten[c.ai]} · ${soGiay(c.thoai)} giây\n\n${cauLenh(c)}\n`),
    `\nƯớc tín dụng: ${canh.length} cảnh, ${tong} giây × 1 = ${tong} tín dụng.\n`,
  ];
  return parts.join("\n");
}

export const MAU_KICH_BAN = `MC: Anh ơi, tại sao có người chạy quảng cáo mỗi ngày hàng chục triệu vẫn có lãi, còn nhiều người chạy vài trăm nghìn đã lỗ?
CG: Bởi vì nhiều người biết cách thiết lập quảng cáo, nhưng lại không hiểu bản chất của quảng cáo.
MC: Vậy sai lầm lớn nhất của người chạy quảng cáo hiện nay là gì anh?
CG: Có ba sai lầm phổ biến. Một, không biết thử nghiệm sản phẩm và nội dung. Hai, không biết đọc chỉ số để tìm ra nguyên nhân.
CG: Ba, không biết khi nào nên tắt, giữ hay tăng ngân sách. Cuối cùng, mọi quyết định đều dựa vào cảm tính.
MC: Vậy muốn tham gia khóa học thì làm thế nào anh?
CG: Anh em bấm vào đường link ngay bên dưới video để tìm hiểu chương trình.`;
