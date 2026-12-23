"use server";

import { redirect } from "next/navigation";
import { createAdminSupabase } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f-]{36}$/i;

/** Khách trả lời lời mời mua thêm (1 lần duy nhất): chọn 1 khóa, cả hai, hoặc bỏ qua. Giá lấy trong DB, không nhận từ form. */
export async function answerOto(form: FormData) {
  const id = String(form.get("order_id") ?? "");
  if (!UUID.test(id)) return;
  const courses = form.get("answer") === "no" ? [] : String(form.get("courses") ?? "").split(",").filter((c) => UUID.test(c));
  if (form.get("answer") !== "no" && !courses.length) return;
  const { error } = await createAdminSupabase().rpc("answer_landing_oto", { p_order: id, p_courses: courses });
  if (error) throw error;
  redirect(`/don-hang/${id}`);
}
