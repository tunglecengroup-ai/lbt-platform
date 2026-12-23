"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";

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

export function OtoButtons() {
  const { pending } = useFormStatus();
  return (
    <div className="mt-6 space-y-2">
      <button name="answer" value="yes" disabled={pending} className="h-14 w-full cursor-pointer rounded-lg bg-[#d92d20] text-lg font-bold text-white transition hover:bg-[#b42318] disabled:opacity-60">
        Thêm Combo Vào Đơn
      </button>
      <button name="answer" value="no" disabled={pending} className="h-12 w-full cursor-pointer rounded-lg text-base font-medium text-zinc-700 underline underline-offset-4 hover:bg-zinc-100 disabled:opacity-60">
        Không, chỉ học khóa cơ bản
      </button>
    </div>
  );
}
