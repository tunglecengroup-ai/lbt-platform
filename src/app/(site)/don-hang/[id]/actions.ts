"use server";

import { redirect } from "next/navigation";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { withVat } from "@/lib/vat";

const UUID = /^[0-9a-f-]{36}$/i;

/** Khách trả lời lời mời mua thêm (1 lần duy nhất): chọn 1 khóa, cả hai, hoặc bỏ qua. Giá lấy trong DB, không nhận từ form. */
export async function answerOto(form: FormData) {
  const id = String(form.get("order_id") ?? "");
  if (!UUID.test(id)) return;
  const courses = form.get("answer") === "no" ? [] : String(form.get("courses") ?? "").split(",").filter((c) => UUID.test(c));
  if (form.get("answer") !== "no" && !courses.length) return;
  const db = createAdminSupabase();
  const { data: before } = await db.from("orders").select("amount_vnd, created_at").eq("id", id).maybeSingle();
  const { data: ok, error } = await db.rpc("answer_landing_oto", { p_order: id, p_courses: courses });
  if (error) throw error;
  // Hàm trong DB cộng giá mua thêm chưa VAT. Nó chỉ trả true đúng 1 lần cho mỗi đơn nên VAT không bị cộng 2 lần.
  if (ok && before && courses.length) {
    const { data: after } = await db.from("orders").select("amount_vnd").eq("id", id).single();
    const extra = (after?.amount_vnd ?? 0) - before.amount_vnd;
    const total = before.amount_vnd + withVat(extra, before.created_at);
    if (after && total !== after.amount_vnd) {
      const { error: vatError } = await db.from("orders").update({ amount_vnd: total }).eq("id", id).eq("status", "pending").eq("amount_vnd", after.amount_vnd);
      if (vatError) throw vatError;
    }
  }
  redirect(`/don-hang/${id}`);
}
