import { getAdminActor, logStaff } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";
import * as fb from "@/lib/chat/facebook";
import { kenhTheoId } from "@/lib/chat/store";

export const dynamic = "force-dynamic";

/**
 * POST /admin/hop-thu/thao-tac
 *  {ht, hanh_dong: "xong" | "mo" | "chua_doc" | "nhan", nhan?: string[]}            — hội thoại
 *  {ht, tin, hanh_dong: "an" | "hien" | "thich" | "bo_thich" | "xoa"}                 — bình luận (xóa: chỉ chủ)
 */
export async function POST(req: Request) {
  const actor = await getAdminActor();
  if (!actor) return Response.json({ error: "Hết phiên đăng nhập" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { ht?: string; tin?: string; hanh_dong?: string; nhan?: string[] };
  const db = createAdminSupabase();
  const { data: h } = await db.from("chat_hoi_thoai").select("id, kenh_id").eq("id", b.ht ?? "").maybeSingle();
  if (!h) return Response.json({ error: "Không thấy hội thoại" }, { status: 404 });
  try {
    switch (b.hanh_dong) {
      case "xong":
      case "mo":
        await db.from("chat_hoi_thoai").update({ trang_thai: b.hanh_dong }).eq("id", h.id);
        break;
      case "chua_doc":
        await db.from("chat_hoi_thoai").update({ chua_doc: 1 }).eq("id", h.id);
        break;
      case "nhan":
        await db.from("chat_hoi_thoai").update({ nhan: (b.nhan ?? []).map((x) => String(x).trim().slice(0, 30)).filter(Boolean).slice(0, 10) }).eq("id", h.id);
        break;
      case "an":
      case "hien":
      case "thich":
      case "bo_thich":
      case "xoa": {
        if (!b.tin) throw new Error("Thiếu bình luận");
        if (b.hanh_dong === "xoa" && actor.role !== "owner") {
          await logStaff(actor, "blocked", "hop_thu_xoa_binh_luan", { tin: b.tin });
          return Response.json({ error: "Chỉ chủ được xóa bình luận" }, { status: 403 });
        }
        const { data: t } = await db.from("chat_tin").select("id").eq("hoi_thoai_id", h.id).eq("ma_ngoai", b.tin).maybeSingle();
        if (!t) throw new Error("Bình luận không thuộc hội thoại này");
        const kenh = await kenhTheoId(h.kenh_id);
        if (!kenh?.token) throw new Error("Kênh chưa kết nối");
        if (b.hanh_dong === "an" || b.hanh_dong === "hien") {
          await fb.hideComment(b.tin, kenh.token, b.hanh_dong === "an");
          await db.from("chat_tin").update({ an: b.hanh_dong === "an" }).eq("id", t.id);
        } else if (b.hanh_dong === "thich" || b.hanh_dong === "bo_thich") {
          await fb.likeComment(b.tin, kenh.token, b.hanh_dong === "thich");
          await db.from("chat_tin").update({ da_thich: b.hanh_dong === "thich" }).eq("id", t.id);
        } else {
          await fb.deleteComment(b.tin, kenh.token);
          await db.from("chat_tin").update({ da_xoa: true }).eq("id", t.id);
        }
        break;
      }
      default:
        throw new Error("Thao tác không hợp lệ");
    }
    await logStaff(actor, "action", `hop_thu_${b.hanh_dong}`, { ht: h.id, tin: b.tin });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
