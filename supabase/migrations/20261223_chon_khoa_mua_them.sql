-- 23/12/2026: Lời mời mua thêm cho khách CHỌN khóa (1 khóa hoặc cả hai, cùng một giá ưu đãi).
-- Chạy được nhiều lần. CHẠY TRƯỚC khi đẩy code. Bản cũ (p_accept boolean) giữ lại cho code đang chạy.

-- p_courses rỗng = từ chối. Chỉ nhận khóa có trong lời mời; giá lấy trong DB, không nhận từ trang.
create or replace function public.answer_landing_oto(p_order uuid, p_courses uuid[])
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  picked uuid[];
begin
  select array(select x from unnest(f.oto_course_ids) x where x = any(p_courses)) into picked
    from landing_offers f join orders o on o.landing_id = f.landing_id where o.id = p_order;
  if picked is null or cardinality(picked) <> cardinality(p_courses) then return false; end if;

  update orders o set
    oto_status = case when cardinality(picked) > 0 then 'accepted' else 'declined' end,
    amount_vnd = o.amount_vnd + case when cardinality(picked) > 0 then f.oto_price_vnd else 0 end,
    extra_course_ids = picked
   from landing_offers f
   where o.id = p_order and f.landing_id = o.landing_id
     and o.status = 'pending' and o.oto_status = 'offered' and o.hold_expires_at > now();
  return found;
end $$;

revoke all on function public.answer_landing_oto(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.answer_landing_oto(uuid, uuid[]) to service_role;
notify pgrst, 'reload schema';

-- Kiểm tra: phải ra 2
select count(*) as so_ham from pg_proc where proname = 'answer_landing_oto';
