/**
 * Theo dõi chuyển đổi phía trình duyệt — GA4 (gtag) + Meta Pixel (fbq). An toàn khi chưa cài ID (không làm gì).
 * Tên sự kiện theo chuẩn GA4; tự đổi sang sự kiện chuẩn của Meta.
 */
type Gtag = (...args: unknown[]) => void;
type Fbq = ((...args: unknown[]) => void) & { callMethod?: unknown };
declare global {
  interface Window {
    gtag?: Gtag;
    fbq?: Fbq;
    dataLayer?: unknown[];
    ttq?: { track: (event: string, params?: Record<string, unknown>, opts?: Record<string, unknown>) => void };
  }
}

/** Khóa localStorage lưu lựa chọn ở bảng cookie: "granted" | "denied" */
export const COOKIE_CONSENT_KEY = "lbt_consent";
export const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID || "";
export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";
export const ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || "";
export const ADS_PURCHASE_LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_LABEL || "";
/** Pixel TikTok: chỉ tải ở trang ads99a và đơn hàng của trang đó (component TikTokPixel). Chạy ở máy thì tắt. */
export const TIKTOK_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || (process.env.NODE_ENV === "production" ? "CBMKFTRC77UBFBMLN3PG" : "");
export const trackingEnabled = () => !!(GA4_ID || PIXEL_ID || ADS_ID);

export type TrackItem = { id: string; name: string; price: number; category?: string };

type EventMap = {
  view_item: { item: TrackItem };
  begin_checkout: { item: TrackItem };
  sign_up: { method?: string };
  /** Giữ chỗ thành công trên trang bán (đã điền form, có đơn). Camp Facebook tối ưu theo sự kiện này */
  generate_lead: { transactionId: string; value: number; item: TrackItem };
  /** Khách bấm nút nhắn tin (Messenger / Zalo) */
  contact: { channel: "messenger" | "zalo" | "ai" };
  purchase: { transactionId: string; value: number; item: TrackItem };
};

const META: Record<keyof EventMap, string> = {
  view_item: "ViewContent",
  begin_checkout: "InitiateCheckout",
  sign_up: "CompleteRegistration",
  generate_lead: "CompleteRegistration",
  contact: "Contact",
  purchase: "Purchase",
};

/** TikTok dùng tên riêng cho đơn đã trả tiền, còn lại giống Meta */
const TIKTOK: Record<keyof EventMap, string> = { ...META, purchase: "CompletePayment" };

export function track<K extends keyof EventMap>(event: K, data: EventMap[K]) {
  if (typeof window === "undefined") return;
  // eventID trùng với Conversions API phía máy chủ -> Meta tự loại trùng
  const eventId = "transactionId" in data ? `${event}_${(data as { transactionId: string }).transactionId}` : undefined;
  const item = "item" in data ? (data as { item: TrackItem }).item : null;
  const value = "value" in data ? (data as { value: number }).value : item?.price;
  const gaItems = item ? [{ item_id: item.id, item_name: item.name, item_category: item.category, price: item.price, quantity: 1 }] : undefined;

  if (window.gtag && (GA4_ID || ADS_ID)) {
    const params: Record<string, unknown> = { currency: "VND", value, items: gaItems };
    if ("transactionId" in data) params.transaction_id = (data as { transactionId: string }).transactionId;
    if (event === "sign_up") params.method = (data as EventMap["sign_up"]).method ?? "email";
    if (event === "contact") { params.method = (data as EventMap["contact"]).channel; delete params.value; delete params.currency; }
    window.gtag("event", event, params);
    if (event === "purchase" && ADS_ID && ADS_PURCHASE_LABEL) {
      window.gtag("event", "conversion", { send_to: `${ADS_ID}/${ADS_PURCHASE_LABEL}`, value, currency: "VND", transaction_id: params.transaction_id });
    }
  }
  if (window.fbq && PIXEL_ID) {
    const params: Record<string, unknown> = item
      ? { content_ids: [item.id], content_name: item.name, content_type: "product", value, currency: "VND" }
      : {};
    window.fbq("track", META[event], params, eventId ? { eventID: eventId } : undefined);
  }
  if (window.ttq && TIKTOK_ID) {
    const params: Record<string, unknown> = item
      ? { contents: [{ content_id: item.id, content_name: item.name, content_type: "product", price: value, quantity: 1 }], value, currency: "VND" }
      : {};
    window.ttq.track(TIKTOK[event], params, eventId ? { event_id: eventId } : undefined);
  }
}
