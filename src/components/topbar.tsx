import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar } from "@/components/ui/avatar";
import { getAdminActor } from "@/lib/admin-guard";

export async function Topbar({ title, subtitle }: { title: string; subtitle?: string }) {
  const actor = await getAdminActor();
  const name = actor?.role === "staff" ? actor.name : "Lê Bá Tùng";
  const role = actor?.role === "staff" ? "Nhân viên" : "Chủ học viện";
  return (
    <header className="bg-background/80 sticky top-0 z-20 hidden items-center gap-4 border-b px-8 py-4 backdrop-blur lg:flex">
      <div className="flex-1">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-muted-foreground mt-0.5 text-sm">{subtitle}</p>}
      </div>

      <ThemeToggle />

      <div className="flex items-center gap-3 border-l pl-4">
        <Avatar name={name} />
        <div className="leading-tight">
          <p className="text-sm font-medium">{name}</p>
          <p className="text-muted-foreground text-xs">{role}</p>
        </div>
      </div>
    </header>
  );
}

/** Tiêu đề trang cho mobile (topbar desktop bị ẩn) */
export function MobileHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6 lg:hidden">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {subtitle && <p className="text-muted-foreground mt-1 text-sm">{subtitle}</p>}
    </div>
  );
}
