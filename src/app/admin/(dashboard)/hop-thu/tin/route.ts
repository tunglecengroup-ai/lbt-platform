import { getAdminActor, logStaff } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";
import * as fb from "@/lib/chat/facebook";
import { kenhTheoId, nhanTin, type Tep } from "@/lib/chat/store";

export const dynamic = "force-dynamic";

/** GET /admin/hop-thu/tin?ht=<id> — tin nhắn 1 hội thoại + bài viết (bình luận) + hồ sơ Hub. Mở là tính đã đọc. */
export async function GET(req: Request) {
  const actor = await getAdminActor();
  if (!actor) return Response.json({ error: "Hết phiên đăng nhập" }, { status: 401 });
  const ht = new URL(req.url).searchParams.get("ht") ?? "";
  const db = createAdminSupabase();
  const { data: h } = await db.from("chat_hoi_thoai").select("id, kenh_id, loai, post_id, chua_doc, khach_id").eq("id", ht).maybeSingle();
  if (!h) return Response.json({ error: "Không thấy hội thoại" }, { status: 404 });
  const [{ data: tin }, bai, hub] = await Promise.all([
    db.from("chat_tin").select("id, ma_ngoai, tu_page, nguoi, noi_dung, tep, luc, binh_luan_cha, an, da_xoa, da_thich").eq("hoi_thoai_id", ht).order("luc").limit(500),
    h.post_id ? db.from("chat_bai").select("noi_dung, anh, link").eq("id", h.post_id).maybeSingle().then((r) => r.data) : null,
    h.khach_id ? db.from("khach_hang").select("id, ho_ten, sdt, email, giai_doan, tong_chi_tieu").eq("id", h.khach_id).maybeSingle().then((r) => r.data) : null,
    h.chua_doc > 0 ? db.from("chat_hoi_thoai").update({ chua_doc: 0 }).eq("id", ht) : null,
  ]);
  return Response.json(
    {
      tin: (tin ?? []).map((m) => ({
        id: m.ma_ngoai, tuPage: m.tu_page, nguoi: m.nguoi ?? "", noiDung: m.noi_dung ?? "", luc: m.luc, tep: m.tep as Tep[],
        cha: m.binh_luan_cha, an: m.an, daXoa: m.da_xoa, daThich: m.da_thich,
      })),
      bai,
      hub,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

const tenNguoiGui = (a: Awaited<ReturnType<typeof getAdminActor>>) => (a?.role === "staff" ? a.name : "Lê Bá Tùng");

/** POST /admin/hop-thu/tin {ht, noi_dung, binh_luan_id?, nhan_rieng?} — chỉ gửi khi người bấm Gửi */
export async function POST(req: Request) {
  const actor = await getAdminActor();
  if (!actor) return Response.json({ error: "Hết phiên đăng nhập" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { ht?: string; noi_dung?: string; binh_luan_id?: string | null; nhan_rieng?: boolean };
  const noiDung = String(b.noi_dung ?? "").trim().slice(0, 2000);
  if (!b.ht || !noiDung) return Response.json({ error: "Thiếu nội dung" }, { status: 400 });
  const db = createAdminSupabase();
  const { data: h } = await db.from("chat_hoi_thoai").select("id, kenh_id, loai, khach_ma, khach_nhan_cuoi, ten").eq("id", b.ht).maybeSingle();
  if (!h) return Response.json({ error: "Không thấy hội thoại" }, { status: 404 });
  const kenh = await kenhTheoId(h.kenh_id);
  if (!kenh?.token) return Response.json({ error: "Kênh chưa kết nối" }, { status: 400 });
  const nguoi = tenNguoiGui(actor);
  const luc = new Date();
  try {
    if (kenh.nen_tang !== "facebook") throw new Error("Kênh này chưa hỗ trợ gửi");
    if (h.loai === "INBOX") {
      const ngoai24h = !h.khach_nhan_cuoi || Date.now() - new Date(h.khach_nhan_cuoi).getTime() > 86400_000;
      const r = await fb.sendMessage(kenh.ma_ngoai, kenh.token, h.khach_ma!, noiDung, ngoai24h);
      await nhanTin({ kenh, loai: "INBOX", ma: h.khach_ma!, khachMa: h.khach_ma, maTin: r.message_id, tuPage: true, nguoi, noiDung, luc, hoiThoaiId: h.id });
    } else if (!b.binh_luan_id) {
      throw new Error("Chọn bình luận cần trả lời");
    } else if (b.nhan_rieng) {
      const r = await fb.privateReply(kenh.ma_ngoai, kenh.token, b.binh_luan_id, noiDung);
      // Nhắn riêng mở 1 hội thoại inbox với người bình luận
      await nhanTin({ kenh, loai: "INBOX", ma: r.recipient_id, khachMa: r.recipient_id, ten: h.ten, maTin: r.message_id, tuPage: true, nguoi, noiDung, luc });
    } else {
      const r = await fb.replyComment(b.binh_luan_id, kenh.token, noiDung);
      await nhanTin({ kenh, loai: "COMMENT", ma: "", khachMa: null, maTin: r.id, tuPage: true, nguoi, noiDung, luc, cha: b.binh_luan_id, hoiThoaiId: h.id });
    }
    await logStaff(actor, "action", "hop_thu_gui", { ht: h.id, noi_dung: noiDung.slice(0, 200) });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
