-- Hộp thư riêng GĐ2 — Zalo cá nhân (cầu zca-js chạy trên máy anh) + hàng đợi gửi. Chạy lại nhiều lần không sao.
create table if not exists public.chat_gui (
  id uuid primary key default gen_random_uuid(),
  kenh_id uuid not null references public.chat_kenh (id) on delete cascade,
  hoi_thoai_id uuid not null references public.chat_hoi_thoai (id) on delete cascade,
  noi_dung text not null,
  nguoi text,
  trang_thai text not null default 'cho' check (trang_thai in ('cho', 'dang_gui', 'da_gui', 'loi')),
  loi text,
  ma_tin text,
  tao_luc timestamptz not null default now(),
  gui_luc timestamptz
);
create index if not exists chat_gui_cho on public.chat_gui (kenh_id, trang_thai, tao_luc);
alter table public.chat_gui enable row level security;
revoke all on public.chat_gui from anon, authenticated;

-- Cầu Zalo báo "còn sống" (để hộp thư biết Zalo đang trực hay mất kết nối)
alter table public.chat_kenh add column if not exists song_luc timestamptz;

select 'xong' as ket_qua;
