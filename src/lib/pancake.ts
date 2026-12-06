import "server-only";

/**
 * Hộp thư đa kênh — đọc/gửi tin qua Pancake (pages.fm) public API.
 * Pancake đã gom sẵn Fanpage, Zalo cá nhân, TikTok → web chỉ làm 1 cửa sổ chung.
 * Token page CHỈ nằm ở máy chủ: biến môi trường PANCAKE_PAGES trên Netlify, dạng JSON
 *   [{"id":"1466944243164260","ten":"Lê Bá Tùng","kenh":"facebook","token":"..."}, ...]
 */

const API = "https://pages.fm/api/public_api/v1";

export type Kenh = "facebook" | "zalo" | "tiktok" | "instagram";
export type PancakePage = { id: string; ten: string; kenh: Kenh; token: string };

export type HoiThoai = {
  id: string;
  pageId: string;
  pageTen: string;
  kenh: Kenh;
  loai: "INBOX" | "COMMENT";
  ten: string;
  avatar: string | null;
  khachId: string | null;
  snippet: string;
  capNhat: string;
  daXem: boolean;
  sdt: string[];
  tags: string[];
  postId: string | null;
  /** Tin cuối do page/nhân viên gửi (hiện mũi tên ↩ như Pancake) */
  pageTraLoiCuoi: boolean;
  nguoiTraLoi: string | null;
};

export type Tep =
  | { loai: "ad"; adId: string; anh: string | null; moTa: string; url: string | null }
  | { loai: "bai"; tieuDe: string; moTa: string; anh: string | null; url: string | null }
  | { loai: "anh"; url: string }
  | { loai: "trich"; nguoi: string; noiDung: string }
  | { loai: "tep"; ten: string; url: string | null };

export type Tin = {
  id: string;
  tuPage: boolean;
  nguoi: string;
  noiDung: string;
  luc: string;
  tep: Tep[];
  /** Bình luận: id để trả lời đúng bình luận này */
  laBinhLuan: boolean;
  laBaiGoc: boolean;
};

export function pancakePages(): PancakePage[] {
  const raw = process.env.PANCAKE_PAGES;
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as Partial<PancakePage>[];
    return arr
      .filter((p) => p.id && p.token)
      .map((p) => ({ id: String(p.id), ten: String(p.ten ?? p.id), kenh: (p.kenh ?? "facebook") as Kenh, token: String(p.token) }));
  } catch {
    return [];
  }
}

const findPage = (id: string) => pancakePages().find((p) => p.id === id) ?? null;
/** Pancake trả giờ UTC không có "Z" */
const iso = (s: unknown) => {
  const t = String(s ?? "");
  if (!t) return new Date(0).toISOString();
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(t) ? t : `${t}Z`).toISOString();
};
const strip = (t: unknown) => String(t ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(20_000) });
  const text = await res.text();
  let j: unknown;
  try {
    j = JSON.parse(text);
  } catch {
    throw new Error(`Pancake trả về không phải JSON (HTTP ${res.status})`);
  }
  if (!res.ok) throw new Error(`Pancake HTTP ${res.status}: ${text.slice(0, 200)}`);
  return j as T;
}

type RawConv = {
  id: string;
  type?: string;
  snippet?: string;
  updated_at?: string;
  seen?: boolean;
  post_id?: string;
  recent_phone_numbers?: (string | { phone_number?: string })[];
  tags?: (string | { text?: string; name?: string })[];
  customers?: { id?: string; fb_id?: string; name?: string; avatar_url?: string }[];
  from?: { id?: string; name?: string };
  last_sent_by?: { id?: string; name?: string; admin_name?: string };
};

const laPage = (p: PancakePage, id?: string) => !!id && [p.id, p.id.split("_").pop()].includes(String(id));

/** Khách thật của hội thoại (bỏ chính page — bình luận page tự đăng dưới bài của mình). null = không có khách */
function mapConv(p: PancakePage, c: RawConv): HoiThoai | null {
  const cus = (c.customers ?? []).filter((x) => !laPage(p, x.fb_id) && !laPage(p, x.id) && x.name !== p.ten);
  const cu = cus[0];
  if (!cu && String(c.type ?? "").toUpperCase() === "COMMENT") return null;
  return {
    id: String(c.id),
    pageId: p.id,
    pageTen: p.ten,
    kenh: p.kenh,
    loai: String(c.type ?? "INBOX").toUpperCase() === "COMMENT" ? "COMMENT" : "INBOX",
    ten: cu?.name || c.from?.name || "(không tên)",
    avatar: cu?.avatar_url ?? null,
    khachId: cu?.fb_id ?? c.from?.id ?? null,
    snippet: strip(c.snippet).replace(/^\[(Share|Photo|Sticker|Image)\]\s*/i, "").slice(0, 140),
    capNhat: iso(c.updated_at),
    daXem: c.seen !== false,
    sdt: (c.recent_phone_numbers ?? [])
      .map((x) => (typeof x === "string" ? x : x?.phone_number ?? ""))
      .filter(Boolean)
      .slice(0, 3),
    tags: (c.tags ?? []).map((t) => (typeof t === "string" ? t : t?.text ?? t?.name ?? "")).filter(Boolean),
    postId: c.post_id ?? null,
    pageTraLoiCuoi: laPage(p, c.last_sent_by?.id),
    nguoiTraLoi: c.last_sent_by?.admin_name ?? null,
  };
}

