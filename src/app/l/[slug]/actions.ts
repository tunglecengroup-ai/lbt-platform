"use server";

import { readAttribution } from "@/lib/attribution";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { sendMetaLead } from "@/lib/meta-capi";
import { marketingUrl, siteUrl } from "@/lib/site";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { cleanUtm, getLandingById } from "@/lib/landing";
import { createOrder, fulfillOrder } from "@/lib/orders";
import { CONSENT_ERROR, CONSENT_TEXT } from "@/lib/consent";
import { findActiveHold, getSlots, SlotFullError } from "@/lib/slots";

export type LandingCheckoutState = { error?: string };

const FULL = "Các chỗ còn lại vừa có người giữ. Chỗ nào quá hạn thanh toán sẽ mở lại, anh/chị xem số chỗ trên trang nhé.";
/** Trang bắt buộc phải có giữ chỗ (không bán khi chưa đọc được số suất) */
const SLOT_ONLY = new Set(["ads99a"]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Đặt mua từ trang bán: giá lấy từ trang (hoặc khóa/gói) trong DB, không tin form. Đơn nhớ trang + UTM. */
export async function landingCheckout(_prev: LandingCheckoutState, form: FormData): Promise<LandingCheckoutState> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const phone = String(form.get("phone") ?? "").replace(/[^\d+]/g, "");
  if (name.length < 2) return { error: "Vui lòng nhập họ tên" };
  if (!EMAIL_RE.test(email)) return { error: "Email chưa đúng — đây là email dùng để đăng nhập học" };
  if (phone.length < 9) return { error: "Vui lòng nhập số điện thoại" };

  const landing = await getLandingById(String(form.get("landing_id") ?? ""));
  if (!landing || !landing.is_published) return { error: "Trang đăng ký đã đóng" };

  // Chặn ở máy chủ: không đồng ý thì không tạo đơn, không khóa chỗ, không lưu thông tin
  const needConsent = SLOT_ONLY.has(landing.slug);
  if (needConsent && form.get("consent") !== "yes") return { error: CONSENT_ERROR };

  const db = createAdminSupabase();
  let item: { courseId?: string; planId?: string; title: string; price: number } | null = null;
  if (landing.plan_id) {
    const { data } = await db.from("membership_plans").select("id, name, price_vnd").eq("id", landing.plan_id).maybeSingle();
    if (data) item = { planId: data.id, title: data.name, price: data.price_vnd };
  } else if (landing.course_id) {
    const { data } = await db.from("courses").select("id, title, price_vnd").eq("id", landing.course_id).maybeSingle();
    if (data) item = { courseId: data.id, title: data.title, price: data.price_vnd };
  }
  if (!item) return { error: "Trang chưa gắn khóa học — báo quản trị viên" };
  const amount = landing.price_vnd ?? item.price;

  // Trang có giữ chỗ: khách đang giữ thì quay lại đúng đơn đó, không khóa thêm suất
  const slots = await getSlots(landing.id);
  if (!slots && SLOT_ONLY.has(landing.slug)) return { error: "Hệ thống giữ chỗ đang bận, anh/chị thử lại sau ít phút" };
  if (slots) {
    const hold = await findActiveHold(landing.id, email, phone);
    if (hold?.same) redirect(`/don-hang/${hold.id}`);
    if (hold) return { error: "Số điện thoại hoặc email này đang giữ 1 chỗ. Vui lòng điền đúng thông tin lúc trước để thanh toán tiếp." };
    if (slots.remaining <= 0) return { error: FULL };
  }

  const utm: Record<string, unknown> = {};
  for (const [k, v] of form.entries()) if (k.startsWith("utm_")) utm[k] = v;

  let order;
  try {
    order = await createOrder({
    courseId: item.courseId,
    planId: item.planId,
    itemTitle: item.title,
    amount,
    name,
    email,
    phone,
    attribution: await readAttribution(),
    landingId: landing.id,
    landingSlug: landing.slug,
    utm: cleanUtm(utm),
    holdSlot: !!slots,
    consentText: needConsent ? CONSENT_TEXT : undefined,
    });
  } catch (e) {
    if (e instanceof SlotFullError) return { error: FULL };
    throw e;
  }
  // Báo "Hoàn tất đăng ký" từ máy chủ: không phụ thuộc Pixel trên máy khách. Khách từ chối cookie thì không gửi.
  if (form.get("no_tracking") !== "1") {
    const [head, jar] = await Promise.all([headers(), cookies()]);
    await sendMetaLead({
      code: order.code,
      amount_vnd: order.amount_vnd,
      customer_email: order.customer_email,
      customer_phone: order.customer_phone,
      customer_name: order.customer_name,
      itemId: item.courseId ?? item.planId ?? "unknown",
      itemName: item.title,
      pageUrl: `${marketingUrl || siteUrl}/l/${landing.slug}`,
      client: {
        ip: head.get("x-nf-client-connection-ip") ?? head.get("x-forwarded-for")?.split(",")[0].trim(),
        userAgent: head.get("user-agent") ?? undefined,
        fbp: jar.get("_fbp")?.value,
        fbc: jar.get("_fbc")?.value ?? (String(form.get("fbc") ?? "").slice(0, 500) || undefined),
      },
    });
  }
  if (amount === 0) await fulfillOrder(order.id, "free");
  redirect(`/don-hang/${order.id}`);
}
