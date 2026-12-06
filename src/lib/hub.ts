import type { Tone } from "@/lib/types";

/** LBT Hub — 1 khách = 1 hồ sơ (bảng khach_hang, su_kien, ghep_trung; migration 20261206_hub_khach_hang.sql) */

export const HUB_STAGES: { id: string; label: string; tone: Tone }[] = [
  { id: "la", label: "Người lạ", tone: "neutral" },
  { id: "quan_tam", label: "Quan tâm", tone: "info" },
  { id: "lead", label: "Lead", tone: "violet" },
  { id: "dang_chot", label: "Đang chốt", tone: "warning" },
  { id: "da_mua", label: "Đã mua", tone: "success" },
  { id: "dang_hoc", label: "Đang học", tone: "success" },
  { id: "hoan_thanh", label: "Hoàn thành", tone: "success" },
];
/** Tệp quảng cáo (view hub_tep_quang_cao, migration 20261206_hub_tep_quang_cao.sql) */
export const HUB_TEP: { id: string; label: string; dung: string }[] = [
  { id: "HUB_DA_MUA", label: "Đã mua", dung: "LOẠI TRỪ khỏi quảng cáo bán khóa đã mua · nguồn Lookalike" },
  { id: "HUB_LEAD_CHUA_MUA", label: "Lead chưa mua", dung: "Nhắm lại (remarketing)" },
  { id: "HUB_DANG_CHOT", label: "Đang chốt (chưa chuyển khoản)", dung: "Nhắm lại gấp, ưu đãi chốt" },
  { id: "HUB_HOC_VIEN_NGUOI", label: "Học viên nguội > 30 ngày", dung: "Bán khóa nâng cấp / kéo quay lại học" },
];

/** Mốc "nguội": không tương tác quá 7 ngày */
export const nguoiMoc = () => new Date(Date.now() - 7 * 86400_000).toISOString();

export const stageOf = (id: string) => HUB_STAGES.find((s) => s.id === id) ?? HUB_STAGES[0];

export const EVENT_LABEL: Record<string, string> = {
  xem_trang: "Xem trang",
  gui_form: "Điền form",
  dang_ky: "Tạo tài khoản web học",
  chat_moi: "Nhắn inbox",
  binh_luan: "Bình luận",
  bot_tu_van: "Bot tư vấn",
  xin_sdt: "Để lại SĐT",
  chuyen_nguoi_that: "Chuyển người thật",
  tao_don: "Tạo đơn",
  da_thanh_toan: "Đã thanh toán",
  hoan_tien: "Hoàn tiền",
  kich_hoat: "Mở khóa học",
  hoan_thanh: "Học xong",
  vao_nhom_zalo: "Vào nhóm Zalo",
  gui_email: "Gửi email",
  mo_email: "Mở email",
  ghi_chu_sale: "Ghi chú sale",
};

export const APP_LABEL: Record<string, string> = {
  page: "Trang bán", pay: "Thanh toán", hoc: "Web học", inbox: "Inbox", bot: "Bot", care: "Chăm sóc", ads: "Quảng cáo",
};

export const APP_TONE: Record<string, Tone> = {
  page: "violet", pay: "success", hoc: "info", inbox: "warning", bot: "warning", care: "neutral", ads: "danger",
};

export type KhachRow = {
  id: string; sdt: string | null; email: string | null; ho_ten: string | null; user_id: string | null;
  psid_fb: string[]; giai_doan: string; nhan: string[]; nguon_dau: Record<string, string> | null;
  tong_chi_tieu: number; nguoi_phu_trach: string | null; ngay_tao: string; lan_cuoi: string;
};

export type SuKienRow = {
  id: number; loai: string; app: string; thoi_gian: string; du_lieu: Record<string, unknown>;
  utm_campaign: string | null; utm_content: string | null; nguon_bang: string | null;
};

/** Chuỗi tìm kiếm -> điều kiện .or() an toàn cho PostgREST (bỏ ký tự đặc biệt) */
export function hubSearchFilter(q: string) {
  const clean = q.replace(/[^\p{L}\p{N}@._+\- ]/gu, "").trim().slice(0, 80);
  if (!clean) return null;
  const digits = clean.replace(/\D/g, "");
  const parts = [`ho_ten.ilike.*${clean}*`, `email.ilike.*${clean.toLowerCase()}*`];
  if (digits.length >= 4) {
    const local = digits.startsWith("84") && digits.length >= 11 ? "0" + digits.slice(2) : digits;
    parts.push(`sdt.ilike.*${local}*`);
  }
  return parts.join(",");
}

/** Mô tả ngắn 1 sự kiện cho dòng thời gian */
export function eventDetail(e: SuKienRow) {
  const d = e.du_lieu ?? {};
  const s = (k: string) => (typeof d[k] === "string" || typeof d[k] === "number" ? String(d[k]) : "");
  const bits: string[] = [];
  if (s("khoa")) bits.push(s("khoa"));
  if (s("so_tien")) bits.push(new Intl.NumberFormat("vi-VN").format(Number(s("so_tien"))) + " ₫");
  if (s("chien_dich")) bits.push("Chiến dịch " + s("chien_dich"));
  if (s("kenh")) bits.push(s("kenh"));
  if (s("y_dinh")) bits.push("ý định: " + s("y_dinh").replace(/_/g, " "));
  if (s("tom_tat")) bits.push(s("tom_tat"));
  if (s("phuong_thuc")) bits.push(s("phuong_thuc"));
  if (s("ghi_chu")) bits.push(s("ghi_chu"));
  if (e.utm_campaign) bits.push("utm: " + e.utm_campaign + (e.utm_content ? " / " + e.utm_content : ""));
  return bits.join(" · ");
}
