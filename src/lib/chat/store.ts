import "server-only";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { normPhone } from "@/lib/zalo";
import { enqueueAutomation, paidAny } from "@/lib/automation";
import * as fb from "@/lib/chat/facebook";

/**
 * Hộp thư đa kênh riêng — lưu & đọc tin (bảng chat_kenh / chat_hoi_thoai / chat_tin / chat_bai).
 * Nguồn vào: webhook Meta (tức thì) + đồng bộ định kỳ (cron) + tin mình gửi từ /admin/hop-thu.
 */

export type Kenh = { id: string; nen_tang: "facebook" | "instagram" | "zalo" | "tiktok"; ma_ngoai: string; ten: string | null; anh: string | null; token: string | null; bat: boolean; webhook_ok: boolean; dong_bo_luc: string | null; song_luc?: string | null };
export type Tep =
  | { loai: "ad"; adId: string; anh: string | null; moTa: string; url: string | null }
  | { loai: "bai"; tieuDe: string; moTa: string; anh: string | null; url: string | null }
  | { loai: "anh"; url: string }
  | { loai: "trich"; nguoi: string; noiDung: string }
  | { loai: "tep"; ten: string; url: string | null };

const db = () => createAdminSupabase();
const PHONE_RE = /(?:\+?84|0)(?:[\s.-]?\d){9}/g;

export async function kenhTheoMa(nenTang: string, ma: string) {
  const { data } = await db().from("chat_kenh").select("*").eq("nen_tang", nenTang).eq("ma_ngoai", ma).maybeSingle();
  return data as Kenh | null;
}
export async function kenhTheoId(id: string) {
  const { data } = await db().from("chat_kenh").select("*").eq("id", id).maybeSingle();
  return data as Kenh | null;
}
export async function dsKenh(chiBat = false) {
  let q = db().from("chat_kenh").select("*").order("ngay_tao");
  if (chiBat) q = q.eq("bat", true);
  const { data } = await q;
  return (data ?? []) as Kenh[];
}

/** Kênh Zalo theo uid nick đang đăng nhập ở cầu zca-js (tạo mới thì bật luôn) */
export async function kenhZalo(tk: { uid: string; ten?: string | null; anh?: string | null }) {
  const db = createAdminSupabase();
  const { data: co } = await db.from("chat_kenh").select("*").eq("nen_tang", "zalo").eq("ma_ngoai", tk.uid).maybeSingle();
  if (co) {
    await db.from("chat_kenh").update({ song_luc: new Date().toISOString(), ...(tk.ten ? { ten: tk.ten } : {}), ...(tk.anh ? { anh: tk.anh } : {}) }).eq("id", co.id);
    return co as Kenh;
  }
  const { data, error } = await db
    .from("chat_kenh")
    .insert({ nen_tang: "zalo", ma_ngoai: tk.uid, ten: tk.ten ?? "Zalo", anh: tk.anh ?? null, bat: true, webhook_ok: true, song_luc: new Date().toISOString() })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data as Kenh;
}

type NhanTin = {
  kenh: Kenh;
  loai: "INBOX" | "COMMENT";
  ma: string;
  khachMa: string | null;
  ten?: string | null;
  anh?: string | null;
  postId?: string | null;
  maTin: string;
  tuPage: boolean;
  nguoi: string | null;
  noiDung: string;
  tep?: Tep[];
  luc: Date;
  cha?: string | null;
  hoiThoaiId?: string | null;
};

/** Ghi 1 tin (trùng thì bỏ qua). Khách nhắn thì: tìm SĐT trong tin, nối LBT Hub. */
export async function nhanTin(t: NhanTin) {
  const { data, error } = await db().rpc("chat_nhan_tin", {
    p_kenh: t.kenh.id,
    p_loai: t.loai,
    p_ma: t.ma,
    p_khach_ma: t.khachMa,
    p_ten: t.ten ?? null,
    p_anh: t.anh ?? null,
    p_post: t.postId ?? null,
    p_ma_tin: t.maTin,
    p_tu_page: t.tuPage,
    p_nguoi: t.nguoi,
    p_noi_dung: t.noiDung,
    p_tep: t.tep ?? [],
    p_luc: t.luc.toISOString(),
    p_cha: t.cha ?? null,
    p_du_lieu: {},
    p_hoi_thoai: t.hoiThoaiId ?? null,
  });
  if (error) throw new Error(error.message);
  const row = (data as { hoi_thoai_id: string; moi: boolean }[])[0];
  if (row?.moi && !t.tuPage) await noiHub(row.hoi_thoai_id, t).catch((e) => console.warn("chat->hub", (e as Error).message));
  return row;
}

