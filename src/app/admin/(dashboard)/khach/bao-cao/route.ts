import { getAdminActor } from "@/lib/admin-guard";
import { buildHubReport, sendHubReport } from "@/lib/hub-report";

export const dynamic = "force-dynamic";

/**
 * GET /admin/khach/bao-cao — xem trước báo cáo ngày LBT Hub (GĐ5). CHỈ CHỦ.
 *   ?lui=0  hôm nay (tính tới giờ này) · mặc định 1 = hôm qua
 *   ?gui=1  gửi luôn lên Telegram
 * Lịch tự gửi: 8h sáng mỗi ngày qua cron /api/cron/automation.
 */
export async function GET(req: Request) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "owner") return new Response("Chỉ chủ xem được", { status: 403 });
  const sp = new URL(req.url).searchParams;
  const lui = Math.min(31, Math.max(0, Number(sp.get("lui") ?? 1) || 0));
  try {
    if (sp.get("gui") === "1") return Response.json(await sendHubReport(lui));
    const r = await buildHubReport(lui);
    return new Response(r.text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
  } catch (e) {
    return new Response((e as Error).message, { status: 500 });
  }
}
