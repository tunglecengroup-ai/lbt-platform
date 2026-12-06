import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Nối thẳng Facebook (không qua Pancake): Graph API + Webhook của app Meta "claude".
 * Bí mật trên Netlify: META_APP_SECRET. META_APP_ID có mặc định (không bí mật).
 * Mã xác minh webhook: META_WEBHOOK_VERIFY_TOKEN, không đặt thì tự suy ra từ APP_SESSION_SECRET.
 */

export const GRAPH = `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || "v21.0"}`;
export const META_APP_ID = process.env.META_APP_ID || "4703086083310996";
export const FB_SCOPES = [
  "pages_show_list",
  "pages_messaging",
  "pages_manage_metadata",
  "pages_read_engagement",
  "pages_read_user_content",
  "pages_manage_engagement",
  "business_management",
];
export const WEBHOOK_FIELDS = ["messages", "message_echoes", "messaging_postbacks", "feed"];

export function verifyToken() {
  if (process.env.META_WEBHOOK_VERIFY_TOKEN) return process.env.META_WEBHOOK_VERIFY_TOKEN;
  const base = process.env.APP_SESSION_SECRET;
  return base ? createHmac("sha256", base).update("lbt-meta-webhook").digest("hex").slice(0, 32) : "";
}

/** Kiểm chữ ký X-Hub-Signature-256 (chống giả webhook). Thiếu META_APP_SECRET -> từ chối. */
export function checkSignature(raw: string, header: string | null) {
  const secret = process.env.META_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const want = Buffer.from(`sha256=${createHmac("sha256", secret).update(raw).digest("hex")}`);
  const got = Buffer.from(header);
  return want.length === got.length && timingSafeEqual(want, got);
}

export class GraphError extends Error {
  constructor(message: string, public code?: number, public subcode?: number) {
    super(message);
  }
}

