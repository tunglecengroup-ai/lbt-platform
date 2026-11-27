import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { STAFF_COOKIE, STAFF_SESSION_SECONDS, signStaffToken, verifyPassword } from "@/lib/staff-auth";

const THIRTY_DAYS = 60 * 60 * 24 * 30;

const cookieOpts = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

/**
 * Đăng nhập khu admin.
 * - Bỏ trống tên đăng nhập  -> chủ, so với APP_PASSWORD
 * - Có tên đăng nhập        -> nhân viên (bảng admin_staff)
 */
export async function POST(request: Request) {
  const secret = process.env.APP_SESSION_SECRET;
  const expected = process.env.APP_PASSWORD;

  let password = "";
  let username = "";
  try {
    const body = await request.json();
    password = typeof body?.password === "string" ? body.password : "";
    username = typeof body?.username === "string" ? body.username.trim().toLowerCase() : "";
  } catch {
    return NextResponse.json({ ok: false, error: "Yêu cầu không hợp lệ" }, { status: 400 });
  }

  if (!expected || !secret) {
    return NextResponse.json({ ok: false, error: "Server chưa cấu hình mật khẩu" }, { status: 500 });
  }

  if (!username) {
    if (password !== expected) {
      return NextResponse.json({ ok: false, error: "Mật khẩu không đúng" }, { status: 401 });
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set("lbt_session", secret, cookieOpts(THIRTY_DAYS));
    res.cookies.set(STAFF_COOKIE, "", { path: "/", maxAge: 0 });
    return res;
  }

  // ----- Nhân viên -----
  const db = createAdminSupabase();
  const meta = {
    ip: (request.headers.get("x-nf-client-connection-ip") || request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || null,
    user_agent: request.headers.get("user-agent")?.slice(0, 300) || null,
  };
  const { data: staff } = await db
    .from("admin_staff")
    .select("id, full_name, password_hash, is_active")
    .eq("username", username)
    .maybeSingle();

  if (!staff || !staff.is_active || !verifyPassword(password, staff.password_hash)) {
    await db
      .from("admin_audit_log")
      .insert({ staff_id: staff?.id ?? null, staff_name: staff?.full_name ?? null, kind: "login_failed", action: username, ...meta })
      .then(() => null, () => null);
    return NextResponse.json({ ok: false, error: "Tên đăng nhập hoặc mật khẩu không đúng" }, { status: 401 });
  }

  await Promise.all([
    db.from("admin_staff").update({ last_login_at: new Date().toISOString() }).eq("id", staff.id),
    db.from("admin_audit_log").insert({ staff_id: staff.id, staff_name: staff.full_name, kind: "login", action: username, ...meta }),
  ]).catch(() => null);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(STAFF_COOKIE, signStaffToken(staff.id, secret), cookieOpts(STAFF_SESSION_SECONDS));
  res.cookies.set("lbt_session", "", { path: "/", maxAge: 0 });
  return res;
}
