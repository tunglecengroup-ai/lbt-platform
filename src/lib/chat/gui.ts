import "server-only";
import { createAdminSupabase } from "@/lib/supabase/admin";
import * as fb from "@/lib/chat/facebook";
import { kenhTheoId, nhanTin } from "@/lib/chat/store";

/**
 * Gửi 1 tin vào hội thoại — dùng chung cho Hộp thư (/admin/hop-thu) và bot CSKH (/api/v1/chat).
 *  - Facebook: gọi Graph API ngay, lưu tin.
 *  - Zalo cá nhân: xếp hàng chat_gui; cầu zca-js trên máy anh lấy về gửi (vài giây), rồi báo lại.
 */
export async function guiTinHoiThoai(
  htId: string,
  noiDung: string,
  opts: { binhLuanId?: string | null; nhanRieng?: boolean; nguoi: string },
) {
  const db = createAdminSupabase();
  const text = noiDung.trim().slice(0, 2000);
  if (!text) throw new Error("Thiếu nội dung");
  const { data: h } = await db.from("chat_hoi_thoai").select("id, kenh_id, loai, khach_ma, khach_nhan_cuoi, ten").eq("id", htId).maybeSingle();
  if (!h) throw new Error("Không thấy hội thoại");
  const kenh = await kenhTheoId(h.kenh_id);
  if (!kenh) throw new Error("Kênh không còn");
  const luc = new Date();

  if (kenh.nen_tang === "zalo") {
    const { data, error } = await db.from("chat_gui").insert({ kenh_id: kenh.id, hoi_thoai_id: h.id, noi_dung: text, nguoi: opts.nguoi }).select("id").single();
    if (error) throw new Error(error.message);
    return { cho: true, id: data.id as string };
  }
  if (kenh.nen_tang !== "facebook" || !kenh.token) throw new Error("Kênh chưa kết nối");

  if (h.loai === "INBOX") {
    const ngoai24h = !h.khach_nhan_cuoi || Date.now() - new Date(h.khach_nhan_cuoi).getTime() > 86400_000;
    const r = await fb.sendMessage(kenh.ma_ngoai, kenh.token, h.khach_ma!, text, ngoai24h);
    await nhanTin({ kenh, loai: "INBOX", ma: h.khach_ma!, khachMa: h.khach_ma, maTin: r.message_id, tuPage: true, nguoi: opts.nguoi, noiDung: text, luc, hoiThoaiId: h.id });
    return { id: r.message_id };
  }
  if (!opts.binhLuanId) throw new Error("Chọn bình luận cần trả lời");
  if (opts.nhanRieng) {
    const r = await fb.privateReply(kenh.ma_ngoai, kenh.token, opts.binhLuanId, text);
    await nhanTin({ kenh, loai: "INBOX", ma: r.recipient_id, khachMa: r.recipient_id, ten: h.ten, maTin: r.message_id, tuPage: true, nguoi: opts.nguoi, noiDung: text, luc });
    return { id: r.message_id };
  }
  const r = await fb.replyComment(opts.binhLuanId, kenh.token, text);
  await nhanTin({ kenh, loai: "COMMENT", ma: "", khachMa: null, maTin: r.id, tuPage: true, nguoi: opts.nguoi, noiDung: text, luc, cha: opts.binhLuanId, hoiThoaiId: h.id });
  return { id: r.id };
}
