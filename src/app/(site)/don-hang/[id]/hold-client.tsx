"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { openPopup, Popup, useExitIntent } from "@/components/landing/exit-popup";
import { formatVND } from "@/lib/utils";
import { VAT_PERCENT, vatOf } from "@/lib/vat";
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

/** Một lựa chọn trong lời mời: 1 khóa hoặc cả hai */
export type OtoOption = { ids: string[]; title: string; note: string; list: number; best?: boolean };

const mainButton = "h-14 w-full cursor-pointer rounded-lg bg-[#d92d20] text-lg font-bold text-white transition hover:bg-[#b42318] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600";
const quietButton = "min-h-12 w-full cursor-pointer rounded-lg text-base font-medium text-zinc-700 underline underline-offset-4 hover:bg-zinc-100 disabled:opacity-60";

function AddButton({ chosen }: { chosen: boolean }) {
  const { pending } = useFormStatus();
  return <button name="answer" value="yes" disabled={pending || !chosen} className={mainButton}>{chosen ? "Thêm Vào Đơn" : "Chọn 1 Ô Ở Trên"}</button>;
}

function DeclineButton() {
  const { pending } = useFormStatus();
  return <button name="answer" value="no" disabled={pending} className={quietButton}>Bỏ ưu đãi, chỉ học khóa cơ bản</button>;
}

/**
 * Ba ô chọn khóa mua thêm (cùng một giá) + popup hỏi lại. Popup hiện khi khách bấm không mua thêm,
 * hoặc khi khách có ý định thoát trang. Bấm từ chối trong popup mới ghi nhận là bỏ ưu đãi.
 */
export function OtoAnswer({ orderId, options, price, baseTitle, baseAmount, vat, seconds }: { orderId: string; options: OtoOption[]; price: number; baseTitle: string; baseAmount: number; vat: boolean; seconds: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const ask = () => openPopup(ref);
  useExitIntent(`combo-${orderId}`, ask);
  const choice = picked === null ? null : options[picked];
  // Cộng VAT từng khoản rồi mới cộng lại, đúng cách máy chủ tính
  const tax = vat ? vatOf(baseAmount) + (choice ? vatOf(price) : 0) : 0;
  return (
    <>
      <form action={answerOto}>
        <input type="hidden" name="order_id" value={orderId} />
        <input type="hidden" name="courses" value={choice?.ids.join(",") ?? ""} />
        <fieldset className="mt-5 space-y-3">
          <legend className="mb-3 font-semibold">Chọn khóa muốn học thêm</legend>
          {options.map((o, i) => (
            <label
              key={o.title}
              className={`flex cursor-pointer gap-3 rounded-xl border-2 p-4 transition has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#14213d] ${picked === i ? "border-[#d92d20] bg-[#fff5f4]" : "border-zinc-300 hover:border-zinc-400"}`}
            >
              <input type="radio" name="lua-chon" checked={picked === i} onChange={() => setPicked(i)} className="mt-1 size-5 shrink-0 cursor-pointer accent-[#d92d20]" />
              <span className="min-w-0 flex-1">
                {o.best && <span className="mb-1.5 inline-block rounded bg-[#ffd23f] px-2 py-0.5 text-sm font-bold">Cùng giá, được cả hai khóa</span>}
                <span className="block text-lg leading-snug font-bold">{o.title}</span>
                <span className="mt-0.5 block text-zinc-700">{o.note}</span>
                <span className="mt-2 block tabular-nums">
                  <s className="mr-2 text-zinc-500">{formatVND(o.list)}</s>
                  <b className="text-xl text-[#d92d20]">{formatVND(price)}</b>
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <dl className="mt-5 space-y-1.5" aria-live="polite">
          <div className="flex justify-between gap-4"><dt>{baseTitle}</dt><dd className="shrink-0 tabular-nums">{formatVND(baseAmount)}</dd></div>
          {choice && <div className="flex justify-between gap-4"><dt>{choice.title}</dt><dd className="shrink-0 tabular-nums">{formatVND(price)}</dd></div>}
          {vat && <div className="flex justify-between gap-4"><dt>VAT {VAT_PERCENT}%</dt><dd className="shrink-0 tabular-nums">{formatVND(tax)}</dd></div>}
          <div className="flex justify-between gap-4 border-t border-zinc-200 pt-2 text-lg font-bold"><dt>Tổng thanh toán</dt><dd className="shrink-0 tabular-nums">{formatVND(baseAmount + (choice ? price : 0) + tax)}</dd></div>
        </dl>
        <div className="mt-6 space-y-2">
          <AddButton chosen={!!choice} />
          <button type="button" onClick={ask} className={quietButton}>Không, chỉ học khóa cơ bản</button>
        </div>
      </form>
      <Popup ref={ref} id="combo" title="Anh/chị có thật sự muốn bỏ ưu đãi này không?">
        <div className="mt-3 space-y-3 leading-relaxed text-zinc-700">
          <p>Giá <b className="text-[#d92d20]">{formatVND(price)}</b>, kể cả khi lấy cả hai khóa, chỉ diễn ra 1 lần cho 1 khách. Bỏ qua lần này, ưu đãi sẽ không hiện lại.</p>
          <p>Thời gian còn lại: <span className="text-xl text-[#d92d20]"><HoldTimer seconds={seconds} /></span></p>
        </div>
        <form action={answerOto} className="mt-6 space-y-2">
          <input type="hidden" name="order_id" value={orderId} />
          <button type="button" onClick={() => ref.current?.close()} className={mainButton}>Quay Lại Chọn Khóa</button>
          <DeclineButton />
        </form>
      </Popup>
    </>
  );
}
