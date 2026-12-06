import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminActor } from "@/lib/admin-guard";
import { oauthUrl } from "@/lib/chat/facebook";

export const dynamic = "force-dynamic";

/** Bấm "Đăng nhập Facebook" -> sang Facebook chọn Fanpage + cấp quyền. CHỈ CHỦ. */
export async function GET(req: Request) {
  const actor = await getAdminActor();
  if (actor?.role !== "owner") return new Response("Chỉ chủ kết nối kênh", { status: 403 });
  const origin = new URL(req.url).origin;
  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(oauthUrl(`${origin}/admin/hop-thu/ket-noi/facebook/callback`, state));
  res.cookies.set("fb_oauth_state", state, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/admin/hop-thu" });
  return res;
}
