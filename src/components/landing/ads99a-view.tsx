import type { LandingCtx } from "@/components/landing/landing-view";
import { SlotCount, SlotExitPopup, SlotProvider, SlotTicket, StickyHold } from "@/components/landing/slot-client";
import { TikTokPixel } from "@/components/analytics";
import { formatVND } from "@/lib/utils";
import { vatNote } from "@/lib/vat";

/** Trang khóa mồi 99K có giữ chỗ (hoc.lebatung.com/l/ads99a). Giá + số suất lấy từ DB. */

const PAINS = [
  ["Chạy không ra đơn", "Tiền quảng cáo trừ đều mỗi ngày mà đơn không về, không biết sai ở bài viết, tệp khách hay cách cài đặt."],
  ["Hay chết tài khoản quảng cáo", "Đang chạy thì tài khoản bị hạn chế, phải dừng hết rồi làm lại từ đầu."],
  ["Chạy ra toàn khách rác", "Tin nhắn có mà hỏi rồi im, số điện thoại gọi không nghe, tốn công trực mà không chốt được."],
  ["Gặp khó không biết hỏi ai", "Tự mò trên mạng, mỗi nơi chỉ một kiểu, kẹt một lỗi nhỏ mà mất cả tuần."],
];

const PARTS = [
  ["Nền tảng", "Thuật ngữ, các cấp độ chạy quảng cáo, tạo fanpage, viết bài quảng cáo kèm ví dụ, chọn mục tiêu chiến dịch."],
  ["Lên chiến dịch", "Cài chiến dịch trên tài khoản cá nhân và tài khoản doanh nghiệp, chọn đối tượng, công thức chạy gồm 2 phần."],
  ["Đọc số và tăng ngân sách", "Đọc từng chỉ số, cách tăng ngân sách, xử lý khi tài khoản bị hạn chế, 3 bài tạo tệp đối tượng tùy chỉnh."],
  ["Quảng cáo chuyển đổi", "Làm trang bán hàng, gắn tên miền, cài pixel, các bước lên chiến dịch chuyển đổi."],
  ["Quảng cáo livestream", "Chuẩn bị, cài đặt và chạy quảng cáo cho buổi livestream bán hàng."],
  ["Nhóm Zalo hỗ trợ", "Kẹt ở bước nào, anh/chị chụp màn hình gửi vào nhóm học viên để hỏi."],
];

const STEPS = [
  ["Điền thông tin", "Họ tên, số điện thoại và email dùng để vào học."],
  ["Giữ chỗ 10 phút", "Hệ thống khóa 1 chỗ và hiện đồng hồ đếm ngược."],
  ["Quét mã QR", "Tiền về là khóa học tự mở theo email của anh/chị."],
];

const FAQS = [
  ["Chưa biết gì về quảng cáo có học được không?", "Được. Khóa bắt đầu từ thuật ngữ và tạo fanpage. Anh/chị học theo thứ tự, vừa xem vừa làm trên tài khoản của mình."],
  ["Quá 10 phút chưa kịp thanh toán thì sao?", "Chỗ đang giữ sẽ mở lại cho người khác. Nếu trang vẫn còn chỗ, anh/chị đăng ký lại được."],
  ["Tôi đã chuyển khoản mà hết giờ thì sao?", "Còn chỗ thì hệ thống vẫn mở khóa. Nếu đã đủ người, anh/chị nhắn Zalo 0869.12.6363 để được hỗ trợ."],
  ["Vướng lúc làm thì hỏi ở đâu?", "Hỏi trong nhóm Zalo hỗ trợ dành cho học viên. Nhóm đi kèm khóa học, không thu thêm phí."],
  ["Học trong bao lâu?", "Học online qua video, xem lại trong 12 tháng kể từ ngày mở khóa."],
  ["Học xong có chắc ra đơn không?", "Không ai hứa chắc được. Kết quả còn tùy sản phẩm, giá, bài viết và ngân sách. Khóa này giúp anh/chị biết cách làm và biết đọc số để sửa."],
];

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6";
const h2 = "text-2xl font-bold tracking-tight text-balance sm:text-4xl";

