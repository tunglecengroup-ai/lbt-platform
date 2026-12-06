-- =============================================================
-- LBT HUB — 1 khách = 1 hồ sơ (GĐ1 hệ sinh thái kiểu Pancake, 06/12/2026)
-- Thiết kế: D:\LBT- Academy\wiki\phân tích\2026-12-06_thiet-ke-he-sinh-thai-lbt-kieu-pancake.md
-- Phạm vi: chỉ LBT Academy (khóa học). Hàng vật lý / Pancake POS KHÔNG vào Hub (anh chốt tách riêng).
--
-- Chạy trong Supabase → SQL Editor. Chạy lại nhiều lần không sao (idempotent).
-- Không sửa/xóa dữ liệu bảng cũ: chỉ THÊM bảng mới + trigger "ghi kèm".
-- Trigger bọc exception: Hub lỗi thì đơn/lead/học viên vẫn lưu bình thường.
-- SĐT lưu dạng 0xxxxxxxxx (cùng chuẩn normPhone trong src/lib/zalo.ts).
-- =============================================================

-- 1. BẢNG ------------------------------------------------------

create table if not exists public.khach_hang (
  id uuid primary key default gen_random_uuid(),
  sdt text,                                   -- 0xxxxxxxxx
  email text,                                 -- chữ thường
  ho_ten text,
  user_id uuid references auth.users(id) on delete set null,   -- tài khoản web học (nếu có)
  psid_fb text[] not null default '{}',       -- id người nhắn fanpage (khách chưa cho SĐT)
  zalo_id text,
  giai_doan text not null default 'la'
    check (giai_doan in ('la','quan_tam','lead','dang_chot','da_mua','dang_hoc','hoan_thanh')),
  nhan text[] not null default '{}',
  nguon_dau jsonb,                            -- UTM / kênh lần chạm đầu tiên
  tong_chi_tieu bigint not null default 0,
  nguoi_phu_trach text,
  gop_vao uuid references public.khach_hang(id),  -- đã gộp vào hồ sơ khác (không xóa)
  ngay_tao timestamptz not null default now(),
  lan_cuoi timestamptz not null default now()
);
create unique index if not exists khach_hang_sdt_uq on public.khach_hang(sdt) where sdt is not null and gop_vao is null;
create index if not exists khach_hang_email_idx on public.khach_hang(email);
create index if not exists khach_hang_user_idx on public.khach_hang(user_id);
create index if not exists khach_hang_psid_idx on public.khach_hang using gin(psid_fb);
create index if not exists khach_hang_giai_doan_idx on public.khach_hang(giai_doan);
alter table public.khach_hang enable row level security;   -- không policy: chỉ máy chủ (service role) đọc/ghi

create table if not exists public.su_kien (
  id bigserial primary key,
  khach_id uuid not null references public.khach_hang(id) on delete cascade,
  loai text not null,          -- gui_form | dang_ky | tao_don | da_thanh_toan | hoan_tien | kich_hoat | chat_moi | ...
  app text not null,           -- page | pay | hoc | inbox | bot | care | ads
  thoi_gian timestamptz not null default now(),
  du_lieu jsonb not null default '{}',
  utm_campaign text,
  utm_content text,
  nguon_bang text,             -- bảng gốc: leads | orders | profiles | enrollments | legacy_buyers | api
  nguon_id text                -- id dòng gốc -> chống ghi trùng
);
create unique index if not exists su_kien_nguon_uq on public.su_kien(loai, nguon_bang, nguon_id) where nguon_id is not null;
create index if not exists su_kien_khach_idx on public.su_kien(khach_id, thoi_gian desc);
create index if not exists su_kien_loai_idx on public.su_kien(loai, thoi_gian desc);
alter table public.su_kien enable row level security;

create table if not exists public.ghep_trung (
  id bigserial primary key,
  khach_id_giu uuid references public.khach_hang(id),
  khach_id_kia uuid references public.khach_hang(id),
  ly_do text not null,
  trang_thai text not null default 'cho_xem' check (trang_thai in ('cho_xem','da_gop','khong_gop')),
  ngay timestamptz not null default now()
);
alter table public.ghep_trung enable row level security;

-- 2. HÀM -------------------------------------------------------

create or replace function public.hub_sdt(p text) returns text
language sql immutable as $$
  select case
    when s ~ '^0\d{9}$' then s
    when s ~ '^84\d{9}$' then '0' || substr(s, 3)
    when s ~ '^[1-9]\d{8}$' then '0' || s
    else null end
  from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as s) x
$$;

