"use server";

import { redirect } from "next/navigation";
import { createAdminSupabase } from "@/lib/supabase/admin";

/** Khách trả lời lời mời combo (1 lần duy nhất). Giá lấy trong DB, không nhận từ form. */
export async function answerOto(form: FormData) {
  const id = String(form.get("order_id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const { error } = await createAdminSupabase().rpc("answer_landing_oto", { p_order: id, p_accept: form.get("answer") === "yes" });
  if (error) throw error;
  redirect(`/don-hang/${id}`);
}
