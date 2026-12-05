// Công cụ "Tạo video AI trên Google Flow": nhiều MẪU video (phỏng vấn, chuyên gia nói, review, tư vấn bán hàng,
// bản tin, người mẫu thời trang). Kịch bản -> chia cảnh -> câu lệnh từng cảnh + kiểm lỗi + ước tín dụng.
// Luật gốc: D:\Git\antigravity-video\mau\phong-van-podcast\tao_prompt.py (đã chạy thật nhiều video trên Flow).

export type GioiTinh = "nam" | "nu";
export type HanhDong = { v: string; label: string; text: string; kw?: RegExp };
export type VaiTro = {
  key: string;
  nhan: string; // tên vai hiển thị
  tenMacDinh: string; // tên nhân vật gợi ý trên Flow
  gioi: GioiTinh;
  tienTo: string[]; // nhãn đầu dòng nhận diện vai (không phân biệt hoa thường)
  boiCanh: string;
  hanhDong: HanhDong[];
  macDinh: string;
};
export type Mau = {
  id: string;
  ten: string;
  moTa: string;
  coThoai: boolean; // false = cảnh không lời (mỗi dòng là mô tả cảnh)
  ghiChu?: string; // lưu ý riêng khi tạo trên Flow
  vaiTro: VaiTro[];
  mau: string; // kịch bản mẫu
};

const CTA = /(bấm|nhấn|đăng ký|link|bên dưới|dưới mô tả|inbox|nhắn tin|đặt hàng|mua ngay|tham khảo khóa)/i;
const HOI = /\?\s*$/;
const NGHI = /(chắc|thật không|có nên|liệu|nhưng mà|có đáng)/i;
const LIST = /(\b(ba|bốn|năm|hai) (sai lầm|bước|cách|việc|điều|lý do|lưu ý)\b|\bmột,)/i;

const PHONG_STUDIO = "in a podcast studio with a soft blue-teal gradient wall. Vertical medium close-up, static camera, soft studio light. ";

