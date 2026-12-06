import { getAdminActor } from "@/lib/admin-guard";
import { listHoiThoai } from "@/lib/pancake";

export const dynamic = "force-dynamic";

/** GET /admin/hop-thu/du-lieu?ngay=7 — danh sách hội thoại mọi kênh (chủ + nhân viên) */
export async function GET(req: Request) {
  const actor = await getAdminActor();
  if (!actor) return Response.json({ error: "Hết phiên đăng nhập" }, { status: 401 });
  const ngay = Math.min(30, Math.max(1, Number(new URL(req.url).searchParams.get("ngay")) || 7));
  try {
    return Response.json(await listHoiThoai(ngay), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
