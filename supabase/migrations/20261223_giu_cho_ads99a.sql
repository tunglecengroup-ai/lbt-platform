-- =============================================================
-- 23/12/2026: Trang bán có GIỮ CHỖ thật (số suất + hạn thanh toán) + lời mời mua thêm hiện 1 lần.
-- Trang đầu tiên dùng: /l/ads99a (99.000đ, 9 suất, đã bán 4, giữ 10 phút).
-- Còn lại = tổng − đã bán trước − đơn đã trả − đơn đang giữ còn hạn. Hết hạn là tự nhả, không cần cron.
-- Chạy được nhiều lần. CHẠY FILE NÀY TRƯỚC khi đẩy code.
-- =============================================================

create table if not exists public.landing_offers (
  landing_id uuid primary key references public.landing_pages(id) on delete cascade,
  slot_total integer not null check (slot_total > 0),
  slot_presold integer not null default 0 check (slot_presold >= 0), -- suất đã bán ngoài hệ thống
  hold_minutes integer not null default 10 check (hold_minutes > 0),
  oto_title text,
  oto_price_vnd integer,
  oto_compare_vnd integer,
  oto_course_ids uuid[] not null default '{}'
);
alter table public.landing_offers enable row level security; -- không policy: chỉ service role

alter table public.orders add column if not exists hold_expires_at timestamptz;
alter table public.orders add column if not exists oto_status text;          -- none | offered | accepted | declined
alter table public.orders add column if not exists extra_course_ids uuid[] not null default '{}';
-- Khách đồng ý chia sẻ thông tin (ô tích sẵn): câu đã thấy + giờ gửi form
alter table public.orders add column if not exists consent_text text;
alter table public.orders add column if not exists consent_at timestamptz;

create or replace function public.landing_slot_state(p_landing uuid)
returns table (total integer, sold integer, held integer, remaining integer)
language sql stable security definer set search_path = public as $$
  select f.slot_total,
         least(f.slot_total, f.slot_presold + c.paid)::int,
         least(c.holding, greatest(0, f.slot_total - f.slot_presold - c.paid))::int,
         greatest(0, f.slot_total - f.slot_presold - c.paid - c.holding)::int
    from landing_offers f
    cross join lateral (
      select count(*) filter (where o.status = 'paid') as paid,
             count(*) filter (where o.status = 'pending' and o.hold_expires_at > now()) as holding
        from orders o where o.landing_id = f.landing_id
    ) c
   where f.landing_id = p_landing;
$$;

-- Khóa 1 suất cho đơn. Trả về hạn giữ, hoặc null nếu hết suất. Khóa dòng để 2 người bấm cùng lúc không trùng suất.
-- Gọi lại lúc tiền về trễ: còn suất thì vẫn nhận, hết suất thì trả null.
create or replace function public.claim_landing_slot(p_order uuid)
returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  o orders; f landing_offers; used integer; until_at timestamptz; seen boolean;
begin
  select * into o from orders where id = p_order;
  if o.id is null or o.status <> 'pending' then return null; end if;
  select * into f from landing_offers where landing_id = o.landing_id for update;
  if f.landing_id is null then return null; end if;

  select count(*) into used from orders x
   where x.landing_id = f.landing_id and x.id <> o.id
     and (x.status = 'paid' or (x.status = 'pending' and x.hold_expires_at > clock_timestamp()));
  if f.slot_presold + used >= f.slot_total then return null; end if;

  until_at := clock_timestamp() + make_interval(mins => f.hold_minutes);
  -- Lời mời mua thêm: mỗi khách (email hoặc SĐT) chỉ được thấy 1 lần
  select exists (select 1 from orders x where x.landing_id = f.landing_id and x.id <> o.id
    and x.oto_status in ('offered','accepted','declined')
    and (x.customer_email = o.customer_email or x.customer_phone = o.customer_phone)) into seen;
  update orders set hold_expires_at = until_at,
    oto_status = coalesce(oto_status, case when f.oto_price_vnd is null or cardinality(f.oto_course_ids) = 0 or seen then 'none' else 'offered' end)
   where id = o.id;
  return until_at;
end $$;

-- Khách trả lời lời mời. Chỉ nhận khi đơn chưa trả, còn hạn giữ và chưa trả lời lần nào.
create or replace function public.answer_landing_oto(p_order uuid, p_accept boolean)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update orders o set
    oto_status = case when p_accept then 'accepted' else 'declined' end,
    amount_vnd = o.amount_vnd + case when p_accept then f.oto_price_vnd else 0 end,
    extra_course_ids = case when p_accept then f.oto_course_ids else o.extra_course_ids end
   from landing_offers f
   where o.id = p_order and f.landing_id = o.landing_id
     and o.status = 'pending' and o.oto_status = 'offered' and o.hold_expires_at > now();
  return found;
end $$;

revoke all on function public.landing_slot_state(uuid) from public, anon, authenticated;
revoke all on function public.claim_landing_slot(uuid) from public, anon, authenticated;
revoke all on function public.answer_landing_oto(uuid, boolean) from public, anon, authenticated;
grant execute on function public.landing_slot_state(uuid) to service_role;
grant execute on function public.claim_landing_slot(uuid) to service_role;
grant execute on function public.answer_landing_oto(uuid, boolean) to service_role;

-- ---------- Trang ads99a (tạo ở dạng NHÁP, xuất bản trong Admin → Trang bán) ----------
insert into public.landing_pages (slug, name, course_id, price_vnd, compare_price_vnd, theme_color, seo_title, seo_description)
select 'ads99a', 'ADS 99K - giữ chỗ 9 suất', c.id, 99000, 199000, '#d92d20',
       'Khóa Facebook Ads Cơ Bản Đến Nâng Cao, 99.000đ cho 9 người',
       'Học từ tạo trang, viết bài, lên chiến dịch đến đọc chỉ số. Giữ chỗ 10 phút để thanh toán.'
  from public.courses c where c.slug = 'facebook-ads-co-ban-den-nang-cao'
on conflict (slug) do nothing;

insert into public.landing_offers (landing_id, slot_total, slot_presold, hold_minutes, oto_title, oto_price_vnd, oto_compare_vnd, oto_course_ids)
select l.id, 9, 4, 10, 'Combo Facebook Ads Chuyên Sâu + AI Business Mastery', 999000, 1998000,
       array(select id from public.courses where slug in ('facebook-ads-chuyen-sau-tu-a-z', 'ai-business-mastery') order by slug desc)
  from public.landing_pages l where l.slug = 'ads99a'
on conflict (landing_id) do nothing;

-- Kiểm tra: phải ra 9 | 4 | 0 | 5 và so_khoa_combo = 2
select s.*, cardinality(f.oto_course_ids) as so_khoa_combo
  from public.landing_pages l join public.landing_offers f on f.landing_id = l.id
  cross join lateral public.landing_slot_state(l.id) s where l.slug = 'ads99a';