export function Ads99aView({ ctx }: { ctx: LandingCtx }) {
  const cta = (
    <a href="#dang-ky" className="inline-flex h-14 items-center justify-center rounded-lg bg-[#d92d20] px-8 text-lg font-bold text-white transition hover:bg-[#b42318] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#ffd23f]">
      Giữ Chỗ Ngay
    </a>
  );
  return (
    <SlotProvider landingId={ctx.landingId}>
      {!ctx.preview && <TikTokPixel />}
      <div className="text-[#14213d]">
        <p className="bg-[#ffd23f] px-4 py-2.5 text-center text-sm font-bold">
          Học phí {formatVND(ctx.price)}
          {vatNote(ctx.price) && <> ({vatNote(ctx.price).replace("Chưa", "chưa")})</>}
          <SlotCount />
        </p>

        <section className="bg-[#14213d] text-white">
          <div className={`${wrap} grid gap-8 pt-9 pb-10 lg:grid-cols-[1fr_440px] lg:gap-14 lg:pt-16 lg:pb-16`}>
            <div className="flex flex-col">
              <h1 className="text-[2.05rem] leading-[1.15] font-bold tracking-tight text-balance sm:text-5xl lg:text-[3.4rem]">
                Tự chạy quảng cáo Facebook hiệu quả từ cơ bản đến nâng cao
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">
                Công thức lên chiến dịch, đọc chỉ số và tăng ngân sách của Lê Bá Tùng. Hơn 40 bài video, học theo từng bước và làm luôn trên tài khoản của anh/chị.
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/lbt-hero.webp" alt="Lê Bá Tùng cầm máy tính mở trình quản lý quảng cáo" width={964} height={900} className="mt-auto -mb-16 hidden w-[430px] self-center pt-8 lg:block" />
            </div>
            <div className="self-start">
              <SlotTicket landingId={ctx.landingId} item={ctx.item} preview={ctx.preview} price={formatVND(ctx.price)} note={vatNote(ctx.price)} after={ctx.compare ? formatVND(ctx.compare) : null} />
            </div>
          </div>
        </section>

        <section className="bg-[#eef2f8] py-12 sm:py-16">
          <ol className={`${wrap} grid gap-6 md:grid-cols-3 md:gap-10`}>
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-t-lg rounded-b-sm bg-[#14213d] font-bold text-[#ffd23f]">{i + 1}</span>
                <div>
                  <h3 className="text-lg font-bold">{t}</h3>
                  <p className="mt-1 leading-relaxed text-[#14213d]/75">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-white py-14 sm:py-20">
          <div className={`${wrap} grid gap-8 lg:grid-cols-[380px_1fr] lg:gap-16`}>
            <h2 className={h2}>Anh/chị có đang gặp cảnh này?</h2>
            <dl className="divide-y divide-zinc-200 border-y border-zinc-200">
              {PAINS.map(([t, d]) => (
                <div key={t} className="py-5">
                  <dt className="text-lg font-bold sm:text-xl">{t}</dt>
                  <dd className="mt-1 leading-relaxed text-[#14213d]/75">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="bg-[#eef2f8] py-14 sm:py-20">
          <div className={wrap}>
            <h2 className={h2}>Trong khóa có gì</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {PARTS.map(([t, d]) => (
                <article key={t} className={`rounded-xl p-6 ${t === "Nhóm Zalo hỗ trợ" ? "bg-[#14213d] text-white" : "bg-white"}`}>
                  <h3 className="text-xl font-bold">{t}</h3>
                  <p className="mt-2 leading-relaxed opacity-80">{d}</p>
                </article>
              ))}
            </div>
            <div className="mt-9 text-center">{cta}</div>
          </div>
        </section>

        <section className="bg-white py-14 sm:py-20">
          <div className={`${wrap} grid items-center gap-8 lg:grid-cols-2 lg:gap-16`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/lbt-about.webp" alt="Lê Bá Tùng" loading="lazy" className="mx-auto max-h-[420px] w-auto rounded-xl object-contain" />
            <div>
              <h2 className={h2}>Người hướng dẫn: Lê Bá Tùng</h2>
              <p className="mt-4 text-lg leading-relaxed text-[#14213d]/80">
                10 năm trực tiếp chạy quảng cáo và làm marketing online. Tùng chia sẻ lại những gì đã làm, kể cả chỗ từng sai, để anh/chị đỡ phải tự mò.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-[#eef2f8] py-14 sm:py-20">
          <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
            <h2 className={h2}>Câu hỏi thường gặp</h2>
            <div className="mt-6 divide-y divide-zinc-300 border-y border-zinc-300">
              {FAQS.map(([q, a]) => (
                <details key={q} className="group py-1">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {q}
                    <span aria-hidden className="text-2xl font-normal text-[#d92d20] transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="pb-5 leading-relaxed text-[#14213d]/80">{a}</p>
                </details>
              ))}
            </div>
            <div className="mt-9 text-center">{cta}</div>
          </div>
        </section>
      </div>
      <StickyHold />
      <SlotExitPopup price={formatVND(ctx.price)} after={ctx.compare ? formatVND(ctx.compare) : null} />
    </SlotProvider>
  );
}