export const MAU: Mau[] = [
  {
    id: "phong-van",
    ten: "Phỏng vấn podcast",
    moTa: "MC hỏi, chuyên gia trả lời. Hợp video bán khóa học, hỏi đáp, chia sẻ kiến thức.",
    coThoai: true,
    vaiTro: [
      {
        key: "mc", nhan: "Người hỏi (MC)", tenMacDinh: "MC Lan", gioi: "nu",
        tienTo: ["mc", "người hỏi", "host", "hỏi", "q"],
        boiCanh: "is a podcast host sitting at a desk with a podcast microphone, " + PHONG_STUDIO,
        macDinh: "hoi",
        hanhDong: [
          { v: "chot", label: "Chốt: nhìn thẳng ống kính", kw: CTA, text: "{He} starts by glancing at the guest off-screen to the right, then turns {his} head and looks directly into the camera lens, making steady eye contact with the viewer for the rest of the shot, smiles and says in Vietnamese with a warm, friendly tone:" },
          { v: "hoi_nghi", label: "Hỏi (hoài nghi)", kw: NGHI, text: "{He} tilts {his} head slightly, looks at a guest off-screen to the right and asks in Vietnamese with a slightly skeptical, natural tone:" },
          { v: "hoi", label: "Hỏi (tò mò)", kw: HOI, text: "{He} looks at a guest off-screen to the right and asks in Vietnamese with a curious, natural tone:" },
          { v: "dong_y", label: "Đồng ý / dẫn dắt", text: "{He} looks at a guest off-screen to the right, smiles and says in Vietnamese with an agreeing, friendly tone:" },
        ],
      },
      {
        key: "cg", nhan: "Chuyên gia", tenMacDinh: "Chuyen gia Tung", gioi: "nam",
        tienTo: ["cg", "chuyên gia", "khách mời", "guest", "đáp", "trả lời", "a"],
        boiCanh: "is a marketing expert guest in a navy blazer, sitting at a podcast desk with a podcast microphone, " + PHONG_STUDIO,
        macDinh: "giai_thich",
        hanhDong: [
          { v: "chot_cg", label: "Chốt: nhìn thẳng ống kính", kw: CTA, text: "{He} starts by glancing at the host off-screen to the left, then turns {his} head and looks directly into the camera lens, making steady eye contact with the viewer for the rest of the shot, and says in Vietnamese, warm and confident:" },
          { v: "liet_ke", label: "Liệt kê (giơ 3 ngón)", kw: LIST, text: "{He} raises three fingers, looks at the host off-screen to the left and explains in Vietnamese, calm and confident, at a brisk pace:" },
          { v: "giai_thich", label: "Giải thích", text: "{He} looks at the host off-screen to the left and explains in Vietnamese, calm and confident, with small hand gestures, at a brisk pace:" },
          { v: "tra_loi", label: "Trả lời thẳng", text: "{He} looks at the host off-screen to the left and answers in Vietnamese, honest and calm:" },
        ],
      },
    ],
    mau: `MC: Anh ơi, tại sao có người chạy quảng cáo mỗi ngày hàng chục triệu vẫn có lãi, còn nhiều người chạy vài trăm nghìn đã lỗ?
CG: Bởi vì nhiều người biết cách thiết lập quảng cáo, nhưng lại không hiểu bản chất của quảng cáo.
MC: Vậy sai lầm lớn nhất của người chạy quảng cáo hiện nay là gì anh?
CG: Có ba sai lầm phổ biến. Một, không biết thử nghiệm sản phẩm và nội dung. Hai, không biết đọc chỉ số để tìm ra nguyên nhân.
CG: Ba, không biết khi nào nên tắt, giữ hay tăng ngân sách. Cuối cùng, mọi quyết định đều dựa vào cảm tính.
MC: Vậy muốn tham gia khóa học thì làm thế nào anh?
CG: Anh em bấm vào đường link ngay bên dưới video để tìm hiểu chương trình.`,
  },
  {
    id: "chuyen-gia-noi",
    ten: "Chuyên gia nói thẳng camera",
    moTa: "Một người nói trực tiếp với người xem. Hợp video mẹo, chia sẻ kinh nghiệm, video quảng cáo cá nhân.",
    coThoai: true,
    vaiTro: [
      {
        key: "cg", nhan: "Người nói", tenMacDinh: "Chuyen gia Tung", gioi: "nam",
        tienTo: ["cg", "chuyên gia", "người nói", "lời thoại"],
        boiCanh: "is a marketing expert in a navy blazer, standing in a bright modern office, talking directly to the camera. Vertical medium close-up, steady camera, soft natural light. ",
        macDinh: "noi",
        hanhDong: [
          { v: "chot", label: "Chốt: chỉ xuống link", kw: CTA, text: "{He} smiles, points down toward the bottom of the frame and says in Vietnamese, warm and inviting:" },
          { v: "liet_ke", label: "Liệt kê (giơ ngón tay)", kw: LIST, text: "{He} raises three fingers, looks into the camera and explains in Vietnamese, clear and confident:" },
          { v: "hook", label: "Mở đầu gây chú ý", kw: HOI, text: "{He} leans slightly toward the camera with a serious expression and says in Vietnamese with strong conviction:" },
          { v: "noi", label: "Nói chuyện", text: "{He} looks directly into the camera lens and speaks in Vietnamese, confident and energetic, with natural hand gestures, at a brisk pace:" },
        ],
      },
    ],
    mau: `Chín mươi phần trăm người chạy quảng cáo đang đốt tiền vì một lỗi rất cơ bản?
Họ bật quảng cáo xong là ngồi chờ đơn, không hề đọc chỉ số.
Có ba con số phải xem mỗi ngày. Một, chi phí mỗi đơn. Hai, tỷ lệ nhấp. Ba, tần suất hiển thị.
Chi phí mỗi đơn vượt mức cho phép sau hai ngày thì tắt, đừng tiếc.
Muốn học cách đọc số bài bản, bấm vào link bên dưới video nhé.`,
  },
  {
    id: "review-ugc",
    ten: "Review sản phẩm (UGC)",
    moTa: "Khách hàng tự quay selfie review sản phẩm. Hợp quảng cáo bán hàng, mỹ phẩm, đồ gia dụng, thời trang.",
    coThoai: true,
    ghiChu: "Gắn thêm ảnh sản phẩm (@tên sản phẩm) vào câu lệnh để AI cầm đúng sản phẩm.",
    vaiTro: [
      {
        key: "kh", nhan: "Người review", tenMacDinh: "Khach hang Linh", gioi: "nu",
        tienTo: ["kh", "khách", "người review", "review"],
        boiCanh: "is a young Vietnamese customer filming a selfie-style review video at home with a phone, holding the product. Vertical close-up, handheld phone camera, natural window light. ",
        macDinh: "noi",
        hanhDong: [
          { v: "chot", label: "Chốt: giơ ngón cái", kw: CTA, text: "{He} smiles at the camera, gives a thumbs up and says in Vietnamese, friendly and convincing:" },
          { v: "hook", label: "Mở đầu bất ngờ", kw: HOI, text: "{He} looks into the phone camera with a surprised, excited expression and says in Vietnamese, casual and natural:" },
          { v: "cam_sp", label: "Cầm sản phẩm khoe chi tiết", kw: /(nhìn|chất|màu|đường may|vải|chai|hộp|thiết kế)/i, text: "{He} holds the product up close to the camera, turns it slowly to show the details and says in Vietnamese, casual and natural:" },
          { v: "dung_thu", label: "Dùng thử", kw: /(dùng|thử|mặc|bôi|xài)/i, text: "{He} uses the product while glancing at the camera and says in Vietnamese, relaxed and honest:" },
          { v: "noi", label: "Nói chuyện", text: "{He} looks into the phone camera and says in Vietnamese, casual, honest and natural:" },
        ],
      },
    ],
    mau: `Ủa sao cái áo này mặc mát dữ vậy trời?
Nhìn nè, vải dày dặn mà mềm, đường may chắc chắn lắm.
Chị mặc thử đi làm cả ngày luôn, không bị nhăn, không bị bí.
Giá chưa tới ba trăm nghìn mà chất vậy là quá ổn.
Ai cần thì bấm vào link bên dưới đặt hàng nha.`,
  },
  {
    id: "tu-van",
    ten: "Tư vấn bán hàng tại shop",
    moTa: "Khách hỏi, nhân viên tư vấn. Hợp video tình huống, xử lý từ chối, giới thiệu sản phẩm.",
    coThoai: true,
    ghiChu: "Nếu nhân viên cầm sản phẩm, gắn thêm ảnh sản phẩm vào câu lệnh.",
    vaiTro: [
      {
        key: "kh", nhan: "Khách hàng", tenMacDinh: "Khach hang Mai", gioi: "nu",
        tienTo: ["kh", "khách", "khách hàng"],
        boiCanh: "is a customer standing in a bright modern shop with neatly displayed products. Vertical medium close-up, steady camera, warm store lighting. ",
        macDinh: "hai_long",
        hanhDong: [
          { v: "phan_van", label: "Phân vân / từ chối", kw: /(đắt|sợ|phân vân|chưa chắc|để chị|để anh|suy nghĩ|thật không|liệu)/i, text: "{He} hesitates, looks at the shop assistant off-screen to the right and says in Vietnamese, unsure:" },
          { v: "hoi", label: "Hỏi", kw: HOI, text: "{He} looks at the shop assistant off-screen to the right and asks in Vietnamese, curious and natural:" },
          { v: "hai_long", label: "Hài lòng", text: "{He} smiles happily at the shop assistant off-screen to the right and says in Vietnamese, pleased:" },
        ],
      },
      {
        key: "nv", nhan: "Nhân viên tư vấn", tenMacDinh: "Nhan vien Nam", gioi: "nam",
        tienTo: ["nv", "nhân viên", "tư vấn", "sale"],
        boiCanh: "is a friendly shop assistant in a neat uniform, standing in a bright modern shop with neatly displayed products. Vertical medium close-up, steady camera, warm store lighting. ",
        macDinh: "tu_van",
        hanhDong: [
          { v: "chot", label: "Chốt: nhìn thẳng ống kính", kw: CTA, text: "{He} turns from the customer and looks directly into the camera lens, smiles and says in Vietnamese, warm and inviting:" },
          { v: "gioi_thieu", label: "Giới thiệu sản phẩm", kw: /(mẫu này|sản phẩm này|cái này|loại này|bên em có)/i, text: "{He} holds up a product toward the customer off-screen to the left and says in Vietnamese, enthusiastic and clear:" },
          { v: "tu_van", label: "Tư vấn", text: "{He} looks at the customer off-screen to the left and explains in Vietnamese, friendly and helpful, with open hand gestures:" },
        ],
      },
    ],
    mau: `KH: Em ơi, áo này giá bao nhiêu vậy?
NV: Dạ mẫu này ba trăm năm mươi nghìn chị, vải lanh mặc mát, đi làm hay đi chơi đều hợp.
KH: Hơi đắt, chị sợ mặc vài lần là xù.
NV: Chị yên tâm, bên em đổi trả trong bảy ngày nếu lỗi vải, chị cứ mặc thử trước.
KH: Vậy lấy chị một cái màu be nhé.
NV: Ai muốn xem thêm mẫu thì bấm vào link bên dưới video nha.`,
  },
  {
    id: "ban-tin",
    ten: "Bản tin / điểm tin",
    moTa: "Người dẫn đọc tin nhìn thẳng ống kính. Hợp điểm tin thị trường, cập nhật chính sách, tin ngành.",
    coThoai: true,
    vaiTro: [
      {
        key: "md", nhan: "Người dẫn tin", tenMacDinh: "MC Lan", gioi: "nu",
        tienTo: ["md", "mc", "người dẫn", "dẫn"],
        boiCanh: "is a news presenter in smart business attire sitting at a modern news desk, with a blurred newsroom screen behind. Vertical medium shot, static camera, bright studio lighting. ",
        macDinh: "dan",
        hanhDong: [
          { v: "chot", label: "Chào kết", kw: CTA, text: "{He} smiles warmly at the camera and says in Vietnamese, friendly and clear:" },
          { v: "nhan_manh", label: "Nhấn mạnh tin nóng", kw: /(quan trọng|nóng|chú ý|lưu ý|từ ngày)/i, text: "{He} looks directly into the camera with a serious expression and says in Vietnamese, emphatic news-anchor tone:" },
          { v: "dan", label: "Đọc tin", text: "{He} looks directly into the camera and reports in Vietnamese, clear and neutral news-anchor tone, at a steady pace:" },
        ],
      },
    ],
    mau: `Chào mừng bạn đến với bản tin quảng cáo tuần này.
Lưu ý quan trọng: nền tảng vừa siết kiểm duyệt với nội dung hứa hẹn kết quả sức khỏe.
Nhiều tài khoản bị hạn chế chỉ vì dùng ảnh trước sau trong quảng cáo.
Lời khuyên là rà lại toàn bộ mẫu đang chạy trong tuần này.
Theo dõi kênh và bấm vào link bên dưới để nhận bản tin mỗi tuần.`,
  },
  {
    id: "nguoi-mau",
    ten: "Người mẫu thời trang (không lời)",
    moTa: "Người mẫu catwalk, tạo dáng, xoay khoe đồ. Mỗi dòng là một cảnh, ghi thêm chi tiết nếu muốn. Lồng nhạc khi dựng.",
    coThoai: false,
    ghiChu: "Gắn thêm ảnh trang phục vào câu lệnh để người mẫu mặc đúng sản phẩm.",
    vaiTro: [
      {
        key: "nm", nhan: "Người mẫu", tenMacDinh: "Nguoi mau Linh", gioi: "nu",
        tienTo: ["nm", "người mẫu", "cảnh"],
        boiCanh: "is a fashion model wearing the outfit, in a minimalist bright studio with a light grey backdrop. Vertical full-body shot, smooth camera movement, soft fashion lighting. ",
        macDinh: "tao_dang",
        hanhDong: [
          { v: "catwalk", label: "Catwalk về phía camera", kw: /(đi|catwalk|bước)/i, text: "{He} walks confidently toward the camera like on a runway." },
          { v: "xoay", label: "Xoay khoe đồ", kw: /(xoay|quay người|vòng)/i, text: "{He} slowly turns around to show the outfit from every side." },
          { v: "can_canh", label: "Cận chi tiết", kw: /(cận|chi tiết|vải|đường may|cổ áo)/i, text: "The camera slowly pushes in to a close-up of the outfit details while {he} stands still." },
          { v: "tao_dang", label: "Tạo dáng", text: "{He} strikes a series of relaxed, natural fashion poses, turning slightly left and right." },
        ],
      },
    ],
    mau: `Đi catwalk về phía camera, tay vung nhẹ tự nhiên
Xoay người chậm khoe phần lưng áo
Cận chi tiết vải và đường may ở cổ áo
Tạo dáng tựa nhẹ vào tường, mỉm cười`,
  },
];

