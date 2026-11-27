"use server";

import { revalidatePath } from "next/cache";
import { assertAdmin, assertOwner } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { grantCourse } from "@/lib/orders";
import { redirect } from "next/navigation";

export type ImportState = { message?: string; errors?: string[] };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function loadCourses(ids: string[]) {
  if (ids.length === 0) return [];
  const { data } = await createAdminSupabase()
    .from("courses")
    .select("id, title, access_days, gr_campaign_id")
    .in("id", ids);
  return data ?? [];
}

/**
 * Cấp quyền hàng loạt — dán danh sách xuất từ Edubit / Excel.
 * Mỗi dòng: email, họ tên, số điện thoại (phân tách bằng dấu phẩy, chấm phẩy hoặc Tab).
 */
export async function importStudents(_prev: ImportState, form: FormData): Promise<ImportState> {
  await assertAdmin("importStudents", form);
  const courses = await loadCourses(form.getAll("course_id").map(String).filter(Boolean));
  if (courses.length === 0) return { errors: ["Chưa chọn khóa học nào"] };
  const lines = String(form.get("rows") ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let ok = 0;
  const errors: string[] = [];
  for (const line of lines) {
    const [email = "", name = "", phone = ""] = line.split(/[,;\t]/).map((s) => s.trim());
    if (!EMAIL_RE.test(email)) {
      if (!/email/i.test(email)) errors.push(`Bỏ qua (email sai): ${line}`); // dòng tiêu đề thì im lặng bỏ qua
      continue;
    }
    let granted = 0;
    for (const course of courses) {
      try {
        await grantCourse({ email, name: name || null, phone: phone || null, course });
        granted++;
      } catch (e) {
        errors.push(`${email} — ${course.title}: ${(e as Error).message}`);
      }
    }
    if (granted) ok++;
  }
  revalidatePath("/admin/students");
  return { message: `Đã cấp quyền ${courses.length} khóa cho ${ok} học viên`, errors };
}

export async function revokeEnrollment(form: FormData) {
  await assertAdmin("revokeEnrollment", form);
  await createAdminSupabase().from("enrollments").update({ status: "expired" }).eq("id", String(form.get("id")));
  revalidatePath("/admin/students", "layout");
}

export async function restoreEnrollment(form: FormData) {
  await assertAdmin("restoreEnrollment", form);
  await createAdminSupabase().from("enrollments").update({ status: "active" }).eq("id", String(form.get("id")));
  revalidatePath("/admin/students", "layout");
}

/** Trang chi tiết học viên: tick khóa -> cấp quyền ngay, không cần nhập email */
export async function addCoursesToStudent(_prev: ImportState, form: FormData): Promise<ImportState> {
  await assertAdmin("addCoursesToStudent", form);
  const userId = String(form.get("user_id"));
  const { data: profile } = await createAdminSupabase()
    .from("profiles")
    .select("email, full_name, phone")
    .eq("id", userId)
    .single();
  if (!profile) return { errors: ["Không tìm thấy học viên"] };

  const courses = await loadCourses(form.getAll("course_id").map(String).filter(Boolean));
  if (courses.length === 0) return { errors: ["Chưa chọn khóa học nào"] };

  let ok = 0;
  const errors: string[] = [];
  for (const course of courses) {
    try {
      // không truyền tên/sđt để khỏi ghi đè hồ sơ hiện có
      await grantCourse({ email: profile.email, course });
      ok++;
    } catch (e) {
      errors.push(`${course.title}: ${(e as Error).message}`);
    }
  }
  revalidatePath("/admin/students", "layout");
  return { message: ok ? `Đã thêm ${ok} khóa cho ${profile.full_name || profile.email}` : undefined, errors };
}

/** Xóa hẳn 1 quyền học (khác "Khóa quyền" là tạm khóa, mở lại được) */
export async function deleteEnrollment(form: FormData) {
  await assertOwner("deleteEnrollment", form);
  await createAdminSupabase().from("enrollments").delete().eq("id", String(form.get("id")));
  revalidatePath("/admin/students", "layout");
}

/** Xóa học viên khỏi hệ thống: tài khoản đăng nhập + hồ sơ + quyền học + tiến độ (đơn hàng giữ lại để đối soát) */
export async function deleteStudent(form: FormData) {
  await assertOwner("deleteStudent", form);
  const userId = String(form.get("user_id"));
  const { error } = await createAdminSupabase().auth.admin.deleteUser(userId);
  if (error) throw new Error(`Không xóa được tài khoản: ${error.message}`);
  revalidatePath("/admin/students", "layout");
  redirect("/admin/students?deleted=1");
}

/**
 * Sửa thời hạn học 1 khóa của học viên.
 * - extend = 30/90/365: cộng thêm số ngày tính từ hạn cũ (hoặc từ hôm nay nếu đã hết hạn)
 * - không có extend: lấy ngày trong ô "expires_on" (YYYY-MM-DD, hết hạn cuối ngày giờ VN); để trống = học trọn đời
 * Hạn mới ở tương lai thì tự mở lại quyền học (status active).
 */
export async function updateEnrollmentExpiry(form: FormData) {
  await assertAdmin("updateEnrollmentExpiry", form);
  const id = String(form.get("id") ?? "");
  const db = createAdminSupabase();
  const { data: e } = await db.from("enrollments").select("expires_at").eq("id", id).maybeSingle();
  if (!e) throw new Error("Không tìm thấy quyền học");

  let expires: string | null;
  const extend = Number(form.get("extend") ?? 0);
  if (extend > 0) {
    const base = e.expires_at && new Date(e.expires_at) > new Date() ? new Date(e.expires_at) : new Date();
    expires = new Date(base.getTime() + extend * 86_400_000).toISOString();
  } else {
    const day = String(form.get("expires_on") ?? "").trim();
    if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Ngày hết hạn chưa đúng");
    expires = day ? new Date(`${day}T23:59:59+07:00`).toISOString() : null;
  }
  const patch: { expires_at: string | null; status?: string } = { expires_at: expires };
  if (!expires || new Date(expires) > new Date()) patch.status = "active";
  const { error } = await db.from("enrollments").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/students", "layout");
}
