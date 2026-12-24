import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, GraduationCap, Banknote, CalendarClock, Activity } from "lucide-react";
import { Topbar, MobileHeading } from "@/components/topbar";
import { PageBody } from "@/components/ui/page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, Dot } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { StatCard } from "@/components/ui/stat-card";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { formatDate, formatVND, timeAgo } from "@/lib/utils";
import { APP_LABEL, APP_TONE, EVENT_LABEL, HUB_STAGES, eventDetail, stageOf, type KhachRow, type SuKienRow } from "@/lib/hub";

export const dynamic = "force-dynamic";

const dt = (iso: string) =>
  new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso));

export default async function KhachDetailPage({ params }: PageProps<"/admin/khach/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = createAdminSupabase();

  const { data: k } = await db
    .from("khach_hang")
    .select("id, sdt, email, ho_ten, user_id, psid_fb, giai_doan, nhan, nguon_dau, tong_chi_tieu, nguoi_phu_trach, ngay_tao, lan_cuoi, gop_vao")
    .eq("id", id)
    .maybeSingle();
  if (!k) notFound();
  const khach = k as KhachRow & { gop_vao: string | null };

  const { data: ev } = await db
    .from("su_kien")
    .select("id, loai, app, thoi_gian, du_lieu, utm_campaign, utm_content, nguon_bang")
    .eq("khach_id", id)
    .order("thoi_gian", { ascending: false })
    .order("id", { ascending: false })
    .limit(300);
  const events = (ev ?? []) as SuKienRow[];
  const st = stageOf(khach.giai_doan);
  const stageIdx = HUB_STAGES.findIndex((s) => s.id === khach.giai_doan);
  const nguon = khach.nguon_dau ?? {};
  const soDon = events.filter((e) => e.loai === "da_thanh_toan").length;
  const name = khach.ho_ten || "(chưa có tên)";

  return (
    <>
      <Topbar title={name} subtitle="Hồ sơ khách — dòng thời gian mọi kênh" />
      <PageBody>
        <MobileHeading title={name} subtitle="Hồ sơ khách" />
        <Link href="/admin/khach" className="text-muted-foreground hover:text-foreground mb-4 inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="size-4" /> Danh sách khách
        </Link>

        {khach.gop_vao && (
          <Card className="border-warning/40 bg-warning-soft mb-4 p-4 text-sm">
            Hồ sơ này đã được gộp vào <Link href={`/admin/khach/${khach.gop_vao}`} className="text-primary font-medium hover:underline">hồ sơ khác</Link>.
          </Card>
        )}

        <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="p-5 lg:col-span-1">
            <div className="flex items-center gap-3">
              <Avatar name={name} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{name}</p>
                <Badge tone={st.tone} className="mt-1"><Dot /> {st.label}</Badge>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              {khach.sdt && (
                <a href={`tel:${khach.sdt}`} className="hover:text-primary flex items-center gap-2"><Phone className="text-muted-foreground size-4" /> {khach.sdt}</a>
              )}
              {khach.email && (
                <a href={`mailto:${khach.email}`} className="hover:text-primary flex items-center gap-2 break-all"><Mail className="text-muted-foreground size-4" /> {khach.email}</a>
              )}
              {khach.user_id && (
                <Link href={`/admin/students/${khach.user_id}`} className="text-primary flex items-center gap-2 hover:underline">
                  <GraduationCap className="size-4" /> Xem trang học viên
                </Link>
              )}
              {khach.psid_fb.length > 0 && (
                <p className="text-muted-foreground text-xs">Id chat: {khach.psid_fb.join(", ")}</p>
              )}
              <p className="text-muted-foreground text-xs">
                Nguồn đầu tiên: {[nguon.kenh, nguon.utm_source, nguon.utm_campaign, nguon.utm_content].filter(Boolean).join(" · ") || "—"}
              </p>
              {khach.nguoi_phu_trach && <p className="text-muted-foreground text-xs">Sale phụ trách: {khach.nguoi_phu_trach}</p>}
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-4 lg:col-span-2">
            <StatCard label="Đã chi" value={khach.tong_chi_tieu > 0 ? formatVND(khach.tong_chi_tieu) : "—"} icon={Banknote} hint={`${soDon} lần thanh toán`} />
            <StatCard label="Số sự kiện" value={String(events.length)} icon={Activity} />
            <StatCard label="Biết đến từ" value={formatDate(khach.ngay_tao)} icon={CalendarClock} />
            <StatCard label="Tương tác cuối" value={timeAgo(khach.lan_cuoi)} icon={CalendarClock} />
          </div>
        </div>

        {/* Thanh tiến trình phễu */}
        <Card className="mb-6 p-4">
          <div className="flex flex-wrap gap-1">
            {HUB_STAGES.map((s, i) => (
              <div key={s.id} className={`flex-1 rounded-md px-2 py-1.5 text-center text-[11px] font-medium ${i <= stageIdx ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                {s.label}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader><CardTitle>Dòng thời gian</CardTitle></CardHeader>
          <CardContent>
            {events.length === 0 ? (
              <p className="text-muted-foreground text-sm">Chưa có sự kiện.</p>
            ) : (
              <ol className="relative space-y-4 border-l pl-5">
                {events.map((e) => (
                  <li key={e.id} className="relative">
                    <span className="bg-primary absolute top-1.5 -left-[25px] size-2.5 rounded-full" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium">{EVENT_LABEL[e.loai] ?? e.loai}</span>
                      <Badge tone={APP_TONE[e.app] ?? "neutral"} className="h-5 px-1.5 text-[11px]">{APP_LABEL[e.app] ?? e.app}</Badge>
                      <span className="text-muted-foreground text-xs">{dt(e.thoi_gian)}</span>
                    </div>
                    {eventDetail(e) && <p className="text-muted-foreground mt-1 text-xs leading-relaxed">{eventDetail(e)}</p>}
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </PageBody>
    </>
  );
}