export const TU_TOI_DA = 30;
export const GIAY_MIN = 4;
export const GIAY_MAX = 10;
export const GIAY_KHONG_LOI = 6;
const CAM = ["facebook", "tiktok", "youtube", "google", "zalo", "shopee", "meta", "đảm bảo", "100%", "cam kết"];

export type Canh = { id: string; vai: string; kieu: string; thoai: string };
export type CaiDatVai = Record<string, { ten: string; gioi: GioiTinh }>;

const dem = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export const soGiay = (mau: Mau, thoai: string) =>
  mau.coThoai ? Math.max(GIAY_MIN, Math.min(GIAY_MAX, Math.ceil(dem(thoai) / 3.2) + 1)) : GIAY_KHONG_LOI;

const xungHo = (s: string, gioi: GioiTinh) =>
  s.replace(/\{He\}/g, gioi === "nu" ? "She" : "He")
    .replace(/\{he\}/g, gioi === "nu" ? "she" : "he")
    .replace(/\{his\}/g, gioi === "nu" ? "her" : "his");

/** Chữ viết -> cách đọc cho giọng AI (AI đọc "ây ai") */
const docDung = (s: string) => s.replace(/\bAI\b/g, "ây ai");

export function vaiCua(mau: Mau, key: string) {
  return mau.vaiTro.find((v) => v.key === key) ?? mau.vaiTro[0];
}

