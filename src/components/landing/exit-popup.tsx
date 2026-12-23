"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Gọi `onExit` khi khách có ý định thoát trang, mỗi phiên 1 lần cho mỗi `id`:
 *  • Máy tính: đưa chuột ra khỏi mép trên trang (đóng tab, gõ địa chỉ khác)
 *  • Điện thoại: đang đọc giữa trang thì vuốt ngược thật nhanh lên (để lộ thanh địa chỉ)
 *  • Mọi máy: rời sang tab, ứng dụng khác rồi quay lại
 * Không chặn nút Quay lại (Google coi là spam), không chặn đóng trang, không hiện theo thời gian.
 */
export function useExitIntent(id: string, onExit: () => void) {
  const handler = useRef(onExit);
  useEffect(() => {
    handler.current = onExit;
  });
  useEffect(() => {
    const flag = `lbt_popup_${id}`;
    const started = Date.now();
    let left = false;
    let lastTouch = 0;
    let trail: { y: number; t: number }[] = [];

    const fire = () => {
      stop();
      try {
        if (sessionStorage.getItem(flag)) return;
        sessionStorage.setItem(flag, "1");
      } catch {}
      handler.current();
    };
    const ready = () => Date.now() - started > 3000;
    const onMouseOut = (e: MouseEvent) => {
      if (ready() && !e.relatedTarget && e.clientY <= 0) fire();
    };
    const onVisibility = () => {
      if (document.hidden) left = ready();
      else if (left) fire();
    };
    const onTouch = () => {
      lastTouch = Date.now();
    };
    // Khách bấm nút (nhảy tới form): cú cuộn sau đó không phải vuốt tay
    const onClick = () => {
      lastTouch = 0;
    };
    const onScroll = () => {
      const now = Date.now();
      const y = window.scrollY;
      // Quãng đã vuốt lên trong nửa giây gần nhất. Chỉ tính cú vuốt tay, bấm nút nhảy tới form thì không
      trail = [...trail.filter((p) => now - p.t < 500), { y, t: now }];
      const up = Math.max(...trail.map((p) => p.y)) - y;
      if (ready() && now - lastTouch < 800 && up > window.innerHeight * 0.8 && !document.activeElement?.matches("input, textarea")) fire();
    };
    const stop = () => {
      document.removeEventListener("mouseout", onMouseOut);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("touchmove", onTouch);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("scroll", onScroll);
    };
    document.addEventListener("mouseout", onMouseOut);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("touchmove", onTouch, { passive: true });
    document.addEventListener("click", onClick, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    return stop;
  }, [id]);
}

export const openPopup = (ref: RefObject<HTMLDialogElement | null>) => {
  if (ref.current && !ref.current.open) ref.current.showModal();
};

export function Popup({ ref, id, title, children }: { ref: RefObject<HTMLDialogElement | null>; id: string; title: React.ReactNode; children: React.ReactNode }) {
  const close = () => ref.current?.close();
  return (
    <dialog
      ref={ref}
      aria-labelledby={`popup-${id}`}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-[#14213d] shadow-2xl backdrop:bg-[#0b1428]/70"
    >
      <div className="relative p-6 sm:p-8">
        <h2 id={`popup-${id}`} className="pr-9 text-2xl leading-tight font-bold text-balance">{title}</h2>
        {children}
        <button type="button" onClick={close} aria-label="Đóng" className="absolute top-3 right-3 flex size-11 cursor-pointer items-center justify-center rounded-full text-2xl leading-none text-zinc-500 hover:bg-zinc-100">×</button>
      </div>
    </dialog>
  );
}
