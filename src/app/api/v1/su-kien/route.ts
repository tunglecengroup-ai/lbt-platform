import { NextResponse } from "next/server";
import { apiError, authenticate, logRequest, readBody } from "@/lib/api-auth";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { normPhone } from "@/lib/zalo";
import { enqueueAutomation, paidAny } from "@/lib/automation";

const ENDPOINT = "POST /api/v1/su-kien";
const s = (v: unknown, max = 300) => String(v ?? "").trim().slice(0, max);

/** Loại sự kiện các app ngoài web được ghi (lead/đơn/học đã tự ghi bằng trigger trong DB) */
const LOAI: Record<string, string> = {
  chat_moi: "inbox",
  binh_luan: "inbox",
  bot_tu_van: "bot",
  xin_sdt: "bot",
  chuyen_nguoi_that: "bot",
  vao_nhom_zalo: "care",
  gui_email: "care",
  mo_email: "care",
  xem_trang: "page",
  // lead form ladi đồng bộ từ Sheet DATA KHÁCH HÀNG: chỉ ghi vào Hub, KHÔNG vào chuỗi email/Zalo (khác /api/v1/leads)
  gui_form: "page",
  hoan_thanh: "hoc",
  ghi_chu_sale: "inbox",
};

/**
 * POST /api/v1/su-kien — LBT Hub: ghi 1 sự kiện vào dòng thời gian của khách.
 * Dùng cho cskh-da-kenh (inbox/comment qua Pancake), bot chốt sale, zalo-nhom, getresponse…
 * Body (JSON hoặc form):
 *   loai          bắt buộc, một trong LOAI
 *   phone, email, psid (id người nhắn fanpage), name   cần ít nhất 1 trong phone/email/psid
 *   thoi_gian     ISO, mặc định bây giờ
 *   ma_ngoai      id hội thoại/tin nhắn bên ngoài -> chống ghi trùng khi gửi lại
 *   du_lieu       object tuỳ ý (y_dinh, trang, kenh, noi_dung tóm tắt… — KHÔNG gửi nội dung nhạy cảm)
 *   utm_campaign, utm_content
 */
export async function POST(req: Request) {
  const key = await authenticate(req);
  if (!key) return apiError(401, "unauthorized", "Thiếu hoặc sai API key (header Authorization: Bearer <key>)");
  const body = await readBody(req);
  if (body.__invalid) return apiError(400, "invalid_body", "Body không phải JSON/form hợp lệ");

  const loai = s(body.loai, 40);
  const app = LOAI[loai];
  if (!app) return apiError(422, "bad_type", `loai phải là: ${Object.keys(LOAI).join(", ")}`);

  const phone = normPhone(body.phone ?? body.sdt);
  const email = s(body.email).toLowerCase() || null;
  const psid = s(body.psid, 80) || null;
  if (!phone && !email && !psid) return apiError(422, "missing_contact", "Cần phone, email hoặc psid");

  const t = body.thoi_gian ? new Date(String(body.thoi_gian)) : new Date();
  const thoiGian = isNaN(t.getTime()) ? new Date() : t;
  const maNgoai = s(body.ma_ngoai, 120) || null;
  const duLieu = body.du_lieu && typeof body.du_lieu === "object" ? body.du_lieu : {};

  const db = createAdminSupabase();
  const { data: khachId, error } = await db.rpc("hub_tim_hoac_tao", {
    p_sdt: phone,
    p_email: email,
    p_ten: s(body.name ?? body.ho_ten, 120) || null,
    p_user: null,
    p_psid: psid,
    p_nguon: body.utm_campaign ? { kenh: app, utm_campaign: s(body.utm_campaign, 200) } : { kenh: app },
  });
  if (error || !khachId) {
    await logRequest({ keyId: key.id, endpoint: ENDPOINT, status: 500, request: { loai, phone, email, psid } });
    return apiError(500, "hub_error", error?.message ?? "Không tạo được hồ sơ khách");
  }

  const { error: e2 } = await db.rpc("hub_ghi", {
    p_khach: khachId,
    p_loai: loai,
    p_app: app,
    p_thoi_gian: thoiGian.toISOString(),
    p_du_lieu: duLieu,
    p_nguon_bang: maNgoai ? "api" : null,
    p_nguon_id: maNgoai ? `${loai}:${maNgoai}` : null,
    p_utm_campaign: s(body.utm_campaign, 200) || null,
    p_utm_content: s(body.utm_content, 200) || null,
  });
  if (e2) return apiError(500, "hub_error", e2.message);

  // GĐ4: khách để lại SĐT qua inbox/bot -> chuỗi chăm sóc "lead chưa thanh toán".
  // MẶC ĐỊNH TẮT — chỉ chạy khi đặt biến môi trường HUB_CHAM_SOC_XIN_SDT=1 trên Netlify (anh duyệt nội dung trước).
  let queued = false;
  if (loai === "xin_sdt" && phone && process.env.HUB_CHAM_SOC_XIN_SDT === "1") {
    const paid = await paidAny(email, phone);
    if (!paid) {
      await enqueueAutomation("lead_registered", {
        email: email ?? "",
        phone,
        dedupeKey: `hub-sdt:${phone}`,
        context: { ten: s(body.name ?? body.ho_ten, 120) || undefined },
      });
      queued = true;
    }
  }

  const res = { ok: true, khach_id: khachId, queued };
  await logRequest({ keyId: key.id, endpoint: ENDPOINT, externalId: maNgoai, status: 200, request: { loai, phone, email, psid }, response: res });
  return NextResponse.json(res);
}
