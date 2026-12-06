-- Hộp thư đa kênh RIÊNG (thay Pancake) — 06/12/2026
-- GĐ1: Fanpage (inbox Messenger + bình luận). GĐ2: Zalo cá nhân. Chạy lại nhiều lần không sao.
-- Chỉ máy chủ (service role) đọc/ghi: bật RLS, không mở policy cho anon/authenticated.

create table if not exists public.chat_kenh (
  id uuid primary key default gen_random_uuid(),
  nen_tang text not null check (nen_tang in ('facebook', 'instagram', 'zalo', 'tiktok')),
  ma_ngoai text not null,                 -- page id / uid Zalo
  ten text,
  anh text,
  token text,                             -- page access token (bí mật, không bao giờ trả về trình duyệt)
  bat boolean not null default true,
  webhook_ok boolean not null default false,
  dong_bo_luc timestamptz,
  ngay_tao timestamptz not null default now(),
  unique (nen_tang, ma_ngoai)
);

create table if not exists public.chat_hoi_thoai (
  id uuid primary key default gen_random_uuid(),
  kenh_id uuid not null references public.chat_kenh (id) on delete cascade,
  loai text not null check (loai in ('INBOX', 'COMMENT')),
  ma_ngoai text not null,                 -- INBOX: psid khách · COMMENT: <post_id>:<id người bình luận>
  khach_ma text,                          -- psid / id người bình luận
  ten text,
  anh text,
  post_id text,
  snippet text,
  cap_nhat timestamptz not null default now(),
  khach_nhan_cuoi timestamptz,            -- tin khách cuối (tính cửa sổ 24h Messenger)
  chua_doc int not null default 0,
  page_tra_loi_cuoi boolean not null default false,
  nguoi_tra_loi text,
  sdt text[] not null default '{}',
  nhan text[] not null default '{}',
  phu_trach uuid,
  trang_thai text not null default 'mo' check (trang_thai in ('mo', 'xong')),
  khach_id uuid,                          -- khach_hang (LBT Hub)
  ngay_tao timestamptz not null default now(),
  unique (kenh_id, loai, ma_ngoai)
);
create index if not exists chat_hoi_thoai_cap_nhat on public.chat_hoi_thoai (cap_nhat desc);

create table if not exists public.chat_tin (
  id uuid primary key default gen_random_uuid(),
  hoi_thoai_id uuid not null references public.chat_hoi_thoai (id) on delete cascade,
  ma_ngoai text not null unique,          -- mid Messenger / comment id
  tu_page boolean not null default false,
  nguoi text,
  noi_dung text,
  tep jsonb not null default '[]',
  luc timestamptz not null default now(),
  binh_luan_cha text,
  an boolean not null default false,
  da_xoa boolean not null default false,
  da_thich boolean not null default false,
  du_lieu jsonb not null default '{}'
);
create index if not exists chat_tin_hoi_thoai on public.chat_tin (hoi_thoai_id, luc);

create table if not exists public.chat_bai (
  id text primary key,                    -- post id
  kenh_id uuid references public.chat_kenh (id) on delete cascade,
  noi_dung text,
  anh text,
  link text,
  luc timestamptz
);

alter table public.chat_kenh enable row level security;
alter table public.chat_hoi_thoai enable row level security;
alter table public.chat_tin enable row level security;
alter table public.chat_bai enable row level security;
revoke all on public.chat_kenh, public.chat_hoi_thoai, public.chat_tin, public.chat_bai from anon, authenticated;

-- Ghi 1 tin (idempotent theo ma_ngoai của tin). Tạo hội thoại nếu chưa có, cập nhật snippet/chưa đọc.
create or replace function public.chat_nhan_tin(
  p_kenh uuid, p_loai text, p_ma text, p_khach_ma text, p_ten text, p_anh text, p_post text,
  p_ma_tin text, p_tu_page boolean, p_nguoi text, p_noi_dung text, p_tep jsonb, p_luc timestamptz,
  p_cha text default null, p_du_lieu jsonb default '{}', p_hoi_thoai uuid default null
) returns table (hoi_thoai_id uuid, moi boolean)
language plpgsql security definer set search_path = public as $$
declare
  v_ht uuid := p_hoi_thoai;
  v_moi boolean := false;
begin
  if v_ht is null then
    insert into chat_hoi_thoai (kenh_id, loai, ma_ngoai, khach_ma, ten, anh, post_id, cap_nhat)
    values (p_kenh, p_loai, p_ma, p_khach_ma, p_ten, p_anh, p_post, coalesce(p_luc, now()))
    on conflict (kenh_id, loai, ma_ngoai) do update
      set ten = coalesce(excluded.ten, chat_hoi_thoai.ten),
          anh = coalesce(excluded.anh, chat_hoi_thoai.anh)
    returning id into v_ht;
  end if;

  insert into chat_tin (hoi_thoai_id, ma_ngoai, tu_page, nguoi, noi_dung, tep, luc, binh_luan_cha, du_lieu)
  values (v_ht, p_ma_tin, p_tu_page, p_nguoi, p_noi_dung, coalesce(p_tep, '[]'), coalesce(p_luc, now()), p_cha, coalesce(p_du_lieu, '{}'))
  on conflict (ma_ngoai) do nothing;
  v_moi := found;

  if v_moi then
    update chat_hoi_thoai h set
      snippet = case when coalesce(p_luc, now()) >= h.cap_nhat or h.snippet is null
                     then left(coalesce(nullif(p_noi_dung, ''), case when jsonb_array_length(coalesce(p_tep, '[]')) > 0 then '[Tệp đính kèm]' else '' end), 200)
                     else h.snippet end,
      page_tra_loi_cuoi = case when coalesce(p_luc, now()) >= h.cap_nhat then p_tu_page else h.page_tra_loi_cuoi end,
      nguoi_tra_loi = case when p_tu_page and coalesce(p_luc, now()) >= h.cap_nhat then p_nguoi else h.nguoi_tra_loi end,
      cap_nhat = greatest(h.cap_nhat, coalesce(p_luc, now())),
      khach_nhan_cuoi = case when p_tu_page then h.khach_nhan_cuoi else greatest(coalesce(h.khach_nhan_cuoi, 'epoch'), coalesce(p_luc, now())) end,
      chua_doc = case when p_tu_page then 0 else h.chua_doc + 1 end,
      trang_thai = case when p_tu_page then h.trang_thai else 'mo' end
    where h.id = v_ht;
  end if;

  return query select v_ht, v_moi;
end $$;

revoke execute on function public.chat_nhan_tin(uuid, text, text, text, text, text, text, text, boolean, text, text, jsonb, timestamptz, text, jsonb, uuid) from public, anon, authenticated;
