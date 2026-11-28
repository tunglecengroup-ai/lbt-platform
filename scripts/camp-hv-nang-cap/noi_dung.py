# -*- coding: utf-8 -*-
"""Nội dung chiến dịch NÂNG CẤP cho học viên khóa "Facebook Ads Từ Cơ Bản Đến Nâng Cao".
Luồng 1: mời lên Facebook Ads Chuyên Sâu Từ A-Z  (/l/hv-chuyen-sau)
Luồng 2: mời lên AI Business Mastery              (/l/hv-abm)
Sửa chữ ở đây rồi chạy lại nap.py (ghi đè nội dung, KHÔNG bật chiến dịch, KHÔNG xuất bản trang).
"""

SITE = "https://hoc.lebatung.com"

COURSE = {
    "co_ban": "a0c3774e-679a-432a-9700-a7f8b9ca0f80",      # Facebook Ads Từ Cơ Bản Đến Nâng Cao
    "chuyen_sau": "dfe1e5c3-6fe1-4a8f-9721-a6f1290b5fa4",  # Facebook Ads Chuyên Sâu Từ A-Z (video)
    "zoom_cs": "0945e52c-bfbf-4ad7-beb3-9dc81239e60e",     # Zoom: Facebook Ads Chuyên sâu 2026
    "abm": "4fc91408-0761-44f3-81b2-355bf343764e",         # AI BUSINESS MASTERY (video)
}


def link(slug, camp, mail):
    return f"{SITE}/l/{slug}?utm_source=email&utm_medium=automation&utm_campaign={camp}&utm_content={mail}"


def btn(url, text="Xem chi tiết khóa học"):
    return (
        f'<p style="margin:24px 0"><a href="{url}" style="background:#2563eb;color:#ffffff;'
        f'padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600">{text}</a></p>'
    )


SIGN = "<p>Lê Bá Tùng</p>"

# ---------------------------------------------------------------- LUỒNG 1
CS = "hv-coban-len-chuyensau"
L_CS = lambda m: link("hv-chuyen-sau", CS, m)

