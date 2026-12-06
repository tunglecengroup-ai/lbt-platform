import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Receipt,
  Zap,
  Newspaper,
  MessageSquareQuote,
  KeyRound,
  Crown,
  Plug,
  LayoutTemplate,
  Radar,
  Send,
  MessageCircle,
  UserCog,
  ScrollText,
  Contact,
  Inbox,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  /** Chỉ chủ thấy (nhân viên không thấy mục này) */
  ownerOnly?: boolean;
};

export const navItems: NavItem[] = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/admin/hop-thu", label: "Hộp thư đa kênh", icon: Inbox },
  { href: "/admin/khach", label: "Hồ sơ khách (Hub)", icon: Contact },
  { href: "/admin/crm", label: "Khách hàng (CRM)", icon: Users },
  { href: "/admin/students", label: "Học viên", icon: GraduationCap },
  { href: "/admin/courses", label: "Khóa học", icon: BookOpen },
  { href: "/admin/orders", label: "Đơn hàng", icon: Receipt },
  { href: "/admin/landing", label: "Trang bán (Landing)", icon: LayoutTemplate },
  { href: "/admin/nguon-khach", label: "Nguồn khách", icon: Radar },
  { href: "/admin/dang-bai", label: "Đăng bài đa kênh", icon: Send },
  { href: "/admin/membership", label: "Thành viên Member", icon: Crown },
  { href: "/admin/codes", label: "Mã kích hoạt", icon: KeyRound },
  { href: "/admin/blog", label: "Blog & trang", icon: Newspaper },
  { href: "/admin/reviews", label: "Cảm nhận học viên", icon: MessageSquareQuote },
  { href: "/admin/automation", label: "Automation", icon: Zap },
  { href: "/admin/zalo", label: "Kênh Zalo", icon: MessageCircle },
  { href: "/admin/api", label: "API kết nối", icon: Plug, ownerOnly: true },
  { href: "/admin/nhan-vien", label: "Nhân viên", icon: UserCog, ownerOnly: true },
  { href: "/admin/nhat-ky", label: "Nhật ký nhân viên", icon: ScrollText, ownerOnly: true },
];
