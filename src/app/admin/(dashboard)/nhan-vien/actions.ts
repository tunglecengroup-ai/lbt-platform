"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { assertOwner } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { hashPassword } from "@/lib/staff-auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Mật khẩu ngẫu nhiên dễ đọc (bỏ ký tự dễ nhầm 0/O, 1/l/I) */
function genPassword() {
  const abc = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 10 }, () => abc[randomInt(abc.length)]).join("");
}

export type StaffState = { error?: string; message?: string; password?: string; username?: string };

export async function createStaff(_prev: StaffState, form: FormData): Promise<StaffState> {
  await assertOwner("createStaff");
  const username = str(form, "username").toLowerCase();
  const fullName = str(form, "full_name");
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) return { error: "Tên đăng nhập 3–32 ký tự: chữ thường không dấu, số, dấu . _ -" };
  if (!fullName) return { error: "Nhập họ tên nhân viên" };
  const password = str(form, "password") || (genPassword());
  if (password.length < 8) return { error: "Mật khẩu tối thiểu 8 ký tự" };
  const { error } = await createAdminSupabase()
    .from("admin_staff")
    .insert({ username, full_name: fullName, password_hash: hashPassword(password) });
  if (error) return { error: error.code === "23505" ? "Tên đăng nhập đã tồn tại" : error.message };
  revalidatePath("/admin/nhan-vien");
  return { message: "Đã tạo tài khoản", username, password };
}

export async function resetStaffPassword(_prev: StaffState, form: FormData): Promise<StaffState> {
  await assertOwner("resetStaffPassword");
  const id = str(form, "id");
  const password = genPassword();
  const { data, error } = await createAdminSupabase()
    .from("admin_staff")
    .update({ password_hash: hashPassword(password) })
    .eq("id", id)
    .select("username")
    .single();
  if (error || !data) return { error: error?.message || "Không thấy nhân viên" };
  return { message: "Đã đặt mật khẩu mới", username: data.username, password };
}

export async function updateStaff(form: FormData) {
  await assertOwner("updateStaff");
  const fullName = str(form, "full_name");
  const patch: Record<string, unknown> = { is_active: form.get("is_active") === "on" };
  if (fullName) patch.full_name = fullName;
  await createAdminSupabase().from("admin_staff").update(patch).eq("id", str(form, "id"));
  revalidatePath("/admin/nhan-vien");
}
