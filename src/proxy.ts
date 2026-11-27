import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { refreshStudentSession, stripUserHeaders } from "@/lib/supabase/proxy";
import { STAFF_COOKIE, isOwnerOnlyPath, verifyStaffToken } from "@/lib/staff-auth";
import { learnHost, learnUrl, marketingHost, marketingUrl, siteUrl, splitDomains } from "@/lib/site";

/** Trang thuộc tên miền học (hoc.lebatung.com) */
const isLearnPath = (p: string) =>
  p === "/hoc" || p.startsWith("/hoc/") || p === "/admin" || p.startsWith("/admin/") || p.startsWith("/auth/");
/** Trang quảng bá (lebatung.com) — vào nhầm tên miền học thì chuyển về */
const isMarketingPath = (p: string) =>
  p.startsWith("/khoa-hoc") || p.startsWith("/blog") || p.startsWith("/p/") || p.startsWith("/don-hang") || p.startsWith("/thanh-vien") || p.startsWith("/chung-nhan");

/** Tách 2 tên miền: mỗi trang chỉ sống ở 1 nơi, vào nhầm thì chuyển (giữ nguyên đường dẫn + query) */
/** Tên miền cũ (Edubit) — chuyển hẳn 301 về trang quảng bá, giữ nguyên đường dẫn (link khóa cũ đã map trong next.config.ts) */
const LEGACY_HOSTS = new Set(["lebatung.vn", "www.lebatung.vn"]);

export function routeByHost(request: NextRequest) {
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  const { pathname, search } = request.nextUrl;
  if (LEGACY_HOSTS.has(host)) {
    // Khu học/admin trên tên miền cũ -> thẳng sang hoc.lebatung.com, còn lại -> lebatung.com
    const target = splitDomains && isLearnPath(pathname) ? learnUrl : marketingUrl || siteUrl;
    return NextResponse.redirect(target + pathname + search, 301);
  }
  if (!splitDomains) return null;
  const go = (base: string, path = pathname) => NextResponse.redirect(base + path + search, 308);

  if (host === "www." + marketingHost) return go(marketingUrl);
  if (host === marketingHost && isLearnPath(pathname)) return go(learnUrl);
  if (host === learnHost) {
    if (pathname === "/") return NextResponse.redirect(learnUrl + "/hoc", 307);
    if (isMarketingPath(pathname)) return go(marketingUrl);
  }
  return null;
}

/**
 * Cổng bảo vệ — 3 khu:
 *  • Công khai     (/, /khoa-hoc, /don-hang, /api/webhooks…) -> ai cũng vào được
 *  • Khu HỌC VIÊN  (/hoc/*)   -> cần phiên Supabase Auth (đăng nhập bằng mã email ở /hoc/dang-nhap, đăng ký ở /hoc/dang-ky)
 *  • Khu ADMIN     (/admin/*) -> chủ: cookie "lbt_session" khớp APP_SESSION_SECRET; nhân viên: cookie "lbt_staff" có chữ ký (đăng nhập ở /admin/login)
 * Khi bật tách tên miền (src/lib/site.ts): quảng bá ở lebatung.com, học + admin ở hoc.lebatung.com.
 */
/** Bài cũ trên lebatung.vn đã xóa hẳn -> 410 Gone để Google gỡ khỏi kết quả tìm kiếm nhanh (so khớp tiền tố vì slug dài) */
const GONE_PREFIXES = ["/blog/bac-si-nguyen-ngoc", "/blog/founder-do-hai-vuong"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // Không tin header user từ trình duyệt — chỉ proxy được đặt (sau khi xác minh phiên)
  stripUserHeaders(request);
  const pass = () => NextResponse.next({ request });

  const moved = routeByHost(request);
  if (moved) return moved;

  if (GONE_PREFIXES.some((p) => pathname.startsWith(p))) {
    return new NextResponse(
      '<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Bài viết đã gỡ</title><body style="font-family:sans-serif;text-align:center;padding:64px 16px"><h1>Bài viết này đã được gỡ</h1><p><a href="/blog">Xem các bài viết khác</a></p></body></html>',
      { status: 410, headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex" } },
    );
  }

  // ----- Khu admin -----
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") return pass();
    const secret = process.env.APP_SESSION_SECRET;
    const session = request.cookies.get("lbt_session")?.value;
    if (!secret || session === secret) return pass();
    // Nhân viên: chữ ký phiên hợp lệ (còn hoạt động hay không thì layout/assertAdmin kiểm tra DB)
    const staffId = verifyStaffToken(request.cookies.get(STAFF_COOKIE)?.value, secret);
    if (staffId) {
      if (isOwnerOnlyPath(pathname)) {
        await logStaffView(request, staffId, "blocked", pathname);
        return NextResponse.redirect(new URL("/admin", request.url));
      }
      // Ghi lượt xem trang (bỏ qua prefetch của Link — không phải người xem thật)
      if (request.method === "GET" && !request.headers.get("next-router-prefetch") && request.headers.get("purpose") !== "prefetch") {
        await logStaffView(request, staffId, "view", pathname + request.nextUrl.search);
      }
      return pass();
    }
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Webhook ngân hàng không mang cookie -> khỏi làm mới phiên
  if (pathname.startsWith("/api/webhooks/")) return pass();

  const learnArea = (pathname === "/hoc" || pathname.startsWith("/hoc/")) && pathname !== "/hoc/dang-nhap" && pathname !== "/hoc/dang-ky";

  // Khách chưa đăng nhập (không có cookie phiên Supabase) -> khỏi gọi Supabase Auth, đỡ 1 lượt chờ mỗi trang
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    if (!learnArea) return pass();
    const url = new URL("/hoc/dang-nhap", request.url);
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }

  const { response, user } = await refreshStudentSession(request);

  // ----- Khu học viên -----
  if (learnArea) {
    if (!user) {
      const url = new URL("/hoc/dang-nhap", request.url);
      url.searchParams.set("from", pathname);
      return NextResponse.redirect(url);
    }
  }

  return response;
}

/** Ghi nhật ký nhân viên thẳng qua REST (service role) — lỗi thì bỏ qua, không chặn trang */
async function logStaffView(request: NextRequest, staffId: string, kind: "view" | "blocked", action: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  try {
    await fetch(`${url}/rest/v1/admin_audit_log`, {
      method: "POST",
      headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        staff_id: staffId,
        kind,
        action: action.slice(0, 500),
        ip: (request.headers.get("x-nf-client-connection-ip") || request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || null,
        user_agent: request.headers.get("user-agent")?.slice(0, 300) || null,
      }),
      signal: AbortSignal.timeout(2500),
    });
  } catch {
    /* bỏ qua */
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
