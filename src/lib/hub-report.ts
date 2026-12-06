import { createAdminSupabase } from "@/lib/supabase/admin";
import { notifyTelegram } from "@/lib/email";

/**
 * LBT Hub GĐ5 — Báo cáo ngày gửi Telegram (8h sáng, số của NGÀY HÔM QUA giờ VN).
 * Nguồn: bảng su_kien + khach_hang + view hub_chua_chuyen_khoan.
 * Chi quảng cáo: chỉ có khi đặt META_ADS_TOKEN (quyền ads_read) + META_ADS_ACCOUNTS (vd "990292796747807,1698287171185668") trên Netlify.
 */

const VN = 7 * 3600_000;
const fmt = (n: number) => new Intl.NumberFormat("vi-VN").format(Math.round(n));

/** [bắt đầu, kết thúc) của ngày VN cách hôm nay `lui` ngày, kèm nhãn YYYY-MM-DD */
export function vnDay(lui = 1) {
  const vnNow = new Date(Date.now() + VN);
  const day = new Date(Date.UTC(vnNow.getUTCFullYear(), vnNow.getUTCMonth(), vnNow.getUTCDate() - lui));
  const start = new Date(day.getTime() - VN);
  return { label: day.toISOString().slice(0, 10), start, end: new Date(start.getTime() + 86400_000) };
}

type Ev = { loai: string; khach_id: string; utm_campaign: string | null; du_lieu: Record<string, unknown> | null };
type Camp = { lead: Set<string>; don: number; ck: number; doanhThu: number; chi: number };

async function adSpend(label: string) {
  const token = process.env.META_ADS_TOKEN;
  const accounts = (process.env.META_ADS_ACCOUNTS ?? "").split(",").map((s) => s.trim().replace(/^act_/, "")).filter(Boolean);
  if (!token || !accounts.length) return null;
  const v = process.env.META_GRAPH_VERSION || "v21.0";
  const rows: { tk: string; ten: string; chi: number }[] = [];
  const loi: string[] = [];
  for (const acc of accounts) {
    const url = new URL(`https://graph.facebook.com/${v}/act_${acc}/insights`);
    url.searchParams.set("level", "campaign");
    url.searchParams.set("fields", "campaign_name,spend");
    url.searchParams.set("time_range", JSON.stringify({ since: label, until: label }));
    url.searchParams.set("limit", "200");
    url.searchParams.set("access_token", token);
    try {
      const res = await fetch(url);
      const j = (await res.json()) as { data?: { campaign_name: string; spend: string }[]; error?: { message: string } };
      if (j.error) loi.push(`TK ${acc}: ${j.error.message.slice(0, 80)}`);
      for (const r of j.data ?? []) rows.push({ tk: acc, ten: r.campaign_name, chi: Number(r.spend) || 0 });
    } catch (e) {
      loi.push(`TK ${acc}: ${(e as Error).message.slice(0, 80)}`);
    }
  }
  return { rows, loi };
}

