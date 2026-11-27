import Link from "next/link";
import { redirect } from "next/navigation";
import { Topbar, MobileHeading } from "@/components/topbar";
import { PageBody } from "@/components/ui/page";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getAdminActor } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { Tone } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE = 100;

const KIND: Record<string, { label: string; tone: Tone }> = {
  login: { label: "Đăng nhập", tone: "info" },
  login_failed: { label: "Sai mật khẩu", tone: "warning" },
  logout: { label: "Đăng xuất", tone: "neutral" },
  view: { label: "Xem trang", tone: "neutral" },
  action: { label: "Thao tác", tone: "success" },
  blocked: { label: "Bị chặn", tone: "danger" },
};

/** Tên thao tác dễ đọc */
const ACTION_VI: Record<string, string> = {
  createCourse: "Tạo khóa học", updateCourse: "Sửa khóa học", addChapter: "Thêm chương", updateChapter: "Sửa chương",
  addLesson: "Thêm bài", updateLesson: "Sửa bài học", uploadCourseCover: "Tải ảnh bìa khóa",
  markOrderPaid: "Xác nhận đơn đã thanh toán", cancelOrder: "Hủy đơn", updateOrder: "Sửa đơn", adminCreateOrder: "Tạo đơn tay",
  importStudents: "Nhập học viên", revokeEnrollment: "Khóa quyền học", restoreEnrollment: "Mở lại quyền học",
  addCoursesToStudent: "Thêm khóa cho học viên", updateEnrollmentExpiry: "Đổi hạn học",
  grantPlanToStudent: "Kích hoạt gói Member", cancelMembership: "Hủy Member", savePlan: "Sửa gói Member",
  generateCodes: "Tạo mã kích hoạt", importCodes: "Nhập mã kích hoạt",
  createPost: "Tạo bài blog", updatePost: "Sửa bài blog", approveFromList: "Duyệt bài blog", reschedulePost: "Đổi giờ bài blog",
  createReview: "Thêm cảm nhận", toggleFeatured: "Ghim cảm nhận", toggleHidden: "Ẩn/hiện cảm nhận",
  createLanding: "Tạo trang bán", saveLandingSettings: "Sửa cài đặt trang bán", togglePublish: "Bật/tắt trang bán",
  saveBlock: "Sửa khối trang bán", addBlock: "Thêm khối", moveBlock: "Đổi thứ tự khối", duplicateBlock: "Nhân bản khối",
  duplicateLanding: "Nhân bản trang bán", aiWriteLanding: "AI viết trang bán",
  toggleFlow: "Bật/tắt automation", saveFlow: "Sửa automation", saveStep: "Sửa bước email", sendTestStep: "Gửi email thử",
  createFlow: "Tạo chiến dịch", saveFlowSettings: "Sửa chiến dịch", duplicateFlow: "Nhân bản chiến dịch", moveStep: "Đổi thứ tự bước",
  startBroadcast: "Gửi email hàng loạt", createTrackingLink: "Tạo link theo dõi",
  createSocialPost: "Tạo bài đa kênh", saveSocialPost: "Sửa bài đa kênh", uploadSocialMedia: "Tải ảnh/video bài",
  approveSocialPost: "Duyệt đăng bài đa kênh", cancelSocialPost: "Hủy bài đa kênh", reopenSocialPost: "Mở lại bài",
  markManualDone: "Đánh dấu đã đăng tay", retryDelivery: "Đăng lại", saveRefreshToken: "Sửa token Zalo",
  cancelOutbox: "Hủy tin Zalo", retryOutbox: "Gửi lại tin Zalo",
};

const fmt = (s: string) =>
  new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });

function Detail({ d }: { d: unknown }) {
  if (!d || typeof d !== "object" || !Object.keys(d).length) return null;
  return (
    <details className="mt-1">
      <summary className="text-muted-foreground cursor-pointer text-xs">Dữ liệu đã gửi</summary>
      <pre className="bg-muted mt-1 max-h-64 max-w-xl overflow-auto rounded p-2 text-xs whitespace-pre-wrap">{JSON.stringify(d, null, 2)}</pre>
    </details>
  );
}

