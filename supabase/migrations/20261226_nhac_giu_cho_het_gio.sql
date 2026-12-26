-- 26/12/2026: Khách giữ chỗ (ads99a) hết 10 phút chưa trả tiền -> email mời giữ chỗ lại.
-- Chạy SAU khi đẩy code (cần biến {{link_giu_cho}}). Chạy được nhiều lần.
insert into public.automation_flows (key, name, description, trigger, goal, is_active, kind)
values ('hold-expired', 'Giữ chỗ hết giờ: mời giữ lại', 'Khách giữ chỗ ở trang bán nhưng hết giờ chưa chuyển khoản: email sau 20 phút và ngày hôm sau. Dừng khi khách trả tiền hoặc đơn bị hủy.', 'hold_expired', 'paid_any', true, 'trigger')
on conflict (key) do nothing;

insert into public.automation_steps (flow_id, position, delay_minutes, channel, subject, body, transactional)
select f.id, v.position, v.delay_minutes, 'email', v.subject, v.body, v.transactional
  from public.automation_flows f
  cross join (values
    (1, 20, 'Chỗ học của {{ten}} đã hết giờ giữ',
     '<p>Chào {{ten}},</p><p>Anh/chị vừa giữ chỗ khóa <b>{{khoa_hoc}}</b> (đơn {{ma_don}}). Hết giờ giữ mà hệ thống chưa nhận được chuyển khoản, nên chỗ này đã mở lại cho người khác.</p><p>Nếu vẫn muốn học, anh/chị vào lại trang, điền thông tin là giữ được chỗ mới. Số chỗ còn lại hiện ngay trên trang.</p><p><a href="{{link_giu_cho}}">Giữ chỗ lại</a></p><p>Anh/chị đã chuyển khoản rồi thì trả lời email này kèm ảnh chuyển khoản, đội ngũ kiểm tra giúp ngay.</p><p>Lê Bá Tùng</p>', true),
    (2, 1440, 'Anh/chị còn vướng gì với khóa {{khoa_hoc}}?',
     '<p>Chào {{ten}},</p><p>Hôm trước anh/chị có giữ chỗ khóa {{khoa_hoc}} nhưng chưa hoàn tất. Nếu còn câu hỏi về nội dung, cách học hay cách thanh toán, anh/chị trả lời email này hoặc nhắn Zalo 0869 126 363.</p><p>Còn nếu đã sẵn sàng học, anh/chị xem số chỗ còn lại và giữ chỗ ở đây:</p><p><a href="{{link_giu_cho}}">Xem số chỗ còn lại</a></p><p>Lê Bá Tùng</p>', false)
  ) as v(position, delay_minutes, subject, body, transactional)
 where f.key = 'hold-expired'
   and not exists (select 1 from public.automation_steps s where s.flow_id = f.id);