async function noiHub(htId: string, t: NhanTin) {
  const sdts = [...new Set((t.noiDung.match(PHONE_RE) ?? []).map(normPhone).filter((x): x is string => !!x))];
  const { data: ht } = await db().from("chat_hoi_thoai").select("id, sdt, khach_id, ten").eq("id", htId).maybeSingle();
  if (!ht) return;
  const sdtMoi = sdts.filter((s) => !(ht.sdt ?? []).includes(s));
  if (ht.khach_id && !sdtMoi.length) return;

  const app = t.loai === "INBOX" ? "inbox" : "inbox";
  const { data: khachId } = await db().rpc("hub_tim_hoac_tao", {
    p_sdt: sdtMoi[0] ?? null,
    p_email: null,
    p_ten: ht.ten ?? t.ten ?? null,
    p_user: null,
    p_psid: t.loai === "INBOX" ? t.khachMa : null,
    p_nguon: { kenh: app, nen_tang: t.kenh.nen_tang },
  });
  if (!khachId) return;
  await db().from("chat_hoi_thoai").update({ khach_id: khachId, sdt: [...new Set([...(ht.sdt ?? []), ...sdtMoi])] }).eq("id", htId);
  if (!ht.khach_id)
    await db().rpc("hub_ghi", {
      p_khach: khachId, p_loai: t.loai === "COMMENT" ? "binh_luan" : "chat_moi", p_app: app, p_thoi_gian: t.luc.toISOString(),
      p_du_lieu: { kenh: t.kenh.nen_tang, page: t.kenh.ten, nguon: "hop-thu-rieng" }, p_nguon_bang: "chat", p_nguon_id: `hoi_thoai:${htId}`,
    });
  for (const phone of sdtMoi) {
    await db().rpc("hub_ghi", {
      p_khach: khachId, p_loai: "xin_sdt", p_app: "inbox", p_thoi_gian: t.luc.toISOString(),
      p_du_lieu: { kenh: t.kenh.nen_tang, page: t.kenh.ten }, p_nguon_bang: "chat", p_nguon_id: `sdt:${phone}`,
    });
    // Giống /api/v1/su-kien: khách để lại SĐT chưa mua -> chuỗi chăm sóc. Tắt khẩn: HUB_CHAM_SOC_XIN_SDT=0
    if (process.env.HUB_CHAM_SOC_XIN_SDT !== "0" && !(await paidAny(null, phone)))
      await enqueueAutomation("lead_registered", { email: "", phone, dedupeKey: `hub-sdt:${phone}`, context: { ten: ht.ten ?? undefined } });
  }
}

// ---------------------------------------------------------------- Facebook: webhook

type FbMessaging = {
  sender: { id: string };
  recipient: { id: string };
  timestamp: number;
  message?: {
    mid: string; text?: string; is_echo?: boolean; app_id?: number;
    attachments?: fb.FbAttachment[];
    reply_to?: { mid: string };
    referral?: FbReferral;
  };
  referral?: FbReferral;
  read?: unknown;
};
type FbReferral = { source?: string; ad_id?: string; ads_context_data?: { ad_title?: string; photo_url?: string; post_id?: string } };
type FbFeed = {
  item?: string; verb?: string; comment_id?: string; post_id?: string; parent_id?: string; message?: string;
  from?: { id: string; name: string }; created_time?: number; photo?: string; video?: string;
};

const tepMessenger = (atts: fb.FbAttachment[] = [], ref?: FbReferral): Tep[] => {
  const out: Tep[] = [];
  if (ref?.ad_id)
    out.push({ loai: "ad", adId: ref.ad_id, anh: ref.ads_context_data?.photo_url ?? null, moTa: ref.ads_context_data?.ad_title ?? "", url: null });
  for (const a of atts) {
    const url = a.payload?.url ?? null;
    if (url && (a.type === "image" || a.payload?.sticker_id)) out.push({ loai: "anh", url });
    else if (a.type === "fallback" || a.type === "template") out.push({ loai: "bai", tieuDe: a.payload?.title ?? "", moTa: "", anh: null, url });
    else out.push({ loai: "tep", ten: a.payload?.title ?? a.type ?? "tệp", url });
  }
  return out;
};