FLOW_CHUYEN_SAU = {
    "key": "hv-nang-cap-chuyen-sau",
    "name": "Nâng cấp: học viên Cơ bản–Nâng cao lên Chuyên Sâu A-Z",
    "description": "Gửi theo nhóm cho học viên khóa Facebook Ads Từ Cơ Bản Đến Nâng Cao (cả người được tặng), "
    "bỏ người đã có khóa Chuyên Sâu (video hoặc Zoom). 5 email / 7 ngày. Tự dừng khi khách trả tiền bất kỳ đơn nào. "
    "Trang bán: /l/hv-chuyen-sau",
    "segment": {
        "type": "course",
        "course_ids": [COURSE["co_ban"]],
        "exclude_course_ids": [COURSE["chuyen_sau"], COURSE["zoom_cs"]],
        "days": 30,
    },
    "steps": [
        {
            "delay": 0,
            "subject": "{{ten}} chạy được camp rồi, bước tiếp theo là giữ camp có lãi",
            "body": f"""<p>Chào {{{{ten}}}},</p>
<p>Anh/chị đang có khóa <b>Facebook Ads Từ Cơ Bản Đến Nâng Cao</b> trên web học. Khóa đó giúp anh em tự lên được chiến dịch, có tin nhắn, có những đơn đầu tiên.</p>
<p>Từ chỗ có đơn đến chỗ có lãi đều tay là một đoạn khác. Tôi hay gặp anh em kẹt ở mấy câu hỏi này:</p>
<ul>
<li>Mỗi đơn được phép tốn tối đa bao nhiêu tiền quảng cáo thì còn lãi?</li>
<li>Camp đang ổn, tăng ngân sách xong thì giá đơn đội lên, tắt hay giữ?</li>
<li>Tài khoản bị hạn chế giữa chừng, không có tài khoản dự phòng.</li>
<li>Có tin nhắn mà không chốt được, không biết hỏng ở quảng cáo hay ở khâu tư vấn.</li>
</ul>
<p>Khóa <b>Facebook Ads Chuyên Sâu Từ A-Z</b> đi tiếp đúng những chỗ đó: lập mục tiêu tài chính và KPI trước khi chạy, xây dàn tài khoản quảng cáo, tạo bài quảng cáo, công thức chạy ổn định, cách đọc chỉ số để tối ưu và vít tiền, và kịch bản chốt đơn.</p>
<p>Mấy ngày tới tôi gửi anh/chị vài email ngắn, mỗi email một việc làm được luôn. Ai thấy hợp thì xem trang khóa ở dưới.</p>
{btn(L_CS("mail1"))}
{SIGN}""",
        },
        {
            "delay": 2880,
            "subject": "Trước khi tăng ngân sách, tính 1 con số này",
            "body": f"""<p>Chào {{{{ten}}}},</p>
<p>Câu tôi hỏi lại nhiều nhất khi anh em gửi camp nhờ xem: <i>"Mỗi đơn em được phép tốn bao nhiêu tiền quảng cáo?"</i>. Phần lớn chưa tính.</p>
<p>Cách tính đơn giản:</p>
<p><b>Chi phí quảng cáo tối đa / đơn = Giá bán − Giá vốn − Phí ship, phí sàn − Tiền lãi mình muốn giữ lại</b></p>
<p>Ví dụ giả định: bán 350.000đ, giá vốn cộng ship 170.000đ, muốn giữ lại 80.000đ mỗi đơn. Vậy mỗi đơn chỉ được tốn tối đa 100.000đ tiền quảng cáo. Camp nào giá đơn trên 100.000đ sau khi đủ dữ liệu là đang ăn vào phần lãi.</p>
<p>Có con số này rồi thì việc tắt, giữ hay tăng ngân sách không còn dựa vào cảm giác nữa. Anh/chị đem con số đó so với giá mỗi đơn trong trình quản lý quảng cáo là biết.</p>
<p>Trong khóa Chuyên Sâu, Chương 1 làm trọn phần này: mục tiêu tài chính, kế hoạch ngân sách, bộ KPI. Chương 5 dùng chính các KPI đó để đọc chỉ số, tối ưu và vít tiền theo từng bước.</p>
{btn(L_CS("mail2"), "Xem nội dung Chương 1 và Chương 5")}
{SIGN}""",
        },
        {
            "delay": 2880,
            "subject": "Tài khoản quảng cáo bị hạn chế giữa lúc camp đang chạy",
            "body": f"""<p>Chào {{{{ten}}}},</p>
<p>Chạy quảng cáo lâu thì gần như ai cũng gặp cảnh tài khoản bị hạn chế đúng lúc camp đang ra đơn. Người có sẵn tài khoản dự phòng thì chuyển sang chạy tiếp trong ngày. Người chỉ có một tài khoản thì dừng bán vài hôm, có khi lâu hơn.</p>
<p>Ba việc tôi khuyên anh em làm sớm:</p>
<ol>
<li>Đọc kỹ chính sách quảng cáo của nền tảng, nhất là phần nội dung bị hạn chế với ngành mình bán.</li>
<li>Chạy qua tài khoản doanh nghiệp (BM), phân quyền rõ ai làm gì, không dùng chung một tài khoản cá nhân cho mọi việc.</li>
<li>Chuẩn bị trước tài khoản dự phòng và biết cách kháng khi bị vô hiệu hóa.</li>
</ol>
<p>Chương 2 của khóa Chuyên Sâu là quy trình xây dàn tài khoản quảng cáo, sơ đồ quản lý và các lưu ý. Chương Cập nhật có thêm bài kháng tài khoản bị vô hiệu hóa và xác minh vị trí kinh doanh.</p>
{btn(L_CS("mail3"))}
{SIGN}""",
        },
        {
            "delay": 2880,
            "subject": "Chương mới: nối tài khoản quảng cáo với AI",
            "body": f"""<p>Chào {{{{ten}}}},</p>
<p>Khóa Chuyên Sâu đang được bổ sung một chương mới về AI trong quảng cáo, gồm:</p>
<ul>
<li>Cài đặt Claude Code</li>
<li>Kết nối Fanpage, tài khoản quảng cáo, BM với AI (dự kiến ra mắt 01/12/2026)</li>
<li>Thiết kế AI agent hỗ trợ chạy quảng cáo (dự kiến ra mắt 01/12/2026)</li>
</ul>
<p>Đây là những gì tôi đang dùng hằng ngày: AI đọc số liệu camp, đối chiếu với KPI, đề xuất tắt hay tăng ngân sách, còn quyết định cuối vẫn do người duyệt. Học viên đã có khóa được xem chương mới khi lên bài, không trả thêm.</p>
<p>Một số câu anh em hay hỏi:</p>
<p><b>Đã học Cơ bản–Nâng cao, học Chuyên Sâu có bị trùng không?</b><br>Chương 0 có ôn lại phần chuẩn bị. Từ Chương 1 trở đi là phần mới: tài chính và KPI, dàn tài khoản, công thức chạy ổn định, vít tiền, chốt đơn.</p>
<p><b>Học trong bao lâu?</b><br>Truy cập 12 tháng, học trên điện thoại hoặc máy tính, xem lại bao nhiêu lần cũng được.</p>
<p><b>Thanh toán thế nào?</b><br>Chuyển khoản quét mã QR, hệ thống tự mở khóa ngay sau khi nhận tiền.</p>
{btn(L_CS("mail4"))}
{SIGN}""",
        },
        {
            "delay": 1440,
            "subject": "Email cuối về khóa Chuyên Sâu",
            "body": f"""<p>Chào {{{{ten}}}},</p>
<p>Đây là email cuối trong chuỗi giới thiệu khóa <b>Facebook Ads Chuyên Sâu Từ A-Z</b>. Tôi tóm lại để anh/chị tự cân nhắc:</p>
<ul>
<li>Gần 60 bài video, 7 chương: chuẩn bị, tài chính và KPI, dàn tài khoản, bài quảng cáo, thực hành tin nhắn / livestream / chuyển đổi, tối ưu và vít tiền, kịch bản chốt đơn.</li>
<li>Chương AI mới đang được bổ sung, có khóa là được xem.</li>
<li>Học phí 999.999đ, truy cập 12 tháng, mở khóa tự động sau khi chuyển khoản.</li>
</ul>
<p>Khóa phù hợp với anh/chị đã tự chạy được camp và muốn chạy có kế hoạch, có con số. Nếu anh/chị chưa chạy camp nào thì nên làm hết bài thực hành của khóa Cơ bản–Nâng cao trước, khi nào cần thì quay lại.</p>
{btn(L_CS("mail5"), "Đăng Ký Ngay")}
<p>Sau email này tôi không nhắc về khóa Chuyên Sâu nữa. Có câu hỏi gì anh/chị cứ trả lời email này.</p>
{SIGN}""",
        },
    ],
}

