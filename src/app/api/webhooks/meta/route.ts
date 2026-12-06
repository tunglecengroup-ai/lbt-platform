import { NextResponse } from "next/server";
import { checkSignature, verifyToken } from "@/lib/chat/facebook";
import { kenhTheoMa, webhookFeed, webhookMessaging } from "@/lib/chat/store";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/** Meta gọi GET 1 lần để xác minh URL webhook */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const want = verifyToken();
  if (sp.get("hub.mode") === "subscribe" && want && sp.get("hub.verify_token") === want)
    return new Response(sp.get("hub.challenge") ?? "", { status: 200 });
  return new Response("forbidden", { status: 403 });
}

type Entry = { id: string; messaging?: Parameters<typeof webhookMessaging>[1][]; changes?: { field: string; value: Parameters<typeof webhookFeed>[1] }[] };

/** Tin nhắn / bình luận mới. Luôn trả 200 nhanh (Meta gửi lại nếu lỗi); lỗi từng sự kiện chỉ ghi log. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!checkSignature(raw, req.headers.get("x-hub-signature-256"))) return new Response("bad signature", { status: 401 });
  const body = JSON.parse(raw) as { object?: string; entry?: Entry[] };
  if (body.object !== "page") return NextResponse.json({ ok: true });
  for (const e of body.entry ?? []) {
    const kenh = await kenhTheoMa("facebook", e.id);
    if (!kenh || !kenh.bat) continue;
    if (!kenh.webhook_ok) await createAdminSupabase().from("chat_kenh").update({ webhook_ok: true }).eq("id", kenh.id);
    for (const m of e.messaging ?? []) await webhookMessaging(kenh, m).catch((err) => console.error("webhook msg", (err as Error).message));
    for (const c of e.changes ?? [])
      if (c.field === "feed") await webhookFeed(kenh, c.value).catch((err) => console.error("webhook feed", (err as Error).message));
  }
  return NextResponse.json({ ok: true });
}