export async function graph<T = Record<string, unknown>>(
  path: string,
  token: string,
  opts: { method?: "GET" | "POST" | "DELETE"; params?: Record<string, string>; body?: unknown } = {},
): Promise<T> {
  const url = new URL(path.startsWith("http") ? path : `${GRAPH}/${path.replace(/^\//, "")}`);
  for (const [k, v] of Object.entries(opts.params ?? {})) url.searchParams.set(k, v);
  if (!url.searchParams.has("access_token")) url.searchParams.set("access_token", token);
  const res = await fetch(url, {
    method: opts.method ?? "GET",
    headers: opts.body ? { "Content-Type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const j = (await res.json().catch(() => ({}))) as { error?: { message: string; code?: number; error_subcode?: number } };
  if (j.error) throw new GraphError(j.error.message, j.error.code, j.error.error_subcode);
  return j as T;
}

// ---------------------------------------------------------------- Đăng nhập Facebook (lấy token page)

export function oauthUrl(redirectUri: string, state: string) {
  const u = new URL("https://www.facebook.com/dialog/oauth");
  u.searchParams.set("client_id", META_APP_ID);
  u.searchParams.set("redirect_uri", redirectUri);
  u.searchParams.set("state", state);
  u.searchParams.set("scope", FB_SCOPES.join(","));
  u.searchParams.set("response_type", "code");
  return u.toString();
}

/** code -> user token dài hạn */
export async function exchangeCode(code: string, redirectUri: string) {
  const secret = process.env.META_APP_SECRET;
  if (!secret) throw new Error("Thiếu META_APP_SECRET trên Netlify");
  const short = await graph<{ access_token: string }>("oauth/access_token", "", {
    params: { client_id: META_APP_ID, client_secret: secret, redirect_uri: redirectUri, code },
  });
  return longLived(short.access_token);
}

export async function longLived(userToken: string) {
  const secret = process.env.META_APP_SECRET;
  if (!secret) return userToken;
  const r = await graph<{ access_token: string }>("oauth/access_token", "", {
    params: { grant_type: "fb_exchange_token", client_id: META_APP_ID, client_secret: secret, fb_exchange_token: userToken },
  }).catch(() => null);
  return r?.access_token ?? userToken;
}

/** Danh sách page + token page (token page lấy từ user token dài hạn thì không hết hạn) */
export async function pagesOf(userToken: string) {
  const r = await graph<{ data: { id: string; name: string; access_token: string; picture?: { data?: { url?: string } } }[] }>(
    "me/accounts",
    userToken,
    { params: { fields: "id,name,access_token,picture{url}", limit: "100" } },
  );
  return r.data.map((p) => ({ id: p.id, ten: p.name, token: p.access_token, anh: p.picture?.data?.url ?? null }));
}

/** Đăng ký app nhận webhook của page */
export async function subscribePage(pageId: string, pageToken: string) {
  return graph(`${pageId}/subscribed_apps`, pageToken, { method: "POST", params: { subscribed_fields: WEBHOOK_FIELDS.join(",") } });
}

// ---------------------------------------------------------------- Gửi / thao tác

/** Nhắn Messenger. Ngoài 24h kể từ tin cuối của khách thì thử nhãn HUMAN_AGENT (7 ngày, cần quyền human_agent). */
export async function sendMessage(pageId: string, token: string, psid: string, text: string, ngoai24h: boolean) {
  const body: Record<string, unknown> = { recipient: { id: psid }, message: { text }, messaging_type: "RESPONSE" };
  if (ngoai24h) Object.assign(body, { messaging_type: "MESSAGE_TAG", tag: "HUMAN_AGENT" });
  try {
    return await graph<{ message_id: string; recipient_id: string }>(`${pageId}/messages`, token, { method: "POST", body });
  } catch (e) {
    if (e instanceof GraphError && (e.subcode === 2018278 || e.code === 10 || /24 hour|outside of allowed window/i.test(e.message)))
      throw new Error("Quá 24 giờ từ tin cuối của khách — Facebook không cho page nhắn trước. Chờ khách nhắn lại, hoặc gọi SĐT.");
    throw e;
  }
}

/** Nhắn riêng cho người bình luận (1 lần / bình luận, trong 7 ngày) */
export async function privateReply(pageId: string, token: string, commentId: string, text: string) {
  return graph<{ message_id: string; recipient_id: string }>(`${pageId}/messages`, token, {
    method: "POST",
    body: { recipient: { comment_id: commentId }, message: { text } },
  });
}

export async function replyComment(commentId: string, token: string, text: string) {
  return graph<{ id: string }>(`${commentId}/comments`, token, { method: "POST", body: { message: text } });
}

export async function hideComment(commentId: string, token: string, an: boolean) {
  return graph(commentId, token, { method: "POST", body: { is_hidden: an } });
}

export async function likeComment(commentId: string, token: string, thich: boolean) {
  return graph(`${commentId}/likes`, token, { method: thich ? "POST" : "DELETE" });
}

export async function deleteComment(commentId: string, token: string) {
  return graph(commentId, token, { method: "DELETE" });
}

export async function profile(psid: string, token: string) {
  return graph<{ name?: string; first_name?: string; last_name?: string; profile_pic?: string }>(psid, token, {
    params: { fields: "name,first_name,last_name,profile_pic" },
  }).catch(() => null);
}

// ---------------------------------------------------------------- Đọc (đồng bộ)

export type FbAttachment = { type?: string; payload?: { url?: string; title?: string; sticker_id?: number } };
export type FbComment = {
  id: string;
  message?: string;
  created_time: string;
  from?: { id: string; name: string };
  parent?: { id: string };
  attachment?: { type?: string; media?: { image?: { src?: string } }; url?: string };
  is_hidden?: boolean;
  comments?: { data: FbComment[] };
};
export type FbPost = { id: string; message?: string; created_time: string; full_picture?: string; permalink_url?: string; comments?: { data: FbComment[] } };

export async function recentPostsWithComments(pageId: string, token: string, soBai = 15) {
  const fields = `id,message,created_time,full_picture,permalink_url,comments.limit(100).order(reverse_chronological){id,message,created_time,from,attachment,is_hidden,comments.limit(50){id,message,created_time,from,parent,attachment,is_hidden}}`;
  const r = await graph<{ data: FbPost[] }>(`${pageId}/feed`, token, { params: { fields, limit: String(soBai) } });
  return r.data;
}

export type FbConvMsg = { id: string; message?: string; created_time: string; from?: { id: string; name: string }; attachments?: { data: { mime_type?: string; image_data?: { url?: string }; file_url?: string; name?: string }[] } };
export async function recentConversations(pageId: string, token: string, soHoiThoai = 25) {
  const fields = `id,updated_time,participants,messages.limit(25){id,message,created_time,from,attachments{mime_type,image_data,file_url,name}}`;
  const r = await graph<{ data: { id: string; updated_time: string; participants: { data: { id: string; name: string }[] }; messages?: { data: FbConvMsg[] } }[] }>(
    `${pageId}/conversations`,
    token,
    { params: { fields, limit: String(soHoiThoai), platform: "messenger" } },
  );
  return r.data;
}
