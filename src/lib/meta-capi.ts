import "server-only";
import { createHash } from "node:crypto";
import { marketingUrl, siteUrl } from "@/lib/site";

/**
 * Meta Conversions API (gửi sự kiện từ máy chủ) — đơn được ghi nhận kể cả khi trình duyệt chặn Pixel / iOS.
 * Cần NEXT_PUBLIC_META_PIXEL_ID + META_CAPI_TOKEN (Events Manager → Cài đặt → Tạo mã truy cập).
 * event_id trùng với Pixel phía trình duyệt -> Meta tự loại trùng.
 */
const sha = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");
/** 0912345678 -> 84912345678 (chuẩn E.164 không dấu +) */
const phoneE164 = (p: string) => {
  const d = p.replace(/\D/g, "");
  return d.startsWith("0") ? `84${d.slice(1)}` : d;
};

type Buyer = { customer_email: string | null; customer_phone: string | null; customer_name?: string | null };

/** Thông tin khách đã mã hóa để Meta khớp với người đã bấm quảng cáo */
function hashedUser(buyer: Buyer) {
  const user: Record<string, string[]> = {};
  if (buyer.customer_email) user.em = [sha(buyer.customer_email)];
  if (buyer.customer_phone) user.ph = [sha(phoneE164(buyer.customer_phone))];
  const name = (buyer.customer_name ?? "").trim().split(/\s+/);
  if (name.length > 1) {
    user.fn = [sha(name[name.length - 1])];
    user.ln = [sha(name[0])];
  }
  user.country = [sha("vn")];
  return user;
}

/** Gửi 1 sự kiện; lỗi chỉ ghi log, không làm hỏng việc đăng ký của khách */
async function send(event: Record<string, unknown>) {
  const pixel = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const token = process.env.META_CAPI_TOKEN;
  if (!pixel || !token) return;
  const version = process.env.META_GRAPH_VERSION || "v23.0";
  const body = {
    data: [{ event_time: Math.floor(Date.now() / 1000), action_source: "website", ...event }],
    ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
  };
  try {
    const res = await fetch(`https://graph.facebook.com/${version}/${pixel}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) console.error("Meta CAPI", event.event_name, res.status, (await res.text()).slice(0, 300));
  } catch (e) {
    console.error("Meta CAPI", event.event_name, e);
  }
}

/**
 * Khách vừa đăng ký trên trang bán = "Hoàn tất đăng ký" (camp tối ưu theo sự kiện này). Gửi cả đơn 0đ.
 * event_id trùng với track("generate_lead") trên trình duyệt.
 */
export async function sendMetaLead(order: Buyer & {
  code: string;
  amount_vnd: number;
  itemId: string;
  itemName: string;
  pageUrl: string;
  /** Dấu vết trình duyệt: giúp Meta gắn lượt đăng ký đúng quảng cáo */
  client: { ip?: string; userAgent?: string; fbp?: string; fbc?: string };
}) {
  const { ip, userAgent, fbp, fbc } = order.client;
  await send({
    event_name: "CompleteRegistration",
    event_id: `generate_lead_${order.code}`,
    event_source_url: order.pageUrl,
    user_data: {
      ...hashedUser(order),
      ...(ip ? { client_ip_address: ip } : {}),
      ...(userAgent ? { client_user_agent: userAgent } : {}),
      ...(fbp ? { fbp } : {}),
      ...(fbc ? { fbc } : {}),
    },
    custom_data: { currency: "VND", value: order.amount_vnd, content_ids: [order.itemId], content_name: order.itemName, content_type: "product" },
  });
}

export async function sendMetaPurchase(order: {
  code: string;
  amount_vnd: number;
  customer_email: string | null;
  customer_phone: string | null;
  customer_name?: string | null;
  itemId: string;
  itemName: string;
  orderId: string;
}) {
  if (order.amount_vnd <= 0) return;
  await send({
    event_name: "Purchase",
    event_id: `purchase_${order.code}`,
    event_source_url: `${marketingUrl || siteUrl}/don-hang/${order.orderId}`,
    user_data: hashedUser(order),
    custom_data: {
      currency: "VND",
      value: order.amount_vnd,
      content_ids: [order.itemId],
      content_name: order.itemName,
      content_type: "product",
      order_id: order.code,
    },
  });
}
