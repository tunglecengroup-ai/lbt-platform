-- =============================================================
-- LBT HUB GĐ4 — Tệp quảng cáo lấy từ hồ sơ khách (06/12/2026)
-- Chỉ là VIEW đọc dữ liệu, không ghi gì. Xuất CSV ở /admin/khach (chỉ chủ), nạp lên Facebook khi anh duyệt.
-- SĐT xuất dạng 84xxxxxxxxx (chuẩn Facebook Custom Audience), email chữ thường.
-- =============================================================

create or replace view public.hub_tep_quang_cao with (security_invoker = true) as
with k as (
  select id, sdt, email, ho_ten, giai_doan, lan_cuoi
  from public.khach_hang
  where gop_vao is null and (sdt is not null or email is not null)
)
select 'HUB_DA_MUA'::text as tep, k.* from k where giai_doan in ('da_mua','dang_hoc','hoan_thanh')
union all
select 'HUB_LEAD_CHUA_MUA', k.* from k where giai_doan in ('quan_tam','lead','dang_chot')
union all
select 'HUB_DANG_CHOT', k.* from k where giai_doan = 'dang_chot'
union all
select 'HUB_HOC_VIEN_NGUOI', k.* from k where giai_doan = 'dang_hoc' and lan_cuoi < now() - interval '30 days';

revoke all on public.hub_tep_quang_cao from anon, authenticated;

-- Đếm nhanh:  select tep, count(*), count(sdt) co_sdt, count(email) co_email from hub_tep_quang_cao group by tep;
