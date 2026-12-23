import "server-only";
import { createAdminSupabase } from "@/lib/supabase/admin";

/** Trang bán có giữ chỗ (bảng landing_offers). Trang không cấu hình -> null, bán như thường. */
export type SlotState = { total: number; sold: number; held: number; remaining: number };

export type LandingOffer = {
  hold_minutes: number;
  oto_title: string | null;
  oto_price_vnd: number | null;
  oto_compare_vnd: number | null;
  oto_course_ids: string[];
};

export class SlotFullError extends Error {}

export async function getSlots(landingId: string): Promise<SlotState | null> {
  const { data, error } = await createAdminSupabase().rpc("landing_slot_state", { p_landing: landingId });
  if (error) {
    console.error("landing_slot_state", error.message);
    return null;
  }
  return (data as SlotState[] | null)?.[0] ?? null;
}

export async function getOffer(landingId: string): Promise<LandingOffer | null> {
  const { data } = await createAdminSupabase()
    .from("landing_offers")
    .select("hold_minutes, oto_title, oto_price_vnd, oto_compare_vnd, oto_course_ids")
    .eq("landing_id", landingId)
    .maybeSingle();
  return data as LandingOffer | null;
}

/** Khóa 1 suất cho đơn; false = hết suất */
export async function claimSlot(orderId: string) {
  const { data, error } = await createAdminSupabase().rpc("claim_landing_slot", { p_order: orderId });
  if (error) throw error;
  return !!data;
}

/** Đơn đang giữ chỗ còn hạn của cùng khách (trùng SĐT hoặc email) trên trang này */
export async function findActiveHold(landingId: string, email: string, phone: string) {
  const { data, error } = await createAdminSupabase()
    .from("orders")
    .select("id, customer_email, customer_phone")
    .eq("landing_id", landingId)
    .eq("status", "pending")
    .gt("hold_expires_at", new Date().toISOString());
  if (error) throw error;
  const e = email.trim().toLowerCase();
  const hit = (data ?? []).find((o) => o.customer_email === e || o.customer_phone === phone);
  return hit ? { id: hit.id as string, same: hit.customer_email === e && hit.customer_phone === phone } : null;
}

/** Số giây còn lại của lượt giữ, tính theo giờ máy chủ */
export function secondsLeft(iso: string) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 1000));
}
