import { NextResponse } from "next/server";
import { apiError, authenticate, logRequest } from "@/lib/api-auth";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { guiTinHoiThoai } from "@/lib/chat/gui";

export const dynamic = "force-dynamic";

/** GET /api/v1/chat/hoi-thoai/<id>/tin — tin nhắn (dạng giống Pancake: from.id = id kênh nếu page gửi) */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await authenticate(req))) return apiError(401, "unauthorized", "Sai API key");
  const { id } = await ctx.params;
  const db = createAdminSupabase();
  const { data: h } = await db.from("chat_hoi_thoai").select("kenh_id, khach_ma, ten, loai").eq("id", id).maybeSingle();
  if (!h) return apiError(404, "not_found", "Không thấy hội thoại");
  const { data } = await db.from("chat_tin").select("ma_ngoai, tu_page, nguoi, noi_dung, tep, luc, binh_luan_cha, da_xoa").eq("hoi_thoai_id", id).order("luc", { ascending: false }).limit(30);
  return NextResponse.json({
    messages: (data ?? [])
      .filter((m) => !m.da_xoa)
      .reverse()
      .map((m) => ({
        id: m.ma_ngoai,
        type: h.loai,
        message: m.noi_dung,
        original_message: m.noi_dung,
        inserted_at: m.luc,
        parent_id: m.binh_luan_cha,
        attachments: (m.tep as { loai: string; url?: string }[]).map((t) => ({ type: t.loai === "anh" ? "photo" : t.loai, url: t.url ?? null })),
        from: m.tu_page ? { id: h.kenh_id, name: m.nguoi, admin_name: m.nguoi } : { id: h.khach_ma, name: m.nguoi ?? h.ten },
      })),
  });
}

/** POST {action: reply_inbox | reply_comment | private_replies, message, message_id?} — bot CSKH gửi (tên người gửi "Bot CSKH") */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const key = await authenticate(req);
  if (!key) return apiError(401, "unauthorized", "Sai API key");
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as { action?: string; message?: string; message_id?: string; nguoi?: string };
  try {
    const r = await guiTinHoiThoai(id, String(b.message ?? ""), {
      binhLuanId: b.action === "reply_inbox" ? null : b.message_id ?? null,
      nhanRieng: b.action === "private_replies",
      nguoi: String(b.nguoi ?? "Bot CSKH").slice(0, 60),
    });
    await logRequest({ keyId: key.id, endpoint: "POST /api/v1/chat/hoi-thoai/tin", status: 200, request: { ht: id, action: b.action }, response: r });
    return NextResponse.json({ success: true, ...r });
  } catch (e) {
    return NextResponse.json({ success: false, error: (e as Error).message }, { status: 502 });
  }
}
