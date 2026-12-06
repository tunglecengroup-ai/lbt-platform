import { getAdminActor, logStaff } from "@/lib/admin-guard";
import { getTin, guiTin } from "@/lib/pancake";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { normPhone } from "@/lib/zalo";

export const dynamic = "force-dynamic";

/** Hồ sơ Hub của khách (khớp theo id người nhắn hoặc SĐT) */
async function khachHub(psid: string | null, sdts: string[]) {
  const phones = sdts.map(normPhone).filter((x): x is string => !!x);
  const ors = [psid ? `psid_fb.eq.${psid.replace(/[^\w-]/g, "")}` : "", ...phones.map((p) => `sdt.eq.${p}`)].filter(Boolean);
  if (!ors.length) return null;
  const { data } = await createAdminSupabase()
    .from("khach_hang")
    .select("id, ho_ten, sdt, email, giai_doan, tong_chi_tieu, nhan")
    .is("gop_vao", null)
    .or(ors.join(","))
    .limit(1)
    .maybeSingle();
  return data;
}

/** GET /admin/hop-thu/tin?page=&conv=&khach=&sdt=a,b — tin nhắn 1 hội thoại + hồ sơ Hub */
export async function GET(req: Request) {
  const actor = await getAdminActor();
  if (!actor) return Response.json({ error: "Hết phiên đăng nhập" }, { status: 401 });
  const sp = new URL(req.url).searchParams;
  const page = sp.get("page") ?? "";
  const conv = sp.get("conv") ?? "";
  const khach = sp.get("khach");
  if (!page || !conv) return Response.json({ error: "Thiếu page/conv" }, { status: 400 });
  try {
    const [tin, hub] = await Promise.all([
      getTin(page, conv, khach ? [khach] : []),
      khachHub(khach, (sp.get("sdt") ?? "").split(",").filter(Boolean)).catch(() => null),
    ]);
    return Response.json({ tin, hub }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

/** POST /admin/hop-thu/tin {page, conv, noi_dung, binh_luan_id?} — người bấm Gửi mới gửi, không có gửi tự động ở đây */
export async function POST(req: Request) {
  const actor = await getAdminActor();
  if (!actor) return Response.json({ error: "Hết phiên đăng nhập" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { page?: string; conv?: string; noi_dung?: string; binh_luan_id?: string | null; nhan_rieng?: boolean; post_id?: string | null };
  const noiDung = String(b.noi_dung ?? "").trim().slice(0, 2000);
  if (!b.page || !b.conv || !noiDung) return Response.json({ error: "Thiếu nội dung" }, { status: 400 });
  try {
    await guiTin(b.page, b.conv, noiDung, b.binh_luan_id || null, b.nhan_rieng && b.post_id ? { postId: b.post_id } : null);
    await logStaff(actor, "action", "hop_thu_gui", { page: b.page, conv: b.conv, noi_dung: noiDung.slice(0, 200) });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