export async function webhookMessaging(kenh: Kenh, ev: FbMessaging) {
  const m = ev.message;
  if (!m?.mid) return;
  const echo = !!m.is_echo;
  const psid = echo ? ev.recipient.id : ev.sender.id;
  let ten: string | null = null;
  let anh: string | null = null;
  const { data: cu } = await db().from("chat_hoi_thoai").select("id, ten").eq("kenh_id", kenh.id).eq("loai", "INBOX").eq("ma_ngoai", psid).maybeSingle();
  if (!cu?.ten && kenh.token) {
    const p = await fb.profile(psid, kenh.token);
    ten = p?.name ?? ([p?.first_name, p?.last_name].filter(Boolean).join(" ") || null);
    anh = p?.profile_pic ?? null;
  }
  // Tin page gửi từ chính nền tảng này đã được lưu lúc bấm Gửi (trùng mid -> bỏ qua)
  await nhanTin({
    kenh, loai: "INBOX", ma: psid, khachMa: psid, ten, anh,
    maTin: m.mid, tuPage: echo, nguoi: echo ? kenh.ten : ten ?? cu?.ten ?? null,
    noiDung: m.text ?? "", tep: tepMessenger(m.attachments, m.referral ?? ev.referral), luc: new Date(ev.timestamp),
  });
}

async function hoiThoaiCuaBinhLuan(commentId: string) {
  const { data } = await db().from("chat_tin").select("hoi_thoai_id, chat_hoi_thoai(khach_ma)").eq("ma_ngoai", commentId).maybeSingle();
  if (!data) return null;
  const ht = data.chat_hoi_thoai as unknown as { khach_ma: string | null } | null;
  return { id: data.hoi_thoai_id as string, khachMa: ht?.khach_ma ?? null };
}

async function luuBai(kenh: Kenh, postId: string) {
  const { data: co } = await db().from("chat_bai").select("id").eq("id", postId).maybeSingle();
  if (co || !kenh.token) return;
  const p = await fb.graph<{ message?: string; full_picture?: string; permalink_url?: string; created_time?: string }>(postId, kenh.token, {
    params: { fields: "message,full_picture,permalink_url,created_time" },
  }).catch(() => null);
  await db().from("chat_bai").upsert({ id: postId, kenh_id: kenh.id, noi_dung: p?.message?.slice(0, 1000) ?? null, anh: p?.full_picture ?? null, link: p?.permalink_url ?? null, luc: p?.created_time ?? null });
}

/** 1 bình luận (webhook hoặc đồng bộ). Bình luận page tự đăng ở cấp 1 thì bỏ qua (không có khách). */
export async function ghiBinhLuan(
  kenh: Kenh,
  c: { id: string; postId: string; parentId: string | null; fromId: string; fromTen: string; noiDung: string; luc: Date; anh?: string | null; an?: boolean },
) {
  const laPage = c.fromId === kenh.ma_ngoai;
  const tep: Tep[] = c.anh ? [{ loai: "anh", url: c.anh }] : [];
  const capCha = c.parentId && c.parentId !== c.postId ? c.parentId : null;
  let htId: string | null = null;
  let ma = `${c.postId}:${c.fromId}`;
  if (capCha) {
    const cha = await hoiThoaiCuaBinhLuan(capCha);
    if (cha && (laPage || cha.khachMa === c.fromId)) htId = cha.id;
    else if (laPage) return null; // page trả lời bình luận chưa có trong hệ thống
  } else if (laPage) return null;
  if (!htId) await luuBai(kenh, c.postId).catch(() => null);
  else ma = "";
  const r = await nhanTin({
    kenh, loai: "COMMENT", ma, khachMa: laPage ? null : c.fromId, ten: laPage ? null : c.fromTen, postId: c.postId,
    maTin: c.id, tuPage: laPage, nguoi: c.fromTen, noiDung: c.noiDung, tep, luc: c.luc, cha: capCha, hoiThoaiId: htId,
  });
  if (c.an) await db().from("chat_tin").update({ an: true }).eq("ma_ngoai", c.id);
  return r;
}

export async function webhookFeed(kenh: Kenh, v: FbFeed) {
  if (v.item !== "comment" || !v.comment_id) return;
  if (v.verb === "remove") return void (await db().from("chat_tin").update({ da_xoa: true }).eq("ma_ngoai", v.comment_id));
  if (v.verb === "hide" || v.verb === "unhide") return void (await db().from("chat_tin").update({ an: v.verb === "hide" }).eq("ma_ngoai", v.comment_id));
  if (v.verb === "edited") return void (await db().from("chat_tin").update({ noi_dung: v.message ?? "" }).eq("ma_ngoai", v.comment_id));
  if (v.verb !== "add" || !v.from || !v.post_id) return;
  await ghiBinhLuan(kenh, {
    id: v.comment_id, postId: v.post_id, parentId: v.parent_id ?? null, fromId: v.from.id, fromTen: v.from.name,
    noiDung: v.message ?? "", luc: v.created_time ? new Date(v.created_time * 1000) : new Date(), anh: v.photo ?? null,
  });
}

