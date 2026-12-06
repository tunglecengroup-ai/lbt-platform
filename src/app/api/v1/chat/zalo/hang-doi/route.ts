import { NextResponse } from "next/server";
import { apiError, authenticate } from "@/lib/api-auth";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { kenhZalo } from "@/lib/chat/store";

export const dynamic = "force-dynamic";

/** POST /api/v1/chat/zalo/hang-doi {tai_khoan:{uid,ten}} — cầu Zalo báo còn sống + nhận tin cần gửi (khóa lại 2 phút) */
export async function POST(req: Request) {
  if (!(await authenticate(req))) return apiError(401, "unauthorized", "Sai API key");
  const b = (await req.json().catch(() => ({}))) as { tai_khoan?: { uid: string; ten?: string; anh?: string } };
  if (!b.tai_khoan?.uid) return apiError(422, "missing", "Thiếu tai_khoan.uid");
  const kenh = await kenhZalo(b.tai_khoan);
  const db = createAdminSupabase();
  const qua = new Date(Date.now() - 120_000).toISOString();
  const { data } = await db
    .from("chat_gui")
    .select("id, noi_dung, trang_thai, tao_luc, chat_hoi_thoai(ma_ngoai)")
    .eq("kenh_id", kenh.id)
    .or(`trang_thai.eq.cho,and(trang_thai.eq.dang_gui,gui_luc.lt.${qua})`)
    .order("tao_luc")
    .limit(10);
  const viec = (data ?? []).map((g) => ({ id: g.id, thread_id: (g.chat_hoi_thoai as unknown as { ma_ngoai: string }).ma_ngoai, noi_dung: g.noi_dung }));
  if (viec.length) await db.from("chat_gui").update({ trang_thai: "dang_gui", gui_luc: new Date().toISOString() }).in("id", viec.map((v) => v.id));
  return NextResponse.json({ ok: true, bat: kenh.bat, viec });
}
