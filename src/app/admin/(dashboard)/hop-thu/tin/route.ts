import { getAdminActor, logStaff } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { guiTinHoiThoai } from "@/lib/chat/gui";
import type { Tep } from "@/lib/chat/store";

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
  const { data: cho } = await db.from("chat_gui").select("id, noi_dung, nguoi, trang_thai, loi, tao_luc").eq("hoi_thoai_id", ht).in("trang_thai", ["cho", "dang_gui", "loi"]).order("tao_luc").limit(20);
  return Response.json(
    {
      tin: (tin ?? []).map((m) => ({
        id: m.ma_ngoai, tuPage: m.tu_page, nguoi: m.nguoi ?? "", noiDung: m.noi_dung ?? "", luc: m.luc, tep: m.tep as Tep[],
        cha: m.binh_luan_cha, an: m.an, daXoa: m.da_xoa, daThich: m.da_thich,
      })),
      bai,
      hub,
      cho: (cho ?? []).map((g) => ({ id: g.id, noiDung: g.noi_dung, nguoi: g.nguoi, trangThai: g.trang_thai, loi: g.loi, luc: g.tao_luc })),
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
  try {
    const r = await guiTinHoiThoai(b.ht, noiDung, { binhLuanId: b.binh_luan_id, nhanRieng: b.nhan_rieng, nguoi: tenNguoiGui(actor) });
    await logStaff(actor, "action", "hop_thu_gui", { ht: b.ht, noi_dung: noiDung.slice(0, 200) });
    return Response.json({ ok: true, ...r });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
