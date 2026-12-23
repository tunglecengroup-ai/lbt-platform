import { NextResponse } from "next/server";
import { getSlots } from "@/lib/slots";

/** GET /api/l/slots?id=<landing_id> — số suất thật của trang bán (không lưu cache) */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  const slots = /^[0-9a-f-]{36}$/i.test(id) ? await getSlots(id) : null;
  if (!slots) return NextResponse.json({ error: "not_found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(slots, { headers: { "Cache-Control": "no-store" } });
}
