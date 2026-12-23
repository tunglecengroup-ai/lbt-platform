"use client";

import { useEffect, useRef } from "react";

/**
 * Popup giữ khách, mỗi phiên hiện 1 lần cho mỗi `id`:
 *  • Máy tính: đưa chuột lên khỏi mép trên trang (sắp đóng tab / gõ địa chỉ khác)
 *  • Mọi máy: rời sang tab, ứng dụng khác rồi quay lại
 *  • Điện thoại: ở lại `idleSeconds` giây mà chưa điền form (điện thoại không có dấu hiệu sắp thoát)
 * Không chặn nút Quay lại, không chặn đóng trang.
 */
export function ExitPopup({ id, idleSeconds, title, children, stayText, focusForm }: {
  id: string;
  idleSeconds: number;
  title: React.ReactNode;
  children: React.ReactNode;
  stayText: string;
  /** Bấm nút chính thì đưa khách tới form #dang-ky */
  focusForm?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const flag = `lbt_popup_${id}`;
    const open = () => {
      const d = ref.current;
      if (!d || d.open) return;
      try {
        if (sessionStorage.getItem(flag)) return;
        sessionStorage.setItem(flag, "1");
      } catch {
        // không lưu được thì gỡ hết để khỏi hiện lại nhiều lần
      }
      stop();
      d.showModal();
    };
    let ready = false;
    let left = false;
    const onMouseOut = (e: MouseEvent) => {
      if (ready && !e.relatedTarget && e.clientY <= 0) open();
    };
    const onVisibility = () => {
      if (document.hidden) left = ready;
      else if (left) open();
    };
    const onIdle = () => {
      const typing = document.activeElement?.matches("input, textarea");
      const filled = [...document.querySelectorAll<HTMLInputElement>("#dang-ky input:not([type=hidden], [type=checkbox])")].some((i) => i.value);
      if (!typing && !filled && !document.hidden) open();
    };
    const arm = setTimeout(() => { ready = true; }, 4000);
    const idle = window.matchMedia("(pointer: coarse)").matches ? setTimeout(onIdle, idleSeconds * 1000) : undefined;
    const stop = () => {
      clearTimeout(arm);
      clearTimeout(idle);
      document.removeEventListener("mouseout", onMouseOut);
      document.removeEventListener("visibilitychange", onVisibility);
    };
    document.addEventListener("mouseout", onMouseOut);
    document.addEventListener("visibilitychange", onVisibility);
    return stop;
  }, [id, idleSeconds]);

  const close = () => ref.current?.close();
  const stay = () => {
    close();
    if (!focusForm) return;
    document.getElementById("dang-ky")?.scrollIntoView();
    document.querySelector<HTMLInputElement>("#dang-ky input[name=name]")?.focus({ preventScroll: true });
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby={`popup-${id}`}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-[#14213d] shadow-2xl backdrop:bg-[#0b1428]/70"
    >
      <div className="p-6 sm:p-8">
        <h2 id={`popup-${id}`} className="text-2xl leading-tight font-bold text-balance">{title}</h2>
        <div className="mt-3 space-y-3 leading-relaxed text-zinc-700">{children}</div>
        <button type="button" onClick={stay} className="mt-6 h-14 w-full cursor-pointer rounded-lg bg-[#d92d20] text-lg font-bold text-white transition hover:bg-[#b42318]">{stayText}</button>
        <button type="button" onClick={close} className="mt-1 h-12 w-full cursor-pointer rounded-lg font-medium text-zinc-700 underline underline-offset-4 hover:bg-zinc-100">Đóng</button>
      </div>
    </dialog>
  );
}