export function cauLenh(mau: Mau, c: Canh, cd: CaiDatVai) {
  const v = vaiCua(mau, c.vai);
  const gioi = cd[v.key]?.gioi ?? v.gioi;
  const hd = v.hanhDong.find((h) => h.v === c.kieu) ?? v.hanhDong[0];
  const head = xungHo(v.boiCanh + hd.text, gioi);
  if (!mau.coThoai) {
    const them = c.thoai.trim() ? ` Details: ${c.thoai.trim()}.` : "";
    return `${head}${them} No dialogue, no music, no on-screen text, no subtitles.`;
  }
  return `${head} "${docDung(c.thoai.trim())}" No music, no on-screen text, no subtitles.`;
}

export function kiemLoi(mau: Mau, c: Canh): string[] {
  const loi: string[] = [];
  const n = dem(c.thoai);
  const lower = c.thoai.toLowerCase();
  if (mau.coThoai) {
    if (!n) loi.push("chưa có lời thoại");
    if (n > TU_TOI_DA) loi.push(`${n} chữ — quá dài cho 1 cảnh (tối đa ${TU_TOI_DA}), nên tách đôi`);
    if (/\d/.test(c.thoai)) loi.push("có chữ số — viết bằng chữ để giọng đọc đúng (vd: hai mươi phần trăm)");
  }
  for (const w of CAM) if (lower.includes(w)) loi.push(`có "${w}" — Flow hay chặn hoặc dễ vi phạm chính sách, thay từ khác`);
  return loi;
}