/** Gom hội thoại mọi kênh trong `ngay` ngày gần nhất, mới nhất lên đầu. Kênh lỗi không làm hỏng kênh khác. */
export async function listHoiThoai(ngay = 7) {
  const pages = pancakePages();
  const until = Math.floor(Date.now() / 1000);
  const since = until - ngay * 86400;
  const loi: string[] = [];
  const lists = await Promise.all(
    pages.map(async (p) => {
      try {
        const out: HoiThoai[] = [];
        for (let n = 1; n <= 3; n++) {
          const q = new URLSearchParams({ page_access_token: p.token, since: String(since), until: String(until), page_number: String(n), page_size: "50" });
          const r = await call<{ conversations?: RawConv[]; data?: RawConv[] }>(`${API}/pages/${p.id}/conversations?${q}`);
          const cs = r.conversations ?? r.data ?? [];
          out.push(...cs.map((c) => mapConv(p, c)).filter((x): x is HoiThoai => !!x));
          if (cs.length < 50) break;
        }
        return out;
      } catch (e) {
        loi.push(`${p.ten} (${p.kenh}): ${(e as Error).message.slice(0, 120)}`);
        return [];
      }
    }),
  );
  const all = lists.flat().sort((a, b) => b.capNhat.localeCompare(a.capNhat));
  return { hoiThoai: all, loi, kenh: pages.map(({ id, ten, kenh }) => ({ id, ten, kenh })) };
}

type RawMsg = {
  id: string;
  message?: string;
  original_message?: string;
  inserted_at?: string;
  is_removed?: boolean;
  type?: string;
  is_parent?: boolean;
  from?: { id?: string; name?: string; admin_name?: string; ai_generated?: boolean };
  attachments?: RawAtt[];
};
type RawAtt = {
  type?: string; url?: string; title?: string; name?: string; description?: string; ad_id?: string; message?: string;
  image_data?: { url?: string }; payload?: { url?: string }; media?: { image?: { src?: string } }; target?: { url?: string };
  post_attachments?: { url?: string; description?: string; type?: string }[];
  from?: { name?: string };
};

function mapTep(a: RawAtt): Tep | null {
  const t = String(a.type ?? "");
  if (t === "ad_click") {
    const pa = a.post_attachments?.[0];
    return { loai: "ad", adId: String(a.ad_id ?? ""), anh: pa?.url ?? null, moTa: strip(pa?.description), url: a.url ?? null };
  }
  if (t === "share" || t === "link")
    return { loai: "bai", tieuDe: strip(a.title), moTa: strip(a.description).slice(0, 400), anh: a.media?.image?.src ?? null, url: a.target?.url ?? a.url ?? null };
  if (t === "replied_message") return { loai: "trich", nguoi: a.from?.name ?? "", noiDung: strip(a.message).slice(0, 200) };
  const url = a.url ?? a.image_data?.url ?? a.payload?.url ?? a.media?.image?.src ?? null;
  if (url && /photo|image|sticker|animated/.test(t)) return { loai: "anh", url };
  if (t === "attachment" && !url) return null; // Pancake gắn tên mẫu tin, không có tệp thật
  return { loai: "tep", ten: a.title ?? a.name ?? t, url };
}

export async function getTin(pageId: string, convId: string, khachIds: string[] = []) {
  const p = findPage(pageId);
  if (!p) throw new Error("Không có kênh này trong PANCAKE_PAGES");
  const q = new URLSearchParams({ page_access_token: p.token, current_count: "0" });
  const r = await call<{ messages?: RawMsg[]; data?: RawMsg[] }>(`${API}/pages/${p.id}/conversations/${encodeURIComponent(convId)}/messages?${q}`);
  const ids = new Set([p.id, p.id.split("_").pop()!]);
  const khach = new Set(khachIds.filter(Boolean));
  const tin: Tin[] = (r.messages ?? r.data ?? [])
    .filter((m) => !m.is_removed)
    .map((m) => {
      const fid = String(m.from?.id ?? "");
      const tuPage = ids.has(fid) || (!!fid && khach.size > 0 && !khach.has(fid) && !!(m.from?.admin_name || m.from?.ai_generated));
      return {
        id: String(m.id),
        tuPage,
        nguoi: tuPage ? m.from?.admin_name || (m.from?.ai_generated ? "Pancake AI" : p.ten) : m.from?.name || "Khách",
        noiDung: strip(m.original_message ?? m.message),
        luc: iso(m.inserted_at),
        tep: (m.attachments ?? []).map(mapTep).filter((x): x is Tep => !!x),
        laBinhLuan: String(m.type ?? "").toUpperCase() === "COMMENT",
        laBaiGoc: !!m.is_parent,
      };
    })
    .sort((a, b) => a.luc.localeCompare(b.luc));
  return tin;
}

/** Gửi tin: INBOX → reply_inbox; COMMENT → trả lời đúng bình luận (message_id), hoặc nhắn riêng (private_replies) */
export async function guiTin(
  pageId: string,
  convId: string,
  noiDung: string,
  binhLuanId?: string | null,
  nhanRieng?: { postId: string } | null,
) {
  const p = findPage(pageId);
  if (!p) throw new Error("Không có kênh này trong PANCAKE_PAGES");
  const body = binhLuanId && nhanRieng
    ? { action: "private_replies", post_id: nhanRieng.postId, message_id: binhLuanId, message: noiDung }
    : binhLuanId
      ? { action: "reply_comment", message_id: binhLuanId, message: noiDung }
      : { action: "reply_inbox", message: noiDung };
  const q = new URLSearchParams({ page_access_token: p.token });
  const r = await call<{ success?: boolean; error?: unknown; message?: string }>(
    `${API}/pages/${p.id}/conversations/${encodeURIComponent(convId)}/messages?${q}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
  );
  if (r.success === false || r.error) throw new Error(`Pancake từ chối: ${JSON.stringify(r).slice(0, 200)}`);
  return r;
}
