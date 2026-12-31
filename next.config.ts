import type { NextConfig } from "next";

// Khóa học bên Edubit nằm ngay dưới tên miền gốc (lebatung.vn/<slug>) -> chuyển 301 sang /khoa-hoc/<slug>
// để giữ thứ hạng Google và link cũ đã chia sẻ.
const EDUBIT_COURSES = [
  "ung-dung-ai-trong-quang-cao",
  "facebook-power-system",
  "facebook-ads-chuyen-sau-tu-a-z",
  "youtube-marketing",
  "facebook-ads-co-ban-den-nang-cao",
];

// Link học viên lưu từ thời Edubit (/course/26426, /my-courses...) -> khu học (chưa đăng nhập thì proxy hỏi đăng nhập)
const OLD_LEARN_PATHS = ["/course/:path*", "/video/:path*", "/my-courses"];
const OLD_LOGIN_PATHS = ["/login", "/dang-nhap", "/id/:path*", "/reset-password", "/expired.html"];
// Khóa đang ẩn nhưng blog + link cũ vẫn trỏ tới. Mở bán lại khóa nào thì xóa dòng đó.
const HIDDEN_COURSES: Record<string, string> = {
  "facebook-ads-co-ban-den-nang-cao": "/l/ads99a",
  "facebook-ads-can-ban-cho-nguoi-moi": "/#khoa-hoc",
  "facebook-power-system": "/#khoa-hoc",
  "ung-dung-ai-trong-quang-cao": "/#khoa-hoc",
  "ai-marketing-mastery": "/#khoa-hoc",
  "toi-uu-quang-cao-facebook": "/#khoa-hoc",
};
const CHUYEN_SAU = "/khoa-hoc/facebook-ads-chuyen-sau-tu-a-z";

const nextConfig: NextConfig = {
  // Tải ảnh bài đăng đa kênh qua Server Action (Netlify giới hạn ~6MB/lượt gửi)
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  async redirects() {
    return [
      ...EDUBIT_COURSES.map((slug) => ({ source: `/${slug}`, destination: `/khoa-hoc/${slug}`, permanent: true })),
      { source: "/courses", destination: "/#khoa-hoc", permanent: true },
      { source: "/category/:cat", destination: "/blog", permanent: true },
      { source: "/activated", destination: "/hoc/kich-hoat", permanent: true },
      { source: "/signin", destination: "/hoc/dang-nhap", permanent: true },
      { source: "/signup", destination: "/hoc/dang-ky", permanent: true },
      { source: "/cart", destination: "/#khoa-hoc", permanent: false },
      ...OLD_LEARN_PATHS.map((source) => ({ source, destination: "/hoc", permanent: false })),
      ...OLD_LOGIN_PATHS.map((source) => ({ source, destination: "/hoc/dang-nhap", permanent: false })),
      { source: "/dang-ky", destination: "/hoc/dang-ky", permanent: false },
      ...Object.entries(HIDDEN_COURSES).map(([slug, destination]) => ({ source: `/khoa-hoc/${slug}`, destination, permanent: false })),
      ...["/ai-marketing-mastery", "/toi-uu-quang-cao-facebook", "/facebook-ads-can-ban-cho-nguoi-moi", "/facebook-ads-cam-tay-chi-viec", "/khoa-hoc"].map((source) => ({ source, destination: "/#khoa-hoc", permanent: false })),
      ...["/facebook-ads-chuyen-sau", "/zoom-facebook-ads-chuyen-sau-2026"].map((source) => ({ source, destination: CHUYEN_SAU, permanent: false })),
    ];
  },
};

export default nextConfig;
