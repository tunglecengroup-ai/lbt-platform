"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { TrackItem } from "@/lib/track";
import { LandingCheckoutForm } from "@/components/landing/landing-client";
import { openPopup, Popup, useExitIntent } from "@/components/landing/exit-popup";

type Slots = { total: number; sold: number; held: number; remaining: number };
const SlotContext = createContext<Slots | null>(null);

/** Đọc số suất thật từ máy chủ, cập nhật mỗi 10 giây (chỉ khi khách đang mở trang) */
export function SlotProvider({ landingId, children }: { landingId: string; children: React.ReactNode }) {
  const [slots, setSlots] = useState<Slots | null>(null);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/l/slots?id=${landingId}`, { cache: "no-store" });
        if (res.ok && alive) setSlots(await res.json());
      } catch {
        // mạng chập chờn -> giữ số cũ, lượt sau đọc lại
      }
    };
    load();
    const t = setInterval(load, 10_000);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", load);
    };
  }, [landingId]);
  return <SlotContext.Provider value={slots}>{children}</SlotContext.Provider>;
}

export function SlotCount() {
  const s = useContext(SlotContext);
  if (!s) return null;
  return <span className="tabular-nums"> cho {s.total} người · còn {s.remaining}/{s.total} chỗ</span>;
}

/** Nút nổi trên điện thoại, tự ẩn khi khách đang nhìn thấy form */
export function StickyHold() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const form = document.getElementById("dang-ky");
    if (!form) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting));
    io.observe(form);
    return () => io.disconnect();
  }, []);
  if (!show) return null;
  return (
    <a href="#dang-ky" className="fixed inset-x-3 bottom-3 z-40 flex h-14 items-center justify-center rounded-lg bg-[#d92d20] text-lg font-bold text-white shadow-2xl md:hidden">
      Giữ Chỗ Ngay
    </a>
  );
}

/** Popup khi khách có ý định thoát trang đăng ký. Chỉ có khi còn chỗ thật; số chỗ đọc từ máy chủ. */
export function SlotExitPopup({ price, after }: { price: string; after: string | null }) {
  const s = useContext(SlotContext);
  const ref = useRef<HTMLDialogElement>(null);
  useExitIntent("ads99a", () => openPopup(ref));
  if (!s || s.remaining === 0) return null;
  const goToForm = () => {
    ref.current?.close();
    document.getElementById("dang-ky")?.scrollIntoView();
    document.querySelector<HTMLInputElement>("#dang-ky input[name=name]")?.focus({ preventScroll: true });
  };
  return (
    <Popup ref={ref} id="ads99a" title={<>Còn {s.remaining}/{s.total} chỗ giá {price}</>}>
      <div className="mt-3 space-y-3 leading-relaxed text-zinc-700">
        <p>Anh/chị chưa giữ chỗ. Nếu thoát ra bây giờ, chỗ này có thể thuộc về người khác.</p>
        <p>
          Đủ {s.total} người là ưu đãi đóng, anh/chị sẽ không còn được hưởng giá này{after && <> và học phí về <b className="text-[#14213d]">{after}</b></>}.
        </p>
      </div>
      <button type="button" onClick={goToForm} className="mt-6 h-14 w-full cursor-pointer rounded-lg bg-[#d92d20] text-lg font-bold text-white transition hover:bg-[#b42318]">Giữ Chỗ Ngay</button>
    </Popup>
  );
}

/** Mỗi suất một ô ghế: đã bán, đang có người giữ, còn trống */
function Seats({ slots }: { slots: Slots | null }) {
  const total = slots?.total ?? 18;
  return (
    <div
      role="img"
      aria-label={slots ? `Còn ${slots.remaining} trên ${total} chỗ, ${slots.held} chỗ đang có người giữ` : "Đang tải số chỗ"}
      className="grid grid-cols-9 gap-1.5"
    >
      {Array.from({ length: total }, (_, i) => {
        const kind = !slots ? "load" : i < slots.sold ? "sold" : i < slots.sold + slots.held ? "held" : "free";
        const cls = {
          load: "bg-zinc-200",
          sold: "bg-[#14213d] text-white/60",
          held: "bg-[repeating-linear-gradient(135deg,#ffd23f_0_5px,#ffe58a_5px_10px)] text-[#14213d]",
          free: "border-2 border-[#d92d20] bg-white text-[#d92d20]",
        }[kind];
        return (
          <span key={i} className={`flex h-11 items-center justify-center rounded-t-lg rounded-b-sm text-sm font-bold tabular-nums ${cls}`}>
            {i + 1}
          </span>
        );
      })}
    </div>
  );
}

export function SlotTicket({ landingId, item, preview, price, note, after }: { landingId: string; item: TrackItem; preview?: boolean; price: string; note?: string; after: string | null }) {
  const slots = useContext(SlotContext);
  const soldOut = !!slots && slots.sold >= slots.total;
  const allHeld = !!slots && !soldOut && slots.remaining === 0;
  return (
    <div id="dang-ky" className="scroll-mt-16 rounded-2xl bg-white p-5 text-[#14213d] shadow-[0_24px_60px_-20px_rgba(0,0,0,.55)] sm:p-7">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-zinc-600">Học phí{slots && ` cho ${slots.total} người`}</p>
          <p className="text-[2.6rem] leading-none font-bold tracking-tight text-[#d92d20] tabular-nums sm:text-5xl">{price}</p>
          {note && <p className="mt-1.5 text-sm text-zinc-700">{note}</p>}
        </div>
        {after && (
          <p className="pb-1 text-right text-sm text-zinc-600">
            Đủ {slots?.total ?? "số"} người
            <br />
            về giá <b className="text-[#14213d] tabular-nums">{after}</b>
          </p>
        )}
      </div>

      <div className="mt-5">
        <Seats slots={slots} />
        <p className="mt-2.5 text-sm" aria-live="polite">
          {!slots ? (
            <span className="text-zinc-600">Đang xem số chỗ còn lại…</span>
          ) : (
            <>
              <b className="text-base tabular-nums">Còn {slots.remaining}/{slots.total} chỗ</b>
              {slots.held > 0 && <span className="text-zinc-600"> · {slots.held} chỗ đang có người giữ</span>}
            </>
          )}
        </p>
      </div>

      <div className="mt-5 border-t border-dashed border-zinc-300 pt-5">
        {soldOut ? (
          <p className="rounded-lg bg-zinc-100 px-4 py-4 text-center font-medium">Đã đủ {slots.total} người, ưu đãi này đã đóng.</p>
        ) : allHeld ? (
          <p className="rounded-lg bg-amber-50 px-4 py-4 text-center text-sm">
            <b className="block text-base">Tất cả chỗ còn lại đang có người giữ</b>
            Chỗ nào quá 10 phút chưa thanh toán sẽ mở lại ngay tại đây.
          </p>
        ) : (
          <LandingCheckoutForm
            landingId={landingId}
            buttonText="Giữ Chỗ Ngay"
            pendingText="Đang khóa chỗ…"
            note="Bấm xong hệ thống khóa 1 chỗ cho anh/chị trong 10 phút để thanh toán. Quá 10 phút, chỗ được nhường cho người khác."
            item={item}
            preview={preview}
            disabled={!slots}
            consent
          />
        )}
      </div>
    </div>
  );
}
