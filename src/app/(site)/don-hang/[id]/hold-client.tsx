"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { openPopup, Popup, useExitIntent } from "@/components/landing/exit-popup";
import { answerOto } from "./actions";

/** Đồng hồ giữ chỗ. Số giây do máy chủ tính; về 0 thì tải lại trang để hiện màn hết hạn. */
export function HoldTimer({ seconds }: { seconds: number }) {
  const router = useRouter();
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    let done = false;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0 && !done) {
        done = true;
        clearInterval(t);
        setTimeout(() => router.refresh(), 800);
      }
    }, 500);
    return () => clearInterval(t);
  }, [seconds, router]);
  return (
    <span role="timer" className="font-bold tabular-nums">
      {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
    </span>
  );
}

/** Đổi màn (lời mời -> mã QR -> hết giờ) trên cùng địa chỉ thì cuộn về đầu để khách thấy đồng hồ */
export function ScrollTop({ screen }: { screen: string }) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);
  return null;
}

function OtoButtons({ noText, onNo }: { noText: string; onNo?: () => void }) {
  const { pending } = useFormStatus();
  return (
    <div className="mt-6 space-y-2">
      <button name="answer" value="yes" disabled={pending} className="h-14 w-full cursor-pointer rounded-lg bg-[#d92d20] text-lg font-bold text-white transition hover:bg-[#b42318] disabled:opacity-60">
        Thêm Combo Vào Đơn
      </button>
      <button
        name="answer"
        value="no"
        disabled={pending}
        onClick={onNo && ((e) => { e.preventDefault(); onNo(); })}
        className="min-h-12 w-full cursor-pointer rounded-lg text-base font-medium text-zinc-700 underline underline-offset-4 hover:bg-zinc-100 disabled:opacity-60"
      >
        {noText}
      </button>
    </div>
  );
}

/**
 * Hai nút trả lời lời mời combo + popup hỏi lại. Popup hiện khi khách bấm không mua thêm,
 * hoặc khi khách có ý định thoát trang. Bấm từ chối trong popup mới ghi nhận là bỏ ưu đãi.
 */
export function OtoAnswer({ orderId, price, count, seconds }: { orderId: string; price: string; count: number; seconds: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const ask = () => openPopup(ref);
  useExitIntent(`combo-${orderId}`, ask);
  const id = <input type="hidden" name="order_id" value={orderId} />;
  return (
    <>
      <form action={answerOto}>
        {id}
        <OtoButtons noText="Không, chỉ học khóa cơ bản" onNo={ask} />
      </form>
      <Popup ref={ref} id="combo" title="Anh/chị có thật sự muốn bỏ ưu đãi này không?">
        <div className="mt-3 space-y-3 leading-relaxed text-zinc-700">
          <p>Giá <b className="text-[#d92d20]">{price} cho {count} khóa</b> chỉ diễn ra 1 lần cho 1 khách. Bỏ qua lần này, ưu đãi sẽ không hiện lại và mỗi khóa trở về giá mua lẻ.</p>
          <p>Thời gian còn lại: <span className="text-xl text-[#d92d20]"><HoldTimer seconds={seconds} /></span></p>
        </div>
        <form action={answerOto}>
          {id}
          <OtoButtons noText="Bỏ ưu đãi, chỉ học khóa cơ bản" />
        </form>
      </Popup>
    </>
  );
}