# ---------------------------------------------------------------- LUỒNG 2
AB = "hv-fbads-len-abm"
L_AB = lambda m: link("hv-abm", AB, m)

FLOW_ABM = {
    "key": "hv-nang-cap-abm",
    "name": "Nâng cấp: học viên Facebook Ads lên AI Business Mastery",
    "description": "Gửi theo nhóm cho học viên khóa Cơ bản–Nâng cao, Chuyên Sâu A-Z và Zoom Chuyên sâu, bỏ người đã có ABM. "
    "5 email / 7 ngày. Nên bấm gửi sau luồng Chuyên Sâu khoảng 8–10 ngày để không chồng chéo. "
    "Tự dừng khi khách trả tiền bất kỳ đơn nào. Trang bán: /l/hv-abm",
    "segment": {
        "type": "course",
        "course_ids": [COURSE["co_ban"], COURSE["chuyen_sau"], COURSE["zoom_cs"]],
        "exclude_course_ids": [COURSE["abm"]],
        "days": 30,
    },
    "steps": [
        {
            "delay": 0,
            "subject": "Biết chạy ads rồi, ai làm nội dung, ai trả lời khách?",
            "body": f"""<p>Chào {{{{ten}}}},</p>
<p>Anh/chị học Facebook Ads với tôi, nên phần chạy quảng cáo anh em đã có nền. Nhưng một shop hay một dịch vụ nhỏ còn cả đống việc quanh quảng cáo: nghĩ nội dung, làm ảnh, làm video ngắn, đăng fanpage, trả lời tin nhắn, bám khách chưa mua, đọc báo cáo mỗi tối.</p>
<p>Phần lớn chủ shop nhỏ tự ôm hết. Quảng cáo ra tin nhắn mà không ai trả lời kịp thì cũng phí.</p>
<p>Mấy tháng nay tôi chuyển phần lớn những việc lặp lại đó sang AI: một nhóm agent làm nghiên cứu, viết bài, làm ảnh, đăng bài, theo dõi quảng cáo và chăm sóc khách, tôi chỉ duyệt. Tôi đã quay lại toàn bộ cách dựng trong khóa <b>AI Business Mastery</b>.</p>
<p>Vài email tới tôi chia sẻ từng phần, phần nào áp dụng được thì anh/chị làm luôn.</p>
{btn(L_AB("mail1"))}
{SIGN}""",
        },
        {
            "delay": 2880,
            "subject": "Vì sao AI viết bài cho anh/chị nghe chung chung",
            "body": f"""<p>Chào {{{{ten}}}},</p>
<p>Anh em hay than: nhờ AI viết bài quảng cáo, đọc lên thấy đúng mà nhạt, ai bán gì cũng dùng được.</p>
<p>Lý do thường không nằm ở công cụ. AI không biết gì về sản phẩm, khách hàng và cách nói chuyện của mình, nên nó viết theo kiểu trung bình.</p>
<p>Việc nên làm trước khi nhờ AI viết bất cứ thứ gì: tạo một tệp ghi chú riêng gồm</p>
<ol>
<li>Sản phẩm: giá, điểm khác, khách hay hỏi gì.</li>
<li>Khách hàng: họ đang khó chịu điều gì, họ nói bằng những câu gì (chép nguyên từ bình luận, tin nhắn thật).</li>
<li>Vài bài cũ của mình đã ra đơn, để AI học giọng.</li>
</ol>
<p>Lần nào nhờ viết cũng đưa tệp đó vào. Kết quả khác hẳn.</p>
<p>Trong khóa AI Business Mastery, Buổi 1 làm đúng phần này nhưng ở mức hệ thống: dựng "bộ não thứ hai" cho doanh nghiệp, nạp dữ liệu ngành, đối thủ, khách hàng, rồi mới cho AI làm việc.</p>
{btn(L_AB("mail2"), "Xem nội dung Buổi 1")}
{SIGN}""",
        },
        {
            "delay": 2880,
            "subject": "Agent quảng cáo: tự đọc số, người duyệt mới bấm",
            "body": f"""<p>Chào {{{{ten}}}},</p>
<p>Phần anh em học Facebook Ads hỏi nhiều nhất trong khóa AI là agent quảng cáo.</p>
<p>Cách tôi dựng: trước hết nạp bài toán tài chính (giá bán, giá vốn, chi phí tối đa mỗi đơn) và bộ luật tắt / giữ / tăng ngân sách. Agent đọc số liệu các camp theo lịch, so với luật, gửi báo cáo kèm đề xuất. Việc tiêu tiền vẫn qua bước duyệt tay.</p>
<p>Nghĩa là kiến thức anh/chị học ở khóa Facebook Ads không bỏ đi đâu cả. Nó thành luật để AI làm theo mỗi ngày, thay vì mình ngồi mở trình quản lý quảng cáo từng tiếng.</p>
<p>Buổi 2 của khóa đi từng bước: tạo ứng dụng Facebook Developer, nạp ID tài khoản, page, pixel, lên camp bằng câu lệnh, đặt lịch tự động và bước duyệt tay. Kèm tài liệu công thức luật tắt, tăng ngân sách, giữ nguyên quảng cáo.</p>
{btn(L_AB("mail3"))}
{SIGN}""",
        },
        {
            "delay": 2880,
            "subject": "Nói thật về chi phí và ai không nên học khóa AI",
            "body": f"""<p>Chào {{{{ten}}}},</p>
<p>Trước khi anh/chị quyết định, tôi nói rõ mấy chuyện:</p>
<ul>
<li><b>Có chi phí công cụ.</b> Cần gói trả phí của Claude. Phần tạo ảnh bằng API của OpenAI tính tiền theo lượt dùng. Trong khóa có bài so sánh chi phí và cách chọn model để tiết kiệm.</li>
<li><b>Không cần biết lập trình,</b> nhưng cần chịu khó làm theo từng bước cài đặt trên máy tính.</li>
<li><b>AI không thay được việc hiểu khách và hiểu sản phẩm.</b> Nó làm nhanh hơn những gì mình đã biết cách làm.</li>
</ul>
<p>Không hợp với ai: người chỉ muốn một phần mềm bấm là chạy, không muốn tự thiết lập.</p>
<p>Hợp với ai: chủ shop, người làm marketing, người chạy ads thuê đang ôm nhiều việc lặp lại mỗi ngày.</p>
<p>Khóa gồm 3 buổi quay lại đầy đủ (hơn 50 bài) và 4 tài liệu: luật tối ưu quảng cáo, câu lệnh dựng bộ não thứ hai, gợi ý dựng nhân viên AI tư vấn đa kênh, bộ agent và skill vận hành.</p>
{btn(L_AB("mail4"))}
{SIGN}""",
        },
        {
            "delay": 1440,
            "subject": "Email cuối về khóa AI Business Mastery",
            "body": f"""<p>Chào {{{{ten}}}},</p>
<p>Email cuối trong chuỗi này. Tóm lại khóa <b>AI Business Mastery</b>:</p>
<ul>
<li>Buổi 1: tư duy làm việc với AI, cài Claude Code, dựng bộ não thứ hai, nghiên cứu khách hàng và sản phẩm bằng AI.</li>
<li>Buổi 2: phòng marketing AI — agent nghiên cứu, content, ảnh, video ngắn, đăng fanpage, quảng cáo, duyệt bài.</li>
<li>Buổi 3: phòng sale AI — chăm sóc, bám đuổi khách chưa mua, nối các agent thành một công ty.</li>
<li>Học phí 1.000.000đ, truy cập 12 tháng, mở khóa tự động sau khi chuyển khoản.</li>
</ul>
{btn(L_AB("mail5"), "Đăng Ký Ngay")}
<p>Sau email này tôi không nhắc về khóa AI nữa. Anh/chị có câu hỏi thì trả lời thẳng email này.</p>
{SIGN}""",
        },
    ],
}

