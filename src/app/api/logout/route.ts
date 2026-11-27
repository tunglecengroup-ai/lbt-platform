import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { STAFF_COOKIE, verifyStaffToken } from "@/lib/staff-auth";

export async function GET(request: Request) {
  const staffId = verifyStaffToken((await cookies()).get(STAFF_COOKIE)?.value, process.env.APP_SESSION_SECRET);
  if (staffId) {
    await createAdminSupabase()
      .from("admin_audit_log")
      .insert({ staff_id: staffId, kind: "logout", action: "logout" })
      .then(() => null, () => null);
  }
  const res = NextResponse.redirect(new URL("/admin/login", request.url));
  res.cookies.set("lbt_session", "", { path: "/", maxAge: 0 });
  res.cookies.set(STAFF_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
