// Dữ liệu admin luôn đọc mới từ DB, không render tĩnh lúc build
export const dynamic = "force-dynamic";

export const metadata = { title: "LBT Platform — Quản trị", robots: { index: false } };

import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { getAdminActor } from "@/lib/admin-guard";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Nhân viên bị khóa / hết phiên -> về trang đăng nhập
  const actor = await getAdminActor();
  if (!actor) redirect("/api/logout");
  const staff = actor.role === "staff";

  return (
    // data-staff: ẩn nút xóa + khóa ô giá với nhân viên (máy chủ vẫn chặn, đây chỉ là giao diện)
    <div className="flex min-h-dvh flex-col lg:flex-row" data-staff={staff ? "" : undefined}>
      <Sidebar isOwner={!staff} userName={staff ? actor.name : undefined} />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