FLOWS = [FLOW_CHUYEN_SAU, FLOW_ABM]

# ---------------------------------------------------------------- TRANG BÁN
FAQ_CHUNG = (
    "Thanh toán xong bao lâu thì vào học? | Ngay sau khi chuyển khoản, hệ thống tự mở khóa trên đúng tài khoản email anh/chị đang học.\n"
    "Học trong bao lâu? | Truy cập 12 tháng, học trên điện thoại hoặc máy tính, xem lại không giới hạn."
)

PAGE_CHUYEN_SAU = {
    "slug": "hv-chuyen-sau",
    "name": "Camp HV Cơ bản → Chuyên Sâu A-Z",
    "course_id": COURSE["chuyen_sau"],
    "theme_color": "#2563eb",
    "seo_title": "Facebook Ads Chuyên Sâu Từ A-Z — dành cho học viên Cơ bản–Nâng cao",
    "seo_description": "Đi tiếp sau khóa Cơ bản–Nâng cao: KPI tài chính, dàn tài khoản quảng cáo, công thức chạy ổn định, tối ưu và vít tiền, kịch bản chốt đơn.",
    "sections": [
        {"type": "hero", "data": {
            "badge": "DÀNH CHO HỌC VIÊN KHÓA CƠ BẢN ĐẾN NÂNG CAO",
            "headline": "Chạy được camp rồi. Giờ chạy có con số, giữ camp có lãi",
            "subheadline": "Facebook Ads Chuyên Sâu Từ A-Z đi tiếp đúng chỗ khóa Cơ bản–Nâng cao dừng lại: KPI tài chính, dàn tài khoản quảng cáo, công thức chạy ổn định, tối ưu và vít tiền, chốt đơn.",
            "cta_text": "Đăng Ký Ngay",
        }},
        {"type": "pain", "data": {
            "title": "Anh/chị đang kẹt ở đoạn nào?",
            "items": "Có đơn nhưng không biết mỗi đơn được phép tốn bao nhiêu tiền quảng cáo\n"
                     "Tăng ngân sách xong giá đơn đội lên, không biết tắt hay giữ\n"
                     "Tài khoản quảng cáo bị hạn chế, không có tài khoản dự phòng\n"
                     "Có tin nhắn mà chốt được ít, không rõ hỏng ở quảng cáo hay ở khâu tư vấn",
            "closing": "Khóa Chuyên Sâu làm từng việc một, theo đúng thứ tự tôi vẫn làm khi chạy thật.",
        }},
        {"type": "text", "data": {
            "title": "Khác gì so với khóa Cơ bản–Nâng cao?",
            "body": "Khóa Cơ bản–Nâng cao giúp anh/chị tự lên được chiến dịch và có những tin nhắn, đơn đầu tiên.\n\n"
                    "Khóa Chuyên Sâu bắt đầu từ chỗ đó: lập mục tiêu tài chính và KPI trước khi chạy (Chương 1), xây dàn tài khoản quảng cáo khỏe (Chương 2), "
                    "tạo bài quảng cáo (Chương 3), thực hành tin nhắn, livestream, chuyển đổi kèm công thức chạy ổn định (Chương 4), "
                    "đọc chỉ số, tối ưu, remarketing và vít tiền (Chương 5), kịch bản chốt đơn và xử lý từ chối (Chương 6).\n\n"
                    "Chương AI mới đang được bổ sung: kết nối Fanpage, tài khoản quảng cáo, BM với AI và thiết kế AI agent hỗ trợ chạy quảng cáo.",
        }},
        {"type": "benefits", "data": {"title": "Học xong anh/chị làm được gì?", "items":
            "Tính được chi phí tối đa mỗi đơn | Biết camp nào đang ăn vào lãi trước khi quyết định tắt hay giữ\n"
            "Có dàn tài khoản dự phòng | Chạy qua BM, phân quyền rõ, biết cách kháng khi bị vô hiệu hóa\n"
            "Test quảng cáo có kế hoạch | Không rải tiền theo cảm giác\n"
            "Tăng ngân sách có kiểm soát | Vít tiền theo từng bước dựa trên KPI\n"
            "Chốt đơn tốt hơn | Kịch bản tư vấn và cách xử lý từ chối\n"
            "Bắt đầu dùng AI cho quảng cáo | Theo chương AI mới khi lên bài"}},
        {"type": "curriculum", "data": {"title": "Nội dung khóa học", "note": "Gần 60 bài video, cập nhật thêm khi nền tảng thay đổi."}},
        {"type": "instructor", "data": {
            "title": "Người chia sẻ",
            "name": "Lê Bá Tùng",
            "bio": "10 năm làm quảng cáo và marketing online trực tiếp. Những gì trong khóa là cách tôi đang làm với camp thật, chia sẻ lại cho anh em.",
            "stats": "10 năm | làm quảng cáo trực tiếp\nGần 60 | bài học video",
        }},
        {"type": "testimonials", "data": {"title": "Học viên nói gì?", "items": ""}},
        {"type": "pricing", "data": {
            "title": "Học phí khóa Chuyên Sâu",
            "bonuses": "Gần 60 bài video, 7 chương\nChương AI mới khi lên bài, không trả thêm\nTruy cập 12 tháng trên điện thoại và máy tính\nNhóm Zalo hỗ trợ học viên",
            "note": "Thanh toán bằng chuyển khoản quét mã QR, khóa tự mở ngay sau khi nhận tiền.",
            "cta_text": "Đăng Ký Ngay",
        }},
        {"type": "faq", "data": {"title": "Câu hỏi thường gặp", "items":
            "Đã học Cơ bản–Nâng cao thì học Chuyên Sâu có trùng không? | Chương 0 ôn lại phần chuẩn bị. Từ Chương 1 là phần mới: tài chính và KPI, dàn tài khoản, công thức chạy ổn định, vít tiền, chốt đơn.\n"
            "Chưa chạy camp nào thì có nên học luôn không? | Nên làm hết bài thực hành của khóa Cơ bản–Nâng cao trước, có camp đầu tiên rồi học Chuyên Sâu sẽ hiểu nhanh hơn.\n"
            + FAQ_CHUNG}},
        {"type": "checkout", "data": {"title": "Đăng ký khóa Chuyên Sâu", "subtitle": "Dùng đúng email anh/chị đang học trên web để khóa mở vào cùng tài khoản.", "button_text": "Đăng Ký Ngay"}},
    ],
}

