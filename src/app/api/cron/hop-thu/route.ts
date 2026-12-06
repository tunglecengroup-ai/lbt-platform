import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { dongBoTatCa } from "@/lib/chat/store";

export const dynamic = "force-dynamic";

/** Cron 5 phút (netlify/functions/automation-cron.mts): đồng bộ bình luận + inbox (khi webhook chưa chạy) của hộp thư riêng */
function cronSecret() {
  if (process.env.CRON_SECRET) return process.env.CRON_SECRET;
  const base = process.env.APP_SESSION_SECRET;
  return base ? createHmac("sha256", base).update("lbt-cron").digest("hex") : "";
}

export async function GET(req: Request) {
  const secret = cronSecret();
  const got = Buffer.from((req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, ""));
  const want = Buffer.from(secret);
  if (!secret || got.length !== want.length || !timingSafeEqual(got, want)) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, dongBo: await dongBoTatCa() });
}