function doanKieu(v: VaiTro, thoai: string) {
  return v.hanhDong.find((h) => h.kw?.test(thoai))?.v ?? v.macDinh;
}

/** Tách lời > 30 chữ tại ranh giới câu */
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

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Đọc kịch bản. Mẫu có lời: mỗi lượt nói 1 dòng, mở đầu bằng nhãn vai (vd "MC:", "CG:", "KH:", "NV:")
 * hoặc tên người nói. Mẫu 1 người: không cần nhãn. Mẫu không lời: mỗi dòng 1 cảnh.
 */
export function docKichBan(mau: Mau, text: string, cd: CaiDatVai): Canh[] {
  const vai = mau.vaiTro;
  const nhan = vai.map((v) => {
    const ds = [...v.tienTo, cd[v.key]?.ten ?? v.tenMacDinh].filter(Boolean).map((t) => esc(t.toLowerCase()));
    return { key: v.key, re: new RegExp(`^(${ds.join("|")})\\s*[:：\\-–]\\s*`, "i") };
  });
  const coNhan = /^[^:：]{1,30}[:：]\s*/;
  const luot: { vai: string; thoai: string }[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^(#|\[|\(|-{3,})/.test(line) || /^[A-ZÀ-Ỹ\s\d.:\-–]+$/.test(line)) continue; // bỏ tiêu đề kiểu "HOOK", "1. ĐÀO SÂU"
    const hit = nhan.find((n) => n.re.test(line));
    let key: string | null = hit?.key ?? null;
    let thoai = hit ? line.replace(hit.re, "") : line;
    if (!key && coNhan.test(line) && vai.length > 1) {
      key = HOI.test(line) ? vai[0].key : vai[1].key; // nhãn lạ: câu hỏi -> vai 1, còn lại -> vai 2
      thoai = line.replace(coNhan, "");
    }
    thoai = thoai.replace(/^["“]|["”]$/g, "").trim();
    if (!thoai) continue;
    if (!key && vai.length === 1) key = vai[0].key;
    if (!mau.coThoai) { luot.push({ vai: key ?? vai[0].key, thoai }); continue; }
    if (key) luot.push({ vai: key, thoai });
    else if (luot.length) luot[luot.length - 1].thoai += " " + thoai;
    else luot.push({ vai: vai[0].key, thoai });
  }
  const canh: Canh[] = [];
  const so: Record<string, number> = {};
  for (const l of luot) {
    const v = vaiCua(mau, l.vai);
    const phan = mau.coThoai ? tachCau(l.thoai) : [l.thoai];
    const n = (so[v.key] = (so[v.key] ?? 0) + 1);
    phan.forEach((p, k) =>
      canh.push({ id: `${v.key}${n}${phan.length > 1 ? String.fromCharCode(97 + k) : ""}`, vai: v.key, kieu: doanKieu(v, p), thoai: p }),
    );
  }
  return canh;
}

export function caiDatMacDinh(mau: Mau): CaiDatVai {
  return Object.fromEntries(mau.vaiTro.map((v) => [v.key, { ten: v.tenMacDinh, gioi: v.gioi }]));
}

export function xuatMarkdown(mau: Mau, canh: Canh[], cd: CaiDatVai) {
  const tong = canh.reduce((s, c) => s + soGiay(mau, c.thoai), 0);
  return [
    `# Câu lệnh Google Flow — ${mau.ten}\n`,
    "Chế độ Thành phần, Omni 1.2 Flash, 360p, 9:16, x1. Mỗi cảnh: chỉnh Độ dài đúng số giây, gõ @ + tên nhân vật, chọn, bấm Thêm vào câu lệnh, rồi dán câu lệnh." +
      (mau.ghiChu ? ` ${mau.ghiChu}` : "") + "\n",
    ...canh.map((c) => `## ${c.id} · @${cd[c.vai]?.ten ?? vaiCua(mau, c.vai).tenMacDinh} · ${soGiay(mau, c.thoai)} giây\n\n${cauLenh(mau, c, cd)}\n`),
    `\nƯớc tín dụng: ${canh.length} cảnh, ${tong} giây × 1 = ${tong} tín dụng.\n`,
  ].join("\n");
}
