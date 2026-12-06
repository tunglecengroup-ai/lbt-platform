import { NextResponse } from "next/server";
import { apiError, authenticate } from "@/lib/api-auth";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { kenhTheoId, nhanTin } from "@/lib/chat/store";

export const dynamic = "force-dynamic";

/** POST /api/v1/chat/zalo/ket-qua {id, ok, msg_id?, loi?} — cầu Zalo báo đã gửi / lỗi */
export async function POST(req: Request) {
  if (!(await authenticate(req))) return apiError(401, "unauthorized", "Sai API key");
  const b = (await req.json().catch(() => ({}))) as { id?: string; ok?: boolean; msg_id?: string | number; loi?: string };
  const db = createAdminSupabase();
  const { data: g } = await db.from("chat_gui").select("id, kenh_id, hoi_thoai_id, noi_dung, nguoi, chat_hoi_thoai(ma_ngoai)").eq("id", b.id ?? "").maybeSingle();
  if (!g) return apiError(404, "not_found", "Không thấy tin chờ gửi");
  if (!b.ok) {
    await db.from("chat_gui").update({ trang_thai: "loi", loi: String(b.loi ?? "lỗi").slice(0, 300) }).eq("id", g.id);
    return NextResponse.json({ ok: true });
  }
  const maTin = b.msg_id ? `zalo:${b.msg_id}` : `zalo-gui:${g.id}`;
  await db.from("chat_gui").update({ trang_thai: "da_gui", ma_tin: maTin, gui_luc: new Date().toISOString() }).eq("id", g.id);
  const kenh = await kenhTheoId(g.kenh_id);
  const ma = (g.chat_hoi_thoai as unknown as { ma_ngoai: string }).ma_ngoai;
  if (kenh) await nhanTin({ kenh, loai: "INBOX", ma, khachMa: ma, maTin, tuPage: true, nguoi: g.nguoi, noiDung: g.noi_dung, luc: new Date(), hoiThoaiId: g.hoi_thoai_id });
  return NextResponse.json({ ok: true });
}
