import { getAdminActor } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type Row = {
  id: string; loai: "INBOX" | "COMMENT"; ma_ngoai: string; khach_ma: string | null; ten: string | null; anh: string | null; post_id: string | null;
  snippet: string | null; cap_nhat: string; khach_nhan_cuoi: string | null; chua_doc: number; page_tra_loi_cuoi: boolean; nguoi_tra_loi: string | null;
  sdt: string[]; nhan: string[]; trang_thai: string; khach_id: string | null;
  chat_kenh: { id: string; nen_tang: string; ten: string | null; ma_ngoai: string; bat: boolean } | null;
};

/** GET /admin/hop-thu/du-lieu?ngay=30 — hội thoại mọi kênh từ database riêng (chủ + nhân viên) */
export async function GET(req: Request) {
  const actor = await getAdminActor();
  if (!actor) return Response.json({ error: "Hết phiên đăng nhập" }, { status: 401 });
  const ngay = Math.min(90, Math.max(1, Number(new URL(req.url).searchParams.get("ngay")) || 30));
  const db = createAdminSupabase();
  const [{ data, error }, { data: kenh }] = await Promise.all([
    db
      .from("chat_hoi_thoai")
      .select("id, loai, ma_ngoai, khach_ma, ten, anh, post_id, snippet, cap_nhat, khach_nhan_cuoi, chua_doc, page_tra_loi_cuoi, nguoi_tra_loi, sdt, nhan, trang_thai, khach_id, chat_kenh!inner(id, nen_tang, ten, ma_ngoai, bat)")
      .eq("chat_kenh.bat", true)
      .gte("cap_nhat", new Date(Date.now() - ngay * 86400_000).toISOString())
      .order("cap_nhat", { ascending: false })
      .limit(400),
    db.from("chat_kenh").select("id, nen_tang, ten, bat, webhook_ok, dong_bo_luc, song_luc").order("ngay_tao"),
  ]);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const now = Date.now();
  const hoiThoai = ((data ?? []) as unknown as Row[]).map((h) => ({
    id: h.id,
    pageId: h.chat_kenh?.id ?? "",
    pageTen: h.chat_kenh?.ten ?? "",
    kenh: h.chat_kenh?.nen_tang ?? "facebook",
    loai: h.loai,
    ten: h.ten || "(chưa rõ tên)",
    avatar: h.anh,
    khachId: h.khach_ma,
    snippet: h.snippet ?? "",
    capNhat: h.cap_nhat,
    daXem: h.chua_doc === 0,
    chuaDoc: h.chua_doc,
    sdt: h.sdt ?? [],
    tags: h.nhan ?? [],
    postId: h.post_id,
    pageTraLoiCuoi: h.page_tra_loi_cuoi,
    nguoiTraLoi: h.nguoi_tra_loi,
    trangThai: h.trang_thai,
    hubId: h.khach_id,
    ngoai24h: h.loai === "INBOX" && (!h.khach_nhan_cuoi || now - new Date(h.khach_nhan_cuoi).getTime() > 86400_000),
  }));
  const loi = (kenh ?? []).length === 0 ? ["Chưa kết nối kênh nào — vào Cài đặt kênh để kết nối."] : [];
  for (const k of kenh ?? [])
    if (k.nen_tang === "zalo" && k.bat && (!k.song_luc || now - new Date(k.song_luc).getTime() > 180_000))
      loi.push(`Zalo "${k.ten}": cầu Zalo trên máy anh không chạy — tin mới chưa về, tin gửi đang chờ.`);
  return Response.json({ hoiThoai, loi, kenh: kenh ?? [] }, { headers: { "Cache-Control": "no-store" } });
}