export default async function AuditLogPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if ((await getAdminActor())?.role !== "owner") redirect("/admin");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.trang) || 1);
  const db = createAdminSupabase();

  let q = db
    .from("admin_audit_log")
    .select("id, created_at, staff_id, staff_name, kind, action, detail, ip, user_agent", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  if (sp.nv) q = q.eq("staff_id", sp.nv);
  if (sp.loai) q = q.eq("kind", sp.loai);
  else if (!sp.xem) q = q.neq("kind", "view"); // mặc định ẩn lượt xem trang cho gọn
  const [{ data: rows, count, error }, { data: staff }] = await Promise.all([
    q,
    db.from("admin_staff").select("id, full_name, username").order("created_at"),
  ]);
  const names = new Map((staff ?? []).map((s) => [s.id, s.full_name]));

  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { nv: sp.nv, loai: sp.loai, xem: sp.xem, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return "/admin/nhat-ky" + (s ? "?" + s : "");
  };
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs ${active ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"}`;

  const title = "Nhật ký nhân viên";
  const subtitle = "Mọi lượt đăng nhập, xem trang và thao tác của nhân viên. Chỉ tài khoản chủ thấy trang này.";
  return (
    <>
      <Topbar title={title} subtitle={subtitle} />
      <PageBody className="space-y-4">
        <MobileHeading title={title} subtitle={subtitle} />
        {error && <p className="text-danger bg-danger-soft rounded-md px-3 py-2 text-sm">Lỗi đọc nhật ký: {error.message}</p>}

        <div className="flex flex-wrap gap-2">
          <Link href={link({ nv: undefined, trang: undefined })} className={chip(!sp.nv)}>Tất cả nhân viên</Link>
          {(staff ?? []).map((s) => (
            <Link key={s.id} href={link({ nv: s.id })} className={chip(sp.nv === s.id)}>{s.full_name}</Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={link({ loai: undefined, xem: undefined })} className={chip(!sp.loai && !sp.xem)}>Thao tác + đăng nhập</Link>
          <Link href={link({ loai: undefined, xem: "1" })} className={chip(!sp.loai && !!sp.xem)}>Gồm cả xem trang</Link>
          {Object.entries(KIND).map(([k, v]) => (
            <Link key={k} href={link({ loai: k, xem: undefined })} className={chip(sp.loai === k)}>{v.label}</Link>
          ))}
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground text-xs">
                <tr>
                  <th className="px-3 py-2.5 text-left font-medium">Thời gian</th>
                  <th className="px-3 py-2.5 text-left font-medium">Nhân viên</th>
                  <th className="px-3 py-2.5 text-left font-medium">Loại</th>
                  <th className="px-3 py-2.5 text-left font-medium">Nội dung</th>
                  <th className="px-3 py-2.5 text-left font-medium">IP / thiết bị</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {(rows ?? []).map((r) => {
                  const k = KIND[r.kind] ?? { label: r.kind, tone: "neutral" as Tone };
                  const action = r.action ?? "";
                  return (
                    <tr key={r.id} className="align-top">
                      <td className="tabular px-3 py-2.5 whitespace-nowrap">{fmt(r.created_at)}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">{(r.staff_id && names.get(r.staff_id)) || r.staff_name || "—"}</td>
                      <td className="px-3 py-2.5"><Badge tone={k.tone}>{k.label}</Badge></td>
                      <td className="px-3 py-2.5">
                        <span className={r.kind === "view" ? "font-mono text-xs" : "font-medium"}>
                          {ACTION_VI[action] ? `${ACTION_VI[action]} ` : ""}
                          <span className="text-muted-foreground font-mono text-xs">{ACTION_VI[action] ? `(${action})` : action}</span>
                        </span>
                        <Detail d={r.detail} />
                      </td>
                      <td className="text-muted-foreground max-w-64 px-3 py-2.5 text-xs">
                        {r.ip}
                        <div className="truncate" title={r.user_agent ?? ""}>{r.user_agent}</div>
                      </td>
                    </tr>
                  );
                })}
                {!rows?.length && (
                  <tr><td colSpan={5} className="text-muted-foreground px-3 py-10 text-center">Chưa có hoạt động nào.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{count ?? 0} dòng · trang {page}</span>
          <div className="flex gap-3">
            {page > 1 && <Link className="text-primary underline" href={link({ trang: String(page - 1) })}>Trang trước</Link>}
            {(count ?? 0) > page * PAGE && <Link className="text-primary underline" href={link({ trang: String(page + 1) })}>Trang sau</Link>}
          </div>
        </div>
      </PageBody>
    </>
  );
}
