import Link from "next/link";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { LandingOffer, SlotState } from "@/lib/slots";
import { ExitPopup } from "@/components/landing/exit-popup";
import { formatVND } from "@/lib/utils";
import { answerOto } from "./actions";
import { HoldTimer, OtoButtons, ScrollTop } from "./hold-client";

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

/** Giá mua lẻ từng khóa: giá niêm yết và giá đang giảm */
const SINGLE: Record<string, { list: number; sale: number }> = {
  "facebook-ads-chuyen-sau-tu-a-z": { list: 2_868_000, sale: 999_000 },
  "ai-business-mastery": { list: 2_868_000, sale: 999_000 },
};

/** Lời mời combo, hiện 1 lần ngay sau khi giữ chỗ */
export async function OtoPanel({ orderId, baseTitle, baseAmount, offer, seconds }: { orderId: string; baseTitle: string; baseAmount: number; offer: LandingOffer; seconds: number }) {
  const db = createAdminSupabase();
  const { data: courses } = await db.from("courses").select("id, slug, title, subtitle, lessons(count)").in("id", offer.oto_course_ids);
  const list = offer.oto_course_ids.flatMap((id) => (courses ?? []).filter((c) => c.id === id));
  const price = offer.oto_price_vnd ?? 0;
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-zinc-200 bg-white p-5 text-[#14213d] shadow-xl sm:p-8">
      <ScrollTop screen="moi-combo" />
      {/* Bong bóng chat che giá trên điện thoại */}
      <style>{"[data-chat-buttons]{display:none}"}</style>
      <h1 className="text-2xl leading-tight font-bold text-balance sm:text-3xl">Học thêm phần chuyên sâu và AI, chỉ {formatVND(price)} cho cả hai khóa</h1>
      <p className="mt-3 leading-relaxed text-zinc-700">
        Lời mời này chỉ hiện một lần, ngay lúc này. Anh/chị bỏ qua hoặc hết giờ giữ chỗ thì mỗi khóa trở về giá mua lẻ.
      </p>
      <ul className="mt-5 divide-y divide-zinc-200 border-y border-zinc-200">
        {list.map((c) => {
          const n = (c.lessons as unknown as { count: number }[] | null)?.[0]?.count ?? 0;
          return (
            <li key={c.id} className="py-4">
              <p className="text-lg font-bold">{c.title}{n > 0 && <span className="ml-2 text-sm font-medium text-zinc-600">{n} bài</span>}</p>
              <p className="mt-0.5 text-zinc-700">{PITCH[c.slug] ?? c.subtitle}</p>
              {SINGLE[c.slug] && (
                <p className="mt-2 tabular-nums">
                  <span className="text-zinc-700">Mua lẻ </span>
                  <s className="mx-1 text-zinc-500">{formatVND(SINGLE[c.slug].list)}</s>
                  <b>{formatVND(SINGLE[c.slug].sale)}</b>
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-5 rounded-xl bg-[#ffd23f] px-4 py-3 text-center">
        <p className="font-semibold">Mua kèm ngay chỉ còn</p>
        <p className="text-3xl leading-tight font-bold tabular-nums text-[#b42318]">{formatVND(price)}<span className="text-xl text-[#14213d]"> / {list.length} khóa</span></p>
      </div>
      <dl className="mt-5 space-y-1.5">
        <div className="flex justify-between gap-4"><dt>{baseTitle}</dt><dd className="shrink-0 tabular-nums">{formatVND(baseAmount)}</dd></div>
        <div className="flex justify-between gap-4">
          <dt>Mua kèm {list.length} khóa</dt>
          <dd className="shrink-0 tabular-nums">{offer.oto_compare_vnd && <s className="mr-2 text-zinc-500">{formatVND(offer.oto_compare_vnd)}</s>}<b className="text-[#d92d20]">{formatVND(price)}</b></dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-zinc-200 pt-2 text-lg font-bold"><dt>Tổng nếu mua kèm</dt><dd className="shrink-0 tabular-nums">{formatVND(baseAmount + price)}</dd></div>
      </dl>
      <form action={answerOto}>
        <input type="hidden" name="order_id" value={orderId} />
        <OtoButtons />
      </form>
      <ExitPopup id={`combo-${orderId}`} idleSeconds={30} stayText="Xem Lại Ưu Đãi" title={<>Ưu đãi {formatVND(price)} cho {list.length} khóa chỉ có một lần</>}>
        <p>Nếu thoát ra và để hết giờ giữ chỗ, anh/chị sẽ không còn được hưởng ưu đãi này. Mỗi khóa trở về giá mua lẻ.</p>
        <p>Thời gian còn lại: <span className="text-xl text-[#d92d20]"><HoldTimer seconds={seconds} /></span></p>
      </ExitPopup>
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
