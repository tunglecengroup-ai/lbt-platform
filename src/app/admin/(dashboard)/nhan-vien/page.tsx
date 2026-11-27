import Link from "next/link";
import { redirect } from "next/navigation";
import { Topbar, MobileHeading } from "@/components/topbar";
import { PageBody } from "@/components/ui/page";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { getAdminActor } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { updateStaff } from "./actions";
import { CreateStaffForm, ResetPasswordForm } from "./staff-forms";

export const dynamic = "force-dynamic";

const fmt = (s?: string | null) =>
  s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" }) : "Chưa đăng nhập";

export default async function StaffPage() {
  if ((await getAdminActor())?.role !== "owner") redirect("/admin");
  const { data: staff, error } = await createAdminSupabase()
    .from("admin_staff")
    .select("id, username, full_name, is_active, last_login_at, created_at")
    .order("created_at");

  const title = "Nhân viên";
  const subtitle = "Tài khoản đăng nhập khu quản trị. Nhân viên làm được mọi việc trừ sửa giá, xóa dữ liệu, API kết nối.";
  return (
    <>
      <Topbar title={title} subtitle={subtitle} />
      <PageBody className="space-y-6">
        <MobileHeading title={title} subtitle={subtitle} />
        {error && (
          <p className="text-danger bg-danger-soft rounded-md px-3 py-2 text-sm">
            Chưa có bảng nhân viên — chạy file supabase/migrations/20261127_admin_staff.sql trên Supabase. ({error.message})
          </p>
        )}

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Thêm nhân viên</CardTitle>
              <CardDescription>Nhân viên đăng nhập ở /admin/login bằng tên đăng nhập + mật khẩu.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <CreateStaffForm />
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Danh sách ({staff?.length ?? 0})</CardTitle>
              <CardDescription>
                Bỏ tích &quot;Hoạt động&quot; để khóa tài khoản ngay. <Link href="/admin/nhat-ky" className="text-primary underline">Xem nhật ký</Link>
              </CardDescription>
            </div>
          </CardHeader>
          <div className="divide-y">
            {(staff ?? []).map((s) => (
              <div key={s.id} className="flex flex-wrap items-start gap-4 px-5 py-4">
                <form action={updateStaff} className="flex flex-1 flex-wrap items-center gap-3">
                  <input type="hidden" name="id" value={s.id} />
                  <input name="full_name" defaultValue={s.full_name} className={`${inputClass} max-w-56`} aria-label="Họ tên" />
                  <span className="font-mono text-sm">{s.username}</span>
                  <label className="flex items-center gap-1.5 text-sm">
                    <input type="checkbox" name="is_active" defaultChecked={s.is_active} /> Hoạt động
                  </label>
                  <Button type="submit" size="sm" variant="outline">Lưu</Button>
                  {!s.is_active && <Badge tone="danger">Đã khóa</Badge>}
                </form>
                <div className="text-muted-foreground text-xs leading-6">Lần đăng nhập cuối: {fmt(s.last_login_at)}</div>
                <div className="flex items-start gap-2">
                  <Link href={`/admin/nhat-ky?nv=${s.id}`} className="text-primary text-sm leading-8 underline">Nhật ký</Link>
                  <ResetPasswordForm id={s.id} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </PageBody>
    </>
  );
}
