import Link from "next/link";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { LandingOffer, SlotState } from "@/lib/slots";
import { formatVND } from "@/lib/utils";
import { splitVat, vatApplies } from "@/lib/vat";
import { HoldTimer, OtoAnswer, ScrollTop, type OtoOption } from "./hold-client";

export function HoldBar({ seconds, slots }: { seconds: number; slots: SlotState | null }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 rounded-xl bg-[#14213d] px-5 py-4 text-white">
      <p>
        <b>Đã khóa 1 chỗ cho anh/chị.</b>
        {slots && <span className="text-white/75"> Còn {slots.remaining}/{slots.total} chỗ.</span>}
      </p>
      <p className="text-white/85">Thanh toán trong <span className="ml-1 text-2xl text-[#ffd23f]"><HoldTimer seconds={seconds} /></span></p>
    </div>
  );
}

/** Câu giới thiệu ngắn trong lời mời (mô tả khóa trong DB viết cho trang riêng, không hợp chỗ này) */
const PITCH: Record<string, string> = {
  "facebook-ads-chuyen-sau-tu-a-z": "Đi tiếp sau khóa cơ bản: tính KPI, tối ưu từng chỉ số, tăng ngân sách và chốt đơn.",
  "ai-business-mastery": "Dùng AI làm nội dung, ảnh, video, theo dõi quảng cáo và chăm sóc khách. Không cần biết code.",
};

/** Giá gạch của từng khóa trong lời mời */
const LIST_PRICE: Record<string, number> = {
  "facebook-ads-chuyen-sau-tu-a-z": 2_868_000,
  "ai-business-mastery": 3_868_000,
};

/** Lời mời mua thêm, hiện 1 lần ngay sau khi giữ chỗ: chọn từng khóa hoặc cả hai, cùng một giá */
export async function OtoPanel({ orderId, baseTitle, baseAmount, offer, seconds, createdAt }: { orderId: string; baseTitle: string; baseAmount: number; offer: LandingOffer; seconds: number; createdAt: string }) {
  const db = createAdminSupabase();
  const { data: courses } = await db.from("courses").select("id, slug, title, subtitle, price_vnd").in("id", offer.oto_course_ids);
  const list = offer.oto_course_ids.flatMap((id) => (courses ?? []).filter((c) => c.id === id));
  const price = offer.oto_price_vnd ?? 0;
  const options: OtoOption[] = list.map((c) => ({ ids: [c.id], title: c.title, note: PITCH[c.slug] ?? c.subtitle ?? "", list: LIST_PRICE[c.slug] ?? c.price_vnd }));
  if (list.length > 1) {
    options.push({ ids: list.map((c) => c.id), title: `Cả ${list.length} khóa: Chuyên Sâu và AI`, note: "Học quảng cáo chuyên sâu, đồng thời dùng AI làm nội dung và chăm sóc khách.", list: offer.oto_compare_vnd ?? price * list.length, best: true });
  }
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-zinc-200 bg-white p-5 text-[#14213d] shadow-xl sm:p-8">
      <ScrollTop screen="moi-combo" />
      {/* Bong bóng chat che giá trên điện thoại */}
      <style>{"[data-chat-buttons]{display:none}"}</style>
      <h1 className="text-2xl leading-tight font-bold text-balance sm:text-3xl">Học thêm Chuyên Sâu và AI, chỉ {formatVND(price)}</h1>
      <p className="mt-3 leading-relaxed text-zinc-700">Lời mời này chỉ hiện một lần, ngay lúc này. Anh/chị bỏ qua hoặc hết giờ giữ chỗ thì ưu đãi không hiện lại.</p>
      <OtoAnswer orderId={orderId} options={options} price={price} baseTitle={baseTitle} baseAmount={splitVat(baseAmount, createdAt)?.net ?? baseAmount} vat={vatApplies(createdAt)} seconds={seconds} />
    </section>
  );
}

export function HoldExpired({ code, backHref }: { code: string; backHref: string }) {
  return (
    <div className="mx-auto max-w-lg text-center">
      <ScrollTop screen="het-gio" />
      <h1 className="text-2xl font-bold">Đã hết 10 phút giữ chỗ</h1>
      <p className="text-muted-foreground mt-3 leading-relaxed">Chỗ của anh/chị đã mở lại cho người khác. Nếu trang vẫn còn chỗ, anh/chị có thể đăng ký lại.</p>
      <Link href={backHref} className="mt-6 inline-flex h-14 items-center rounded-lg bg-[#d92d20] px-8 text-lg font-bold text-white hover:bg-[#b42318]">Xem Số Chỗ Còn Lại</Link>
      <p className="text-muted-foreground mt-6 text-sm">Đã chuyển khoản rồi? Giữ nguyên trang này để chờ xác nhận, hoặc nhắn Zalo 0869.12.6363 kèm mã đơn <b>{code}</b>.</p>
    </div>
  );
}