create or replace function public.hub_hang(p text) returns int
language sql immutable as $$
  select coalesce(array_position(array['la','quan_tam','lead','dang_chot','da_mua','dang_hoc','hoan_thanh'], p), 0)
$$;

-- Tìm hồ sơ theo SĐT → email → user_id → psid; không có thì tạo. Trả về id hồ sơ.
-- Luật: SĐT là khóa chính. Hai SĐT khác nhau cùng email -> KHÔNG tự gộp, ghi ghep_trung 'cho_xem'.
create or replace function public.hub_tim_hoac_tao(
  p_sdt text, p_email text, p_ten text default null, p_user uuid default null,
  p_psid text default null, p_nguon jsonb default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_sdt text := public.hub_sdt(p_sdt);
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  v_id uuid; v_khac uuid; r public.khach_hang;
begin
  if v_email is not null and v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then v_email := null; end if;
  if v_sdt is null and v_email is null and p_user is null and p_psid is null then return null; end if;

  if v_sdt is not null then
    select id into v_id from khach_hang where sdt = v_sdt and gop_vao is null limit 1;
  end if;
  if v_id is null and v_email is not null then
    -- chỉ nhận theo email khi hồ sơ đó chưa có SĐT hoặc trùng SĐT
    select id into v_id from khach_hang
      where email = v_email and gop_vao is null and (sdt is null or v_sdt is null or sdt = v_sdt)
      order by ngay_tao limit 1;
    if v_id is null and v_sdt is not null then
      select id into v_khac from khach_hang where email = v_email and gop_vao is null order by ngay_tao limit 1;
    end if;
  end if;
  if v_id is null and p_user is not null then
    select id into v_id from khach_hang where user_id = p_user and gop_vao is null
      and (sdt is null or v_sdt is null or sdt = v_sdt) limit 1;
  end if;
  if v_id is null and p_psid is not null then
    select id into v_id from khach_hang where p_psid = any(psid_fb) and gop_vao is null
      and (sdt is null or v_sdt is null or sdt = v_sdt) limit 1;
  end if;

  if v_id is null then
    insert into khach_hang (sdt, email, ho_ten, user_id, psid_fb, nguon_dau)
    values (v_sdt, v_email, nullif(trim(coalesce(p_ten, '')), ''), p_user,
            case when p_psid is null then '{}' else array[p_psid] end, p_nguon)
    returning id into v_id;
    if v_khac is not null then
      insert into ghep_trung (khach_id_giu, khach_id_kia, ly_do)
      values (v_khac, v_id, 'Cùng email ' || v_email || ' nhưng khác SĐT');
    end if;
    return v_id;
  end if;

  -- bổ sung thông tin còn trống, không ghi đè cái đã có
  select * into r from khach_hang where id = v_id;
  update khach_hang set
    sdt = coalesce(r.sdt, v_sdt),
    email = coalesce(r.email, v_email),
    ho_ten = coalesce(r.ho_ten, nullif(trim(coalesce(p_ten, '')), '')),
    user_id = coalesce(r.user_id, p_user),
    psid_fb = case when p_psid is null or p_psid = any(r.psid_fb) then r.psid_fb else r.psid_fb || p_psid end,
    nguon_dau = coalesce(r.nguon_dau, p_nguon)
  where id = v_id;
  return v_id;
end $$;

-- Ghi 1 sự kiện + đẩy giai đoạn tiến lên (không bao giờ lùi). Trùng nguồn -> bỏ qua.
create or replace function public.hub_ghi(
  p_khach uuid, p_loai text, p_app text, p_thoi_gian timestamptz default now(),
  p_du_lieu jsonb default '{}', p_nguon_bang text default null, p_nguon_id text default null,
  p_utm_campaign text default null, p_utm_content text default null
) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_gd text; v_ins int;
begin
  if p_khach is null then return; end if;
  insert into su_kien (khach_id, loai, app, thoi_gian, du_lieu, nguon_bang, nguon_id, utm_campaign, utm_content)
  values (p_khach, p_loai, p_app, coalesce(p_thoi_gian, now()), coalesce(p_du_lieu, '{}'),
          p_nguon_bang, p_nguon_id, p_utm_campaign, p_utm_content)
  on conflict do nothing;
  get diagnostics v_ins = row_count;
  if v_ins = 0 then return; end if;

  v_gd := case p_loai
    when 'xem_trang' then 'la'
    when 'chat_moi' then 'quan_tam'
    when 'binh_luan' then 'quan_tam'
    when 'gui_form' then 'lead'
    when 'dang_ky' then 'lead'
    when 'xin_sdt' then 'lead'
    when 'tao_don' then 'dang_chot'
    when 'da_thanh_toan' then 'da_mua'
    when 'kich_hoat' then 'dang_hoc'
    when 'hoan_thanh' then 'hoan_thanh'
    else null end;

  update khach_hang set
    lan_cuoi = greatest(lan_cuoi, coalesce(p_thoi_gian, now())),
    ngay_tao = least(ngay_tao, coalesce(p_thoi_gian, now())),
    giai_doan = case when v_gd is not null and public.hub_hang(v_gd) > public.hub_hang(giai_doan) then v_gd else giai_doan end,
    tong_chi_tieu = tong_chi_tieu + case
      when p_loai = 'da_thanh_toan' then coalesce((p_du_lieu->>'so_tien')::bigint, 0)
      when p_loai = 'hoan_tien' then -coalesce((p_du_lieu->>'so_tien')::bigint, 0)
      else 0 end
  where id = p_khach;
end $$;

-- Hàm ghi dữ liệu khách: CHỈ máy chủ (service role) được gọi, chặn anon/authenticated gọi qua /rest/v1/rpc
revoke execute on function public.hub_tim_hoac_tao(text, text, text, uuid, text, jsonb) from public, anon, authenticated;
revoke execute on function public.hub_ghi(uuid, text, text, timestamptz, jsonb, text, text, text, text) from public, anon, authenticated;
grant execute on function public.hub_tim_hoac_tao(text, text, text, uuid, text, jsonb) to service_role;
grant execute on function public.hub_ghi(uuid, text, text, timestamptz, jsonb, text, text, text, text) to service_role;

-- 3. TRIGGER "GHI KÈM" TỪ BẢNG CŨ -------------------------------

-- leads -> gui_form (dùng to_jsonb để không phụ thuộc cột nào có/không)
create or replace function public.hub_tg_leads() returns trigger
language plpgsql security definer set search_path = public as $$
declare j jsonb := to_jsonb(new); v uuid;
begin
  begin
    v := public.hub_tim_hoac_tao(j->>'phone', j->>'email', j->>'name', null, null,
      jsonb_strip_nulls(jsonb_build_object('kenh', coalesce(j->>'channel', j->>'source'),
        'utm_source', coalesce(j->>'utm_source', j->'utm'->>'utm_source'),
        'utm_campaign', coalesce(j->>'utm_campaign', j->'utm'->>'utm_campaign'),
        'utm_content', coalesce(j->>'utm_content', j->'utm'->>'utm_content'),
        'trang', j->>'page_url')));
    perform public.hub_ghi(v, 'gui_form', 'page', coalesce((j->>'created_at')::timestamptz, now()),
      jsonb_strip_nulls(jsonb_build_object('khoa', coalesce(j->>'course_title', j->>'interest'),
        'ma_khoa', j->>'course_code', 'chien_dich', j->>'campaign', 'trang', j->>'page_url', 'nguon', j->>'source')),
      'leads', j->>'id',
      coalesce(j->>'utm_campaign', j->'utm'->>'utm_campaign'), coalesce(j->>'utm_content', j->'utm'->>'utm_content'));
  exception when others then raise warning 'hub leads: %', sqlerrm;
  end;
  return new;
end $$;
drop trigger if exists hub_leads on public.leads;
create trigger hub_leads after insert on public.leads for each row execute function public.hub_tg_leads();

-- orders -> tao_don / da_thanh_toan / hoan_tien
create or replace function public.hub_tg_orders() returns trigger
language plpgsql security definer set search_path = public as $$
declare j jsonb := to_jsonb(new); v uuid; v_khoa text; d jsonb;
begin
  begin
    select title into v_khoa from courses where id = new.course_id;
    v := public.hub_tim_hoac_tao(new.customer_phone, new.customer_email, new.customer_name, new.user_id, null,
      jsonb_strip_nulls(jsonb_build_object('kenh', j->>'first_channel', 'utm_source', j->>'utm_source',
        'utm_campaign', j->>'utm_campaign', 'utm_content', j->>'utm_content')));
    d := jsonb_strip_nulls(jsonb_build_object('so_tien', new.amount_vnd, 'khoa', v_khoa,
      'phuong_thuc', new.payment_method, 'kenh', j->>'channel'));
    if tg_op = 'INSERT' then
      perform public.hub_ghi(v, 'tao_don', 'pay', new.created_at, d, 'orders', new.id::text, j->>'utm_campaign', j->>'utm_content');
    end if;
    if new.status = 'paid' and (tg_op = 'INSERT' or old.status is distinct from 'paid') then
      perform public.hub_ghi(v, 'da_thanh_toan', 'pay', coalesce(new.paid_at, now()), d, 'orders', new.id::text, j->>'utm_campaign', j->>'utm_content');
    end if;
    if new.status = 'refunded' and tg_op = 'UPDATE' and old.status is distinct from 'refunded' then
      perform public.hub_ghi(v, 'hoan_tien', 'pay', now(), d, 'orders', new.id::text);
    end if;
  exception when others then raise warning 'hub orders: %', sqlerrm;
  end;
  return new;
end $$;
drop trigger if exists hub_orders on public.orders;
create trigger hub_orders after insert or update of status on public.orders for each row execute function public.hub_tg_orders();

-- profiles -> dang_ky (tạo tài khoản web học)
create or replace function public.hub_tg_profiles() returns trigger
language plpgsql security definer set search_path = public as $$
declare j jsonb := to_jsonb(new); v uuid;
begin
  begin
    v := public.hub_tim_hoac_tao(new.phone, new.email, new.full_name, new.id, null,
      jsonb_strip_nulls(jsonb_build_object('kenh', j->>'first_channel', 'utm_source', j->>'first_utm_source',
        'utm_campaign', j->>'first_utm_campaign', 'utm_content', j->>'first_utm_content', 'trang', j->>'first_landing')));
    perform public.hub_ghi(v, 'dang_ky', 'hoc', coalesce(new.created_at, now()),
      jsonb_strip_nulls(jsonb_build_object('kenh', j->>'signup_channel')), 'profiles', new.id::text,
      j->>'signup_utm_campaign', j->>'signup_utm_content');
  exception when others then raise warning 'hub profiles: %', sqlerrm;
  end;
  return new;
end $$;
drop trigger if exists hub_profiles on public.profiles;
create trigger hub_profiles after insert or update of phone, email on public.profiles for each row execute function public.hub_tg_profiles();

-- enrollments -> kich_hoat (mở khóa học)
create or replace function public.hub_tg_enrollments() returns trigger
language plpgsql security definer set search_path = public as $$
declare v uuid; p record; v_khoa text;
begin
  begin
    select email, phone, full_name into p from profiles where id = new.user_id;
    select title into v_khoa from courses where id = new.course_id;
    v := public.hub_tim_hoac_tao(p.phone, p.email, p.full_name, new.user_id);
    perform public.hub_ghi(v, 'kich_hoat', 'hoc', coalesce(new.enrolled_at, now()),
      jsonb_strip_nulls(jsonb_build_object('khoa', v_khoa, 'nguon', to_jsonb(new)->>'source')),
      'enrollments', new.id::text);
  exception when others then raise warning 'hub enrollments: %', sqlerrm;
  end;
  return new;
end $$;
drop trigger if exists hub_enrollments on public.enrollments;
create trigger hub_enrollments after insert on public.enrollments for each row execute function public.hub_tg_enrollments();

-- 4. NẠP DỮ LIỆU CŨ (theo thứ tự thời gian, chạy lại không ghi trùng) ------

do $$
declare r record; j jsonb; v uuid;
begin
  -- học viên cũ đã mua (danh sách chuyển từ Edubit / SP2)
  for r in select * from public.legacy_buyers order by purchased_at loop
    v := public.hub_tim_hoac_tao(r.phone, r.email, r.full_name, null, null, jsonb_build_object('kenh', r.source));
    perform public.hub_ghi(v, 'da_thanh_toan', 'pay', r.purchased_at,
      jsonb_build_object('khoa', r.course_slug, 'nguon', r.source, 'ghi_chu', 'mua trước khi có web (legacy)'),
      'legacy_buyers', r.email);
  end loop;

  for r in select * from public.profiles order by created_at loop
    j := to_jsonb(r);
    v := public.hub_tim_hoac_tao(r.phone, r.email, r.full_name, r.id, null,
      jsonb_strip_nulls(jsonb_build_object('kenh', j->>'first_channel', 'utm_source', j->>'first_utm_source',
        'utm_campaign', j->>'first_utm_campaign', 'utm_content', j->>'first_utm_content')));
    perform public.hub_ghi(v, 'dang_ky', 'hoc', r.created_at, '{}', 'profiles', r.id::text,
      j->>'signup_utm_campaign', j->>'signup_utm_content');
  end loop;

  for r in select * from public.leads order by created_at loop
    j := to_jsonb(r);
    v := public.hub_tim_hoac_tao(j->>'phone', j->>'email', j->>'name', null, null,
      jsonb_strip_nulls(jsonb_build_object('kenh', coalesce(j->>'channel', j->>'source'),
        'utm_campaign', coalesce(j->>'utm_campaign', j->'utm'->>'utm_campaign'),
        'utm_content', coalesce(j->>'utm_content', j->'utm'->>'utm_content'))));
    perform public.hub_ghi(v, 'gui_form', 'page', r.created_at,
      jsonb_strip_nulls(jsonb_build_object('khoa', coalesce(j->>'course_title', j->>'interest'),
        'ma_khoa', j->>'course_code', 'chien_dich', j->>'campaign')),
      'leads', r.id::text,
      coalesce(j->>'utm_campaign', j->'utm'->>'utm_campaign'), coalesce(j->>'utm_content', j->'utm'->>'utm_content'));
  end loop;

  for r in select o.*, c.title as khoa from public.orders o left join public.courses c on c.id = o.course_id order by o.created_at loop
    j := to_jsonb(r);
    v := public.hub_tim_hoac_tao(r.customer_phone, r.customer_email, r.customer_name, r.user_id);
    perform public.hub_ghi(v, 'tao_don', 'pay', r.created_at,
      jsonb_strip_nulls(jsonb_build_object('so_tien', r.amount_vnd, 'khoa', r.khoa)), 'orders', r.id::text,
      j->>'utm_campaign', j->>'utm_content');
    if r.status in ('paid', 'refunded') then
      perform public.hub_ghi(v, 'da_thanh_toan', 'pay', coalesce(r.paid_at, r.created_at),
        jsonb_strip_nulls(jsonb_build_object('so_tien', r.amount_vnd, 'khoa', r.khoa, 'phuong_thuc', r.payment_method)),
        'orders', r.id::text, j->>'utm_campaign', j->>'utm_content');
    end if;
    if r.status = 'refunded' then
      perform public.hub_ghi(v, 'hoan_tien', 'pay', coalesce(r.paid_at, r.created_at),
        jsonb_build_object('so_tien', r.amount_vnd), 'orders', r.id::text);
    end if;
  end loop;

  for r in select e.*, c.title as khoa, p.email, p.phone, p.full_name
           from public.enrollments e join public.profiles p on p.id = e.user_id
           left join public.courses c on c.id = e.course_id order by e.enrolled_at loop
    v := public.hub_tim_hoac_tao(r.phone, r.email, r.full_name, r.user_id);
    perform public.hub_ghi(v, 'kich_hoat', 'hoc', r.enrolled_at,
      jsonb_strip_nulls(jsonb_build_object('khoa', r.khoa)), 'enrollments', r.id::text);
  end loop;

  -- hồ sơ tạo lúc nạp có lan_cuoi = lúc chạy -> đặt lại theo sự kiện thật gần nhất
  update public.khach_hang k set lan_cuoi = s.m
  from (select khach_id, max(thoi_gian) m from public.su_kien group by khach_id) s
  where s.khach_id = k.id and k.lan_cuoi <> s.m;

  -- hồ sơ chưa có nguồn -> lấy UTM của sự kiện sớm nhất có UTM
  update public.khach_hang k set nguon_dau = jsonb_strip_nulls(jsonb_build_object(
      'kenh', s.app, 'utm_campaign', s.utm_campaign, 'utm_content', s.utm_content))
  from (select distinct on (khach_id) khach_id, app, utm_campaign, utm_content from public.su_kien
        where utm_campaign is not null order by khach_id, thoi_gian) s
  where s.khach_id = k.id and (k.nguon_dau is null or k.nguon_dau = '{}'::jsonb);
end $$;

-- 5. VIEW XEM NHANH (dùng trong SQL Editor hoặc /admin sau này) ------------

create or replace view public.hub_tong_quan with (security_invoker = true) as
select giai_doan, count(*) as so_khach, sum(tong_chi_tieu) as doanh_thu,
       count(*) filter (where lan_cuoi < now() - interval '7 days') as nguoi_tren_7_ngay
from public.khach_hang where gop_vao is null
group by giai_doan order by public.hub_hang(giai_doan);

create or replace view public.hub_chua_chuyen_khoan with (security_invoker = true) as
select k.id, k.ho_ten, k.sdt, k.email, k.lan_cuoi, now() - k.lan_cuoi as da_qua
from public.khach_hang k
where k.gop_vao is null and k.giai_doan = 'dang_chot'
order by k.lan_cuoi desc;

-- Kiểm tra sau khi chạy:
--   select * from hub_tong_quan;
--   select count(*) from khach_hang;  select count(*) from su_kien;
--   select * from ghep_trung where trang_thai = 'cho_xem';