// ---------------------------------------------------------------- Facebook: đồng bộ (lần đầu + định kỳ)

/** id tin đã lưu (để khỏi gọi DB từng tin khi đồng bộ lại) */
async function daCo(ids: string[]) {
  if (!ids.length) return new Set<string>();
  const { data } = await db().from("chat_tin").select("ma_ngoai").in("ma_ngoai", ids);
  return new Set((data ?? []).map((r) => r.ma_ngoai as string));
}

export async function dongBoFacebook(kenh: Kenh, opts: { inbox?: boolean; soBai?: number; hetGio?: number } = {}) {
  if (!kenh.token) throw new Error("Kênh chưa có token");
  const ketQua = { binhLuan: 0, inbox: 0, loi: [] as string[], conDo: false };
  const lanDau = !kenh.dong_bo_luc;
  const het = () => {
    if (opts.hetGio && Date.now() > opts.hetGio) return (ketQua.conDo = true);
    return false;
  };

  try {
    for (const post of await fb.recentPostsWithComments(kenh.ma_ngoai, kenh.token, opts.soBai ?? 10)) {
      if (het()) break;
      const ds = [...(post.comments?.data ?? [])].reverse(); // cũ -> mới
      const co = await daCo(ds.flatMap((c) => [c.id, ...(c.comments?.data ?? []).map((x) => x.id)]));
      for (const c of ds) {
        const items = [c, ...[...(c.comments?.data ?? [])]];
        for (const x of items) {
          if (!x.from || co.has(x.id) || het()) continue;
          const r = await ghiBinhLuan(kenh, {
            id: x.id, postId: post.id, parentId: x.parent?.id ?? (x === c ? null : c.id), fromId: x.from.id, fromTen: x.from.name,
            noiDung: x.message ?? "", luc: new Date(x.created_time), anh: x.attachment?.media?.image?.src ?? null, an: x.is_hidden,
          });
          if (r?.moi) ketQua.binhLuan++;
        }
      }
    }
  } catch (e) {
    ketQua.loi.push(`Bình luận: ${(e as Error).message}`);
  }

  if (opts.inbox !== false) {
    try {
      for (const cv of await fb.recentConversations(kenh.ma_ngoai, kenh.token)) {
        if (het()) break;
        const khach = cv.participants.data.find((p) => p.id !== kenh.ma_ngoai);
        if (!khach) continue;
        const msgs = [...(cv.messages?.data ?? [])].reverse();
        const co = await daCo(msgs.map((m) => m.id));
        for (const m of msgs) {
          if (co.has(m.id) || het()) continue;
          const tuPage = m.from?.id === kenh.ma_ngoai;
          const tep: Tep[] = (m.attachments?.data ?? []).map((a) =>
            a.image_data?.url ? { loai: "anh" as const, url: a.image_data.url } : { loai: "tep" as const, ten: a.name ?? "tệp", url: a.file_url ?? null },
          );
          const r = await nhanTin({
            kenh, loai: "INBOX", ma: khach.id, khachMa: khach.id, ten: khach.name, maTin: m.id, tuPage,
            nguoi: tuPage ? kenh.ten : khach.name, noiDung: m.message ?? "", tep, luc: new Date(m.created_time),
          });
          if (r?.moi) ketQua.inbox++;
        }
      }
    } catch (e) {
      ketQua.loi.push(`Inbox: ${(e as Error).message}`);
    }
  }

  // Lần đầu nạp lịch sử: không tính là "chưa đọc"
  if (lanDau && !ketQua.conDo) await db().from("chat_hoi_thoai").update({ chua_doc: 0 }).eq("kenh_id", kenh.id);
  if (!ketQua.conDo) await db().from("chat_kenh").update({ dong_bo_luc: new Date().toISOString() }).eq("id", kenh.id);
  return ketQua;
}

/** Cron 5 phút: bình luận mọi page; inbox chỉ khi webhook chưa chạy (webhook chạy rồi thì tin đã về tức thì) */
export async function dongBoTatCa(giay = 18) {
  const hetGio = Date.now() + giay * 1000;
  const out: Record<string, unknown> = {};
  for (const k of await dsKenh(true)) {
    if (k.nen_tang !== "facebook" || !k.token || Date.now() > hetGio) continue;
    out[k.ten ?? k.ma_ngoai] = await dongBoFacebook(k, { inbox: !k.webhook_ok, soBai: 8, hetGio }).catch((e) => ({ loi: (e as Error).message }));
  }
  return out;
}
