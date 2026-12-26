/**
 * Nội dung SEO/AEO riêng cho từng trang khóa (theo slug). Khóa không có ở đây hiển thị như cũ.
 * Số bài, số giờ, số bài học thử, học phí, thời hạn dùng biến {…} lấy từ dữ liệu khóa để không bị lệch khi sửa trong Admin.
 */
export type CourseSeo = {
  title: string;
  description: string;
  h1: string;
  intro: string;
  facts: [string, string][];
  fit: string[];
  notFit: string[];
  path: [string, string][];
  compare: { head: string[]; rows: string[][]; note: string };
  faq: [string, string][];
};

export const COURSE_SEO: Record<string, CourseSeo> = {
  "facebook-ads-chuyen-sau-tu-a-z": {
    title: "Khóa học quảng cáo Facebook online từ A đến Z | Lê Bá Tùng",
    description:
      "Khóa học quảng cáo Facebook qua {bai} bài video, học trong {han}. Có {thu} bài học thử miễn phí và nhóm Zalo hỗ trợ. Học phí {gia}.",
    h1: "Khóa học quảng cáo Facebook chuyên sâu từ A đến Z",
    intro:
      "Khóa học quảng cáo Facebook dành cho chủ shop và người bán hàng online muốn tự chạy quảng cáo. Anh/chị học qua {bai} bài video, tổng hơn {gio} giờ, đi từ tạo fanpage, tài khoản quảng cáo đến viết bài, lên chiến dịch, đọc chỉ số và chốt đơn. Học phí {gia}, xem lại trong {han}.",
    facts: [
      ["Hình thức", "Video quay sẵn, học trên điện thoại hoặc máy tính"],
      ["Thời lượng", "{bai} bài, hơn {gio} giờ video"],
      ["Học phí", "{gia}, trả một lần"],
      ["Thời hạn học", "{han} kể từ ngày kích hoạt"],
      ["Học thử", "{thu} bài miễn phí"],
      ["Hỗ trợ", "Nhóm Zalo dành cho học viên"],
      ["Người dạy", "Lê Bá Tùng, 10 năm làm quảng cáo Facebook và marketing online"],
    ],
    fit: [
      "Chủ shop muốn tự chạy quảng cáo, hoặc đang thuê ngoài mà không đọc được báo cáo",
      "Người mới, chưa từng tạo tài khoản quảng cáo",
      "Người đã chạy nhưng chưa biết nên giữ, tắt hay tăng tiền cho mẫu nào",
    ],
    notFit: [
      "Anh/chị cần người ngồi cạnh sửa trực tiếp từng chiến dịch, vì khóa này học qua video",
      "Anh/chị chưa có sản phẩm và cũng chưa có tiền để chạy thử",
    ],
    path: [
      ["Chuẩn bị", "Chọn sản phẩm, tạo fanpage, tài khoản doanh nghiệp, cài đặt ban đầu"],
      ["Lập kế hoạch", "Đặt mục tiêu tài chính, ngân sách và chỉ số cần đạt trước khi chi tiền"],
      ["Tài khoản quảng cáo", "Hiểu luật của Facebook, sắp xếp và quản lý tài khoản"],
      ["Bài quảng cáo", "Viết nội dung, làm ảnh bìa và chuẩn bị phần bình luận"],
      ["Lên chiến dịch", "Thực hành quảng cáo tin nhắn, livestream và chuyển đổi; chọn đối tượng"],
      ["Tối ưu và tăng ngân sách", "Đọc chỉ số, tối ưu, quảng cáo lại cho người đã quan tâm, tăng tiền"],
      ["Chốt đơn", "Hiểu nhu cầu khách, kịch bản tư vấn, xử lý lời từ chối"],
      ["Cập nhật và AI", "Các bài bổ sung sau, cài Claude Code và nối AI với tài khoản quảng cáo"],
    ],
    compare: {
      head: ["", "Học qua video", "Lớp có lịch cố định", "Kèm riêng"],
      rows: [
        ["Giờ học", "Tự chọn", "Theo lịch lớp", "Hẹn với người dạy"],
        ["Xem lại bài", "Xem lại nhiều lần trong thời hạn", "Tùy lớp có ghi hình không", "Tùy thỏa thuận"],
        ["Được sửa bài", "Hỏi trong nhóm hỗ trợ", "Hỏi trong buổi học", "Sửa trên tài khoản của mình"],
        ["Hợp với", "Người bận, tự học được", "Người cần lịch để theo", "Người đang chạy và vướng việc cụ thể"],
      ],
      note: "Khóa này thuộc cột đầu tiên. Trước khi mua, anh/chị học thử vài bài để xem cách dạy có hợp với mình không.",
    },
    faq: [
      ["Khóa học quảng cáo Facebook này giá bao nhiêu?", "Học phí là {gia}, trả một lần, học trong {han}. Tiền chạy quảng cáo trả cho Facebook không nằm trong học phí."],
      ["Người mới chưa biết gì có học được không?", "Được. Chương đầu hướng dẫn từ thuật ngữ, tạo fanpage, tạo tài khoản quảng cáo đến cài đặt ban đầu. Anh/chị học theo thứ tự rồi hãy lên chiến dịch."],
      ["Học bao lâu thì xong?", "Phần video dài hơn {gio} giờ. Nếu mỗi ngày học một giờ, anh/chị xem hết trong khoảng 10 ngày. Phần thực hành tùy vào sản phẩm và ngân sách của mình."],
      ["Cần bao nhiêu tiền để chạy thử khi học?", "Không có một con số chung cho mọi shop. Khóa có bài riêng về mục tiêu tài chính, lập ngân sách và đặt chỉ số cần đạt. Anh/chị nên học phần này trước khi nạp tiền."],
      ["Học xong có chắc ra đơn không?", "Không ai hứa trước được điều đó. Kết quả còn tùy sản phẩm, giá, nội dung và cách tư vấn. Khóa học giúp anh/chị biết đọc số để thấy đang vướng ở khâu nào."],
      ["Vướng lúc làm thì hỏi ở đâu?", "Anh/chị hỏi trong nhóm Zalo dành cho học viên, hoặc nhắn Zalo 0869 126 363."],
      ["Thanh toán xong bao lâu thì vào học được?", "Anh/chị chuyển khoản qua mã QR đúng nội dung, hệ thống tự mở khóa học và gửi email hướng dẫn vào học."],
    ],
  },
};

/** Thay {bai}, {gio}… bằng số thật của khóa */
export function fillSeo<T>(seo: T, v: Record<string, string>): T {
  return JSON.parse(JSON.stringify(seo), (_, x) => (typeof x === "string" ? x.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m) : x));
}
