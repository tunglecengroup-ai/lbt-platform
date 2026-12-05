import { permanentRedirect } from "next/navigation";

// Trang cũ (chỉ mẫu phỏng vấn) -> công cụ nhiều mẫu
export default function PhongVanPodcastPage() {
  permanentRedirect("/cong-cu/video-ai?mau=phong-van");
}