PAGE_ABM = {
    "slug": "hv-abm",
    "name": "Camp HV Facebook Ads → AI Business Mastery",
    "course_id": COURSE["abm"],
    "theme_color": "#4f46e5",
    "seo_title": "AI Business Mastery — dành cho học viên Facebook Ads",
    "seo_description": "Dựng phòng marketing và phòng sale bằng AI: nghiên cứu, content, ảnh, video, đăng bài, agent quảng cáo, chăm sóc khách. 3 buổi quay lại + 4 tài liệu.",
    "sections": [
        {"type": "hero", "data": {
            "badge": "DÀNH CHO HỌC VIÊN CÁC KHÓA FACEBOOK ADS",
            "headline": "Anh/chị biết chạy ads. Để AI làm phần việc lặp lại quanh nó",
            "subheadline": "AI Business Mastery: dựng phòng marketing và phòng sale bằng AI, từ nghiên cứu, viết bài, làm ảnh, đăng fanpage đến theo dõi quảng cáo và chăm sóc khách. Người duyệt vẫn là anh/chị.",
            "cta_text": "Đăng Ký Ngay",
        }},
        {"type": "pain", "data": {
            "title": "Quảng cáo chạy rồi, nhưng",
            "items": "Một mình ôm nội dung, ảnh, video, đăng bài, trả lời khách\n"
                     "Tối nào cũng ngồi mở trình quản lý quảng cáo đọc số\n"
                     "Nhờ AI viết bài thì ra văn chung chung, ai bán gì cũng dùng được\n"
                     "Khách nhắn rồi im, không có ai bám lại",
            "closing": "Khóa này dạy cách giao những việc đó cho các agent AI, theo luật anh/chị đặt ra.",
        }},
        {"type": "text", "data": {
            "title": "Kiến thức Facebook Ads của anh/chị dùng vào đâu?",
            "body": "Agent quảng cáo trong khóa chạy theo bài toán tài chính và bộ luật tắt / giữ / tăng ngân sách. Đó chính là phần anh/chị đã học ở các khóa Facebook Ads.\n\n"
                    "AI đọc số theo lịch, so với luật, gửi báo cáo kèm đề xuất. Việc tiêu tiền vẫn qua bước duyệt tay.",
        }},
        {"type": "benefits", "data": {"title": "Học xong anh/chị có gì?", "items":
            "Bộ não thứ hai cho doanh nghiệp | Dữ liệu sản phẩm, khách hàng, đối thủ để AI làm việc đúng ngữ cảnh\n"
            "Phòng marketing AI | Agent nghiên cứu, viết content, làm ảnh, video ngắn, đăng fanpage, duyệt bài\n"
            "Agent quảng cáo | Nạp tài khoản, page, pixel, lên camp bằng câu lệnh, báo cáo theo lịch\n"
            "Phòng sale AI | Chăm sóc, bám đuổi khách chưa mua, trả lời đa nền tảng\n"
            "Nối thành một công ty | Các agent chuyển việc cho nhau, có bước duyệt"}},
        {"type": "curriculum", "data": {"title": "Nội dung khóa học", "note": "3 buổi quay lại đầy đủ và 4 tài liệu đi kèm."}},
        {"type": "instructor", "data": {
            "title": "Người chia sẻ",
            "name": "Lê Bá Tùng",
            "bio": "10 năm làm quảng cáo và marketing online trực tiếp. Hệ thống agent trong khóa là hệ thống tôi đang dùng cho công việc của mình.",
            "stats": "10 năm | làm quảng cáo trực tiếp\n3 buổi | quay lại đầy đủ",
        }},
        {"type": "testimonials", "data": {"title": "Học viên nói gì?", "items": ""}},
        {"type": "pricing", "data": {
            "title": "Học phí AI Business Mastery",
            "bonuses": "3 buổi quay lại, hơn 50 bài\n4 tài liệu: luật tối ưu quảng cáo, câu lệnh bộ não thứ hai, nhân viên AI tư vấn đa kênh, bộ agent và skill\nTruy cập 12 tháng",
            "note": "Thanh toán bằng chuyển khoản quét mã QR, khóa tự mở ngay sau khi nhận tiền. Chi phí công cụ AI (gói Claude, API tạo ảnh) anh/chị tự trả theo mức dùng.",
            "cta_text": "Đăng Ký Ngay",
        }},
        {"type": "faq", "data": {"title": "Câu hỏi thường gặp", "items":
            "Không biết lập trình có học được không? | Được. Không cần viết code, nhưng cần làm theo từng bước cài đặt trên máy tính.\n"
            "Ngoài học phí còn tốn gì? | Gói trả phí của Claude và tiền API tạo ảnh theo lượt dùng. Trong khóa có bài so sánh chi phí và cách tiết kiệm.\n"
            "AI có tự tiêu tiền quảng cáo không? | Cách dựng trong khóa luôn có bước duyệt tay trước khi bật hoặc tăng ngân sách.\n"
            + FAQ_CHUNG}},
        {"type": "checkout", "data": {"title": "Đăng ký AI Business Mastery", "subtitle": "Dùng đúng email anh/chị đang học trên web để khóa mở vào cùng tài khoản.", "button_text": "Đăng Ký Ngay"}},
    ],
}

PAGES = [PAGE_CHUYEN_SAU, PAGE_ABM]
