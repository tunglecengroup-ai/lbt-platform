import { getAdminActor } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { HUB_TEP } from "@/lib/hub";

export const dynamic = "force-dynamic";

/**
 * GET /admin/khach/tep?ten=HUB_DA_MUA — xuất CSV tệp quảng cáo từ LBT Hub (view hub_tep_quang_cao).
 * CHỈ CHỦ tải được (có SĐT/email khách). Định dạng nạp thẳng Facebook Custom Audience: phone (84…), email, fn.
 */
export async function GET(req: Request) {
  const actor = await getAdminActor();
  if (!actor || actor.role !== "owner") return new Response("Chỉ chủ tải được tệp khách hàng", { status: 403 });
  const ten = new URL(req.url).searchParams.get("ten") ?? "";
  if (!HUB_TEP.some((t) => t.id === ten)) return new Response("Tên tệp không hợp lệ", { status: 400 });

  const db = createAdminSupabase();
  const rows: { sdt: string | null; email: string | null; ho_ten: string | null }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("hub_tep_quang_cao").select("sdt, email, ho_ten").eq("tep", ten).range(from, from + 999);
    if (error) return new Response(error.message, { status: 500 });
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = ["phone,email,fn"];
  for (const r of rows) {
    const phone = r.sdt ? "84" + r.sdt.slice(1) : "";
    const fn = (r.ho_ten ?? "").trim().split(/\s+/).pop() ?? "";
    lines.push([phone, r.email ?? "", fn].map((x) => cell(x.replace(/^[=+\-@]/, ""))).join(","));
  }
  const day = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  return new Response("﻿" + lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${ten}_${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
