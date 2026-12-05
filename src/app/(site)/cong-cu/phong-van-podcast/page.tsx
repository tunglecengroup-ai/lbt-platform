import { JsonLd } from "@/components/json-ld";
import { PhongVanTool } from "@/components/tools/phong-van-tool";
import { siteUrl } from "@/lib/site";

export const metadata = {
  title: "Công cụ tạo video phỏng vấn podcast bằng AI (Google Flow) | Học viện Lê Bá Tùng",
  description:
    "Dán kịch bản hỏi đáp, công cụ tự chia cảnh, viết câu lệnh Google Flow cho từng cảnh MC và chuyên gia, tính số giây và tín dụng, cảnh báo từ dễ bị chặn. Miễn phí, chạy ngay trên trình duyệt.",
  alternates: { canonical: "/cong-cu/phong-van-podcast" },
};

const buoc = [
  { t: "Tạo 2 nhân vật trên Flow", d: "Vào mục Nhân vật của Google Flow, tạo người hỏi và chuyên gia (ảnh mặt + giọng). Đặt đúng tên bạn nhập trong công cụ." },
  { t: "Dán kịch bản, bấm Tạo câu lệnh", d: "Kiểm tra kiểu cảnh (hỏi, giải thích, chốt nhìn ống kính…) và sửa những dòng báo đỏ." },
  { t: "Tạo từng cảnh trên Flow", d: "Chế độ Thành phần, Omni 1.2 Flash, 360p, 9:16. Chỉnh Độ dài đúng số giây, gõ @ + tên nhân vật, dán câu lệnh, bấm tạo." },
  { t: "Ghép cảnh và xuất video", d: "Dùng Scene của Flow: bấm + sau clip cuối, chọn Thêm đoạn video theo đúng thứ tự, rồi tải về. Thêm phụ đề ở phần mềm dựng." },
];

const faqs = [
  { q: "Công cụ này có tự tạo video không?", a: "Không. Công cụ viết sẵn câu lệnh cho từng cảnh và tính tín dụng. Bạn dán câu lệnh vào Google Flow bằng tài khoản của mình để tạo video." },
  { q: "Một video tốn bao nhiêu tín dụng Flow?", a: "Omni 1.2 Flash 360p tốn khoảng 1 tín dụng mỗi giây. Video hỏi đáp 7 cảnh khoảng 55 tín dụng, video bán khóa 20 cảnh khoảng 160 tín dụng." },
  { q: "Vì sao phải viết số bằng chữ và bỏ tên nền tảng?", a: "Giọng AI đọc chữ số dễ sai, còn tên thương hiệu như Facebook, TikTok khiến Flow từ chối tạo cảnh vì nghi nội dung người nổi tiếng." },
];

export default function PhongVanPodcastPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 md:px-6 md:py-14">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "SoftwareApplication",
              name: "Công cụ tạo video phỏng vấn podcast AI",
              applicationCategory: "MultimediaApplication",
              operatingSystem: "Web",
              offers: { "@type": "Offer", price: 0, priceCurrency: "VND" },
              url: `${siteUrl}/cong-cu/phong-van-podcast`,
              inLanguage: "vi-VN",
            },
            {
              "@type": "FAQPage",
              mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ],
        }}
      />
      <p className="text-primary text-sm font-semibold">Công cụ miễn phí</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Tạo video phỏng vấn podcast bằng AI</h1>
      <p className="text-muted-foreground mt-3 max-w-2xl">
        Dán kịch bản hỏi đáp giữa MC và chuyên gia. Công cụ chia cảnh, viết câu lệnh Google Flow cho từng cảnh, tính số giây
        và tín dụng, báo trước chữ dễ bị chặn. Đây là quy trình tôi đang dùng để làm video bán khóa học.
      </p>

      <ol className="mt-8 grid gap-3 sm:grid-cols-2">
        {buoc.map((b, i) => (
          <li key={b.t} className="bg-card rounded-xl border p-4 shadow-sm">
            <p className="text-sm font-semibold">
              <span className="text-primary mr-1.5">{i + 1}.</span>
              {b.t}
            </p>
            <p className="text-muted-foreground mt-1 text-sm">{b.d}</p>
          </li>
        ))}
      </ol>

      <div className="mt-10">
        <PhongVanTool />
      </div>

      <section className="mt-14">
        <h2 className="text-xl font-semibold">Câu hỏi thường gặp</h2>
        <div className="mt-4 space-y-4">
          {faqs.map((f) => (
            <div key={f.q}>
              <h3 className="font-medium">{f.q}</h3>
              <p className="text-muted-foreground mt-1 text-sm">{f.a}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