export async function buildHubReport(lui = 1) {
  const db = createAdminSupabase();
  const { label, start, end } = vnDay(lui);
  const evs: Ev[] = [];
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await db
      .from("su_kien")
      .select("loai, khach_id, utm_campaign, du_lieu")
      .gte("thoi_gian", start.toISOString())
      .lt("thoi_gian", end.toISOString())
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    evs.push(...((data ?? []) as Ev[]));
    if (!data || data.length < 1000) break;
  }

  const dem = (loai: string[]) => evs.filter((e) => loai.includes(e.loai)).length;
  const khach = (loai: string[]) => new Set(evs.filter((e) => loai.includes(e.loai)).map((e) => e.khach_id)).size;
  const tien = (e: Ev) => Number((e.du_lieu ?? {})["so_tien"]) || 0;
  const LEAD = ["gui_form", "xin_sdt"];
  const paid = evs.filter((e) => e.loai === "da_thanh_toan");
  const doanhThu = paid.reduce((s, e) => s + tien(e), 0);

  const [{ count: khachMoi }, { data: chuaCk }] = await Promise.all([
    db.from("khach_hang").select("id", { count: "exact", head: true }).is("gop_vao", null).gte("ngay_tao", start.toISOString()).lt("ngay_tao", end.toISOString()),
    db.from("hub_chua_chuyen_khoan").select("ho_ten, sdt, lan_cuoi").limit(50),
  ]);

  // Theo chiến dịch (utm_campaign)
  const camps = new Map<string, Camp>();
  const get = (k: string) => camps.get(k) ?? (camps.set(k, { lead: new Set(), don: 0, ck: 0, doanhThu: 0, chi: 0 }), camps.get(k)!);
  for (const e of evs) {
    const k = e.utm_campaign?.trim() || "(không UTM)";
    if (LEAD.includes(e.loai)) get(k).lead.add(e.khach_id);
    if (e.loai === "tao_don") get(k).don++;
    if (e.loai === "da_thanh_toan") { get(k).ck++; get(k).doanhThu += tien(e); }
  }

  const ads = await adSpend(label);
  let tongChi = 0;
  const chiLe: { ten: string; chi: number }[] = [];
  for (const r of ads?.rows ?? []) {
    if (r.chi <= 0) continue;
    tongChi += r.chi;
    const key = [...camps.keys()].find((k) => k !== "(không UTM)" && r.ten.toLowerCase().includes(k.toLowerCase()));
    if (key) get(key).chi += r.chi;
    else chiLe.push({ ten: r.ten, chi: r.chi });
  }

  const L: string[] = [];
  L.push(`📊 LBT HUB — báo cáo ngày ${label.split("-").reverse().join("/")}`);
  L.push("");
  L.push(`👤 Khách mới vào Hub: ${khachMoi ?? 0}`);
  L.push(`💬 Inbox/bình luận: ${khach(["chat_moi", "binh_luan"])} khách · để lại SĐT: ${khach(["xin_sdt"])}`);
  L.push(`📝 Lead (form + SĐT): ${khach(LEAD)} khách`);
  L.push(`🧾 Đơn tạo: ${dem(["tao_don"])} · ✅ Đã chuyển khoản: ${paid.length}`);
  L.push(`💰 Doanh thu đã thu: ${fmt(doanhThu)} ₫`);
  L.push(`🎓 Mở khóa học: ${dem(["kich_hoat"])} · Học xong: ${dem(["hoan_thanh"])}`);
  if (ads) {
    L.push(`📣 Chi quảng cáo: ${fmt(tongChi)} ₫${tongChi > 0 && paid.length ? ` · CPA thật ${fmt(tongChi / paid.length)} ₫ · ROAS ${(doanhThu / tongChi).toFixed(2)}` : ""}`);
  } else {
    L.push("📣 Chi quảng cáo: chưa nối (thiếu META_ADS_TOKEN / META_ADS_ACCOUNTS trên Netlify)");
  }

  const rows = [...camps.entries()].filter(([, c]) => c.lead.size || c.don || c.ck || c.chi).sort((a, b) => b[1].doanhThu - a[1].doanhThu || b[1].lead.size - a[1].lead.size);
  if (rows.length) {
    L.push("");
    L.push("Theo chiến dịch (UTM):");
    for (const [k, c] of rows.slice(0, 12)) {
      const chi = c.chi ? ` · chi ${fmt(c.chi)}₫${c.lead.size ? ` · CP/lead ${fmt(c.chi / c.lead.size)}₫` : ""}` : "";
      L.push(`• ${k}: lead ${c.lead.size} · đơn ${c.don} · CK ${c.ck} · ${fmt(c.doanhThu)}₫${chi}`);
    }
  }
  if (chiLe.length) {
    L.push("");
    L.push("Camp có chi nhưng chưa khớp UTM nào:");
    for (const r of chiLe.sort((a, b) => b.chi - a.chi).slice(0, 8)) L.push(`• ${r.ten}: ${fmt(r.chi)}₫`);
  }
  if (ads?.loi.length) L.push("", `⚠️ Lỗi đọc ads: ${ads.loi.join("; ")}`);

  const ds = chuaCk ?? [];
  L.push("");
  L.push(`⏳ Đang chốt CHƯA chuyển khoản: ${ds.length} khách${ds.length ? " — sale gọi:" : ""}`);
  for (const k of ds.slice(0, 10)) {
    const ngay = Math.floor((Date.now() - new Date(k.lan_cuoi as string).getTime()) / 86400_000);
    L.push(`• ${k.ho_ten || "(không tên)"} ${k.sdt ?? ""} · ${ngay} ngày`);
  }
  L.push("");
  L.push("Chi tiết: hoc.lebatung.com/admin/khach");
  return { label, text: L.join("\n") };
}

export async function sendHubReport(lui = 1) {
  const r = await buildHubReport(lui);
  const sent = await notifyTelegram(r.text);
  return { ngay: r.label, ...sent };
}
