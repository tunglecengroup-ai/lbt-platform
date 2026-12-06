import Link from "next/link";
import { Users, Banknote, Snowflake, GitMerge } from "lucide-react";
import { Topbar, MobileHeading } from "@/components/topbar";
import { PageBody } from "@/components/ui/page";
import { Card } from "@/components/ui/card";
import { Badge, Dot } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { formatShortVND, formatVND, timeAgo } from "@/lib/utils";
import { HUB_STAGES, HUB_TEP, hubSearchFilter, nguoiMoc, stageOf, type KhachRow } from "@/lib/hub";
import { getAdminActor } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

const PER_PAGE = 50;
const selectClass = "bg-background focus:border-primary h-10 rounded-md border px-2 text-sm outline-none";
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

type Tong = { giai_doan: string; so_khach: number; doanh_thu: number | null; nguoi_tren_7_ngay: number };

export default async function KhachPage({ searchParams }: PageProps<"/admin/khach">) {
  const sp = await searchParams;
  const f = { q: one(sp.q).trim(), gd: one(sp.gd), nguoi: one(sp.nguoi) === "1" };
  const page = Math.max(1, Number(one(sp.page)) || 1);
  const db = createAdminSupabase();

  let query = db
    .from("khach_hang")
    .select("id, sdt, email, ho_ten, user_id, psid_fb, giai_doan, nhan, nguon_dau, tong_chi_tieu, nguoi_phu_trach, ngay_tao, lan_cuoi", { count: "exact" })
    .is("gop_vao", null);
  if (f.gd && HUB_STAGES.some((s) => s.id === f.gd)) query = query.eq("giai_doan", f.gd);
  if (f.nguoi) query = query.lt("lan_cuoi", nguoiMoc());
  const filter = f.q ? hubSearchFilter(f.q) : null;
  if (filter) query = query.or(filter);

  const [{ data: rows, count }, { data: tong }, { count: trung }] = await Promise.all([
    query.order("lan_cuoi", { ascending: false }).range((page - 1) * PER_PAGE, page * PER_PAGE - 1),
    db.from("hub_tong_quan").select("giai_doan, so_khach, doanh_thu, nguoi_tren_7_ngay"),
    db.from("ghep_trung").select("id", { count: "exact", head: true }).eq("trang_thai", "cho_xem"),
  ]);
  const list = (rows ?? []) as KhachRow[];
  const byStage = new Map(((tong ?? []) as Tong[]).map((t) => [t.giai_doan, t]));
  const totalKhach = [...byStage.values()].reduce((s, t) => s + Number(t.so_khach), 0);
  const totalDT = [...byStage.values()].reduce((s, t) => s + Number(t.doanh_thu ?? 0), 0);
  const totalNguoi = [...byStage.values()].reduce((s, t) => s + Number(t.nguoi_tren_7_ngay), 0);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PER_PAGE));

  const qs = (over: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string | number | undefined> = { q: f.q, gd: f.gd, nguoi: f.nguoi ? "1" : undefined, page, ...over };
    for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== "" && !(k === "page" && v === 1)) p.set(k, String(v));
    const s = p.toString();
    return "/admin/khach" + (s ? "?" + s : "");
  };

  return (
    <>
      <Topbar title="Hồ sơ khách (Hub)" subtitle="1 khách = 1 hồ sơ: form, inbox, đơn, thanh toán, học — gom từ mọi kênh" />
      <PageBody>
        <MobileHeading title="Hồ sơ khách (Hub)" subtitle="1 khách = 1 hồ sơ" />

        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Tổng khách" value={String(totalKhach)} icon={Users} href="/admin/khach" active={!f.gd && !f.nguoi && !f.q} />
          <StatCard label="Doanh thu ghi nhận" value={formatShortVND(totalDT)} icon={Banknote} hint="đơn đã thanh toán trên web" />
          <StatCard label="Nguội > 7 ngày" value={String(totalNguoi)} icon={Snowflake} href={qs({ nguoi: "1", gd: undefined, page: 1 })} active={f.nguoi} />
          <StatCard label="Nghi trùng chờ xem" value={String(trung ?? 0)} icon={GitMerge} href="#trung" />
        </div>

        {/* Phễu theo giai đoạn */}
        <Card className="mb-6 p-4">
          <p className="mb-3 text-sm font-semibold">Phễu theo giai đoạn</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {HUB_STAGES.map((s) => {
              const t = byStage.get(s.id);
              const active = f.gd === s.id;
              return (
                <Link key={s.id} href={qs({ gd: active ? undefined : s.id, page: 1 })}
                  className={`rounded-lg border p-3 transition-colors ${active ? "border-primary bg-primary/5" : "hover:bg-muted"}`}>
                  <Badge tone={s.tone}><Dot /> {s.label}</Badge>
                  <p className="tabular mt-2 text-xl font-semibold">{t ? Number(t.so_khach) : 0}</p>
                  <p className="text-muted-foreground text-[11px]">
                    {t && Number(t.nguoi_tren_7_ngay) ? `${Number(t.nguoi_tren_7_ngay)} nguội` : "—"}
                  </p>
                </Link>
              );
            })}
          </div>
        </Card>

        <Card className="overflow-hidden" id="danh-sach">
          <form className="flex flex-wrap items-center gap-2 border-b p-4">
            <input name="q" defaultValue={f.q} placeholder="Tìm theo SĐT, email, tên…" className={`${selectClass} min-w-[220px] flex-1 px-3`} />
            {f.gd && <input type="hidden" name="gd" value={f.gd} />}
            {f.nguoi && <input type="hidden" name="nguoi" value="1" />}
            <Button type="submit" size="sm">Tìm</Button>
            {(f.q || f.gd || f.nguoi) && (
              <Link href="/admin/khach" className="text-primary text-sm font-medium hover:underline">Bỏ lọc</Link>
            )}
            <span className="text-muted-foreground ml-auto text-xs">{count ?? 0} khách</span>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="bg-muted text-muted-foreground text-left">
                  <th className="px-4 py-3 font-medium">Khách</th>
                  <th className="px-4 py-3 font-medium">Giai đoạn</th>
                  <th className="px-4 py-3 font-medium">Nguồn đầu tiên</th>
                  <th className="px-4 py-3 text-right font-medium">Đã chi</th>
                  <th className="px-4 py-3 font-medium">Tương tác cuối</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {list.length === 0 && (
                  <tr><td colSpan={5} className="text-muted-foreground px-4 py-8 text-center">Không có khách nào khớp</td></tr>
                )}
                {list.map((k) => {
                  const st = stageOf(k.giai_doan);
                  const nguon = k.nguon_dau ?? {};
                  return (
                    <tr key={k.id} className="hover:bg-muted/50">
                      <td className="px-4 py-3">
                        <Link href={`/admin/khach/${k.id}`} className="group flex items-center gap-3">
                          <Avatar name={k.ho_ten || k.email || k.sdt || "?"} />
                          <div className="min-w-0">
                            <p className="group-hover:text-primary truncate font-medium">{k.ho_ten || "(chưa có tên)"}</p>
                            <p className="text-muted-foreground truncate text-xs">{[k.sdt, k.email].filter(Boolean).join(" · ") || (k.psid_fb.length ? "Chỉ có id chat" : "—")}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3"><Badge tone={st.tone}><Dot /> {st.label}</Badge></td>
                      <td className="text-muted-foreground px-4 py-3 text-xs">
                        {[nguon.kenh, nguon.utm_source, nguon.utm_campaign].filter(Boolean).join(" · ") || "—"}
                      </td>
                      <td className="tabular px-4 py-3 text-right">{k.tong_chi_tieu > 0 ? formatVND(k.tong_chi_tieu) : "—"}</td>
                      <td className="text-muted-foreground px-4 py-3 text-xs whitespace-nowrap">{timeAgo(k.lan_cuoi)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-between border-t p-4 text-sm">
              <span className="text-muted-foreground">Trang {page}/{pages}</span>
              <div className="flex gap-2">
                {page > 1 && <Button asChild variant="outline" size="sm"><Link href={qs({ page: page - 1 })}>← Trước</Link></Button>}
                {page < pages && <Button asChild variant="outline" size="sm"><Link href={qs({ page: page + 1 })}>Sau →</Link></Button>}
              </div>
            </div>
          )}
        </Card>

        <TrungSection />
        <TepSection />
      </PageBody>
    </>
  );
}

/** Hồ sơ nghi trùng (cùng email, khác SĐT) — máy không tự gộp, người xem quyết định */
async function TrungSection() {
  const db = createAdminSupabase();
  const { data } = await db
    .from("ghep_trung")
    .select("id, ly_do, ngay, khach_id_giu, khach_id_kia")
    .eq("trang_thai", "cho_xem")
    .order("ngay", { ascending: false })
    .limit(50);
  if (!data?.length) return null;
  return (
    <Card className="mt-6 p-4" id="trung">
      <p className="mb-1 text-sm font-semibold">Nghi trùng chờ xem ({data.length})</p>
      <p className="text-muted-foreground mb-3 text-xs">Máy không tự gộp vì khác SĐT. Mở 2 hồ sơ để đối chiếu.</p>
      <ul className="space-y-2 text-sm">
        {data.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-2">
            <span>{t.ly_do}</span>
            <Link href={`/admin/khach/${t.khach_id_giu}`} className="text-primary hover:underline">Hồ sơ 1</Link>
            <Link href={`/admin/khach/${t.khach_id_kia}`} className="text-primary hover:underline">Hồ sơ 2</Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Tệp quảng cáo từ Hub — chỉ chủ thấy + tải CSV (nạp Facebook Custom Audience) */
async function TepSection() {
  const actor = await getAdminActor();
  if (actor?.role !== "owner") return null;
  const db = createAdminSupabase();
  const counts = await Promise.all(
    HUB_TEP.map((t) => db.from("hub_tep_quang_cao").select("id", { count: "exact", head: true }).eq("tep", t.id).then((r) => r.count ?? 0)),
  );
  return (
    <Card className="mt-6 p-4" id="tep">
      <p className="mb-1 text-sm font-semibold">Tệp quảng cáo từ Hub</p>
      <p className="text-muted-foreground mb-3 text-xs">
        CSV dạng phone (84…), email, fn — nạp thẳng Facebook Custom Audience. Facebook cần tối thiểu ~100 người khớp mới dùng được để nhắm.
      </p>
      <ul className="divide-y text-sm">
        {HUB_TEP.map((t, i) => (
          <li key={t.id} className="flex flex-wrap items-center gap-3 py-2">
            <span className="min-w-[200px] font-medium">{t.label}</span>
            <span className="tabular w-16">{counts[i]}</span>
            <span className="text-muted-foreground flex-1 text-xs">{t.dung}</span>
            {counts[i] > 0 && (
              <a href={`/admin/khach/tep?ten=${t.id}`} className="text-primary text-xs font-medium hover:underline">Tải CSV</a>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
