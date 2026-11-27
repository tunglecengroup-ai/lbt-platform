import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { STAFF_COOKIE, verifyStaffToken } from "@/lib/staff-auth";

export type AdminActor =
  | { role: "owner" }
  | { role: "staff"; id: string; name: string; username: string };

/** Ai đang đăng nhập khu admin: chủ (APP_PASSWORD) hay nhân viên (tài khoản riêng), hoặc null */
export const getAdminActor = cache(async (): Promise<AdminActor | null> => {
  const secret = process.env.APP_SESSION_SECRET;
  const jar = await cookies();
  if (!secret) return process.env.NODE_ENV === "production" ? null : { role: "owner" };
  if (jar.get("lbt_session")?.value === secret) return { role: "owner" };
  const staffId = verifyStaffToken(jar.get(STAFF_COOKIE)?.value, secret);
  if (!staffId) return null;
  const { data } = await createAdminSupabase()
    .from("admin_staff")
    .select("id, username, full_name, is_active")
    .eq("id", staffId)
    .maybeSingle();
  if (!data || !data.is_active) return null;
  return { role: "staff", id: data.id, name: data.full_name, username: data.username };
});

/** Rút gọn dữ liệu form để ghi nhật ký (bỏ mã nội bộ của Next, cắt chữ dài, file chỉ ghi tên) */
function summarizeForm(form?: FormData | null) {
  if (!form || typeof form.entries !== "function") return null;
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of form.entries()) {
    if (k.startsWith("$ACTION") || k.startsWith("$")) continue;
    const val = typeof v === "string" ? (v.length > 500 ? v.slice(0, 500) + "…" : v) : `[file] ${v.name} (${v.size} byte)`;
    const prev = out[k];
    out[k] = prev === undefined ? val : Array.isArray(prev) ? [...prev, val] : [prev, val];
  }
  return out;
}

async function requestMeta() {
  const h = await headers();
  return {
    ip: (h.get("x-nf-client-connection-ip") || h.get("x-forwarded-for") || "").split(",")[0].trim() || null,
    user_agent: h.get("user-agent")?.slice(0, 300) || null,
  };
}

/** Ghi nhật ký hoạt động của nhân viên (chỉ chủ xem ở /admin/nhat-ky). Lỗi ghi log không làm hỏng thao tác. */
export async function logStaff(
  actor: AdminActor | null,
  kind: "action" | "blocked" | "view",
  action: string,
  detail?: unknown,
) {
  if (!actor || actor.role !== "staff") return;
  try {
    await createAdminSupabase()
      .from("admin_audit_log")
      .insert({ staff_id: actor.id, staff_name: actor.name, kind, action, detail: detail ?? null, ...(await requestMeta()) });
  } catch {
    /* bỏ qua */
  }
}

/**
 * Server Action gọi được bằng POST trực tiếp -> mỗi action admin phải tự kiểm tra lại phiên.
 * Truyền tên thao tác + form để ghi nhật ký khi người làm là nhân viên.
 */
export async function assertAdmin(action?: string, form?: FormData | null): Promise<AdminActor> {
  const actor = await getAdminActor();
  if (!actor) throw new Error("Không có quyền admin");
  if (actor.role === "staff") await logStaff(actor, "action", action || "unknown", summarizeForm(form));
  return actor;
}

/** Thao tác CHỈ CHỦ được làm (xóa dữ liệu, API key…). Nhân viên bấm -> ghi nhật ký "bị chặn" rồi báo lỗi. */
export async function assertOwner(action: string, form?: FormData | null): Promise<AdminActor> {
  const actor = await getAdminActor();
  if (!actor) throw new Error("Không có quyền admin");
  if (actor.role === "staff") {
    await logStaff(actor, "blocked", action, summarizeForm(form));
    throw new Error("Tài khoản nhân viên không có quyền thực hiện thao tác này (xóa dữ liệu / cấu hình hệ thống).");
  }
  return actor;
}

export const isStaff = (a: AdminActor | null): a is Extract<AdminActor, { role: "staff" }> => a?.role === "staff";

/** Đang đăng nhập admin? (không ném lỗi — dùng để cho xem trước trang chưa xuất bản) */
export async function isAdminSession() {
  return !!(await getAdminActor());
}
