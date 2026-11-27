-- Tài khoản nhân viên khu admin + nhật ký hoạt động (chỉ chủ xem)
-- Cả 2 bảng CHỈ truy cập bằng service role (khu admin phía server). Không cấp quyền cho anon/authenticated.

create table if not exists public.admin_staff (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  full_name text not null,
  password_hash text not null,
  is_active boolean not null default true,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  staff_id uuid references public.admin_staff(id) on delete set null,
  staff_name text,          -- lưu tên tại thời điểm ghi (đổi tên sau vẫn giữ)
  kind text not null,       -- 'login' | 'login_failed' | 'logout' | 'view' | 'action' | 'blocked'
  action text,              -- tên thao tác (vd updateCourse) hoặc đường dẫn trang
  detail jsonb,             -- dữ liệu form đã gửi (rút gọn)
  ip text,
  user_agent text
);

create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
create index if not exists admin_audit_log_staff_idx on public.admin_audit_log (staff_id, created_at desc);

alter table public.admin_staff enable row level security;
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_staff from anon, authenticated;
revoke all on public.admin_audit_log from anon, authenticated;
