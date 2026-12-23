"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Copy, LoaderCircle, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { learnHref } from "@/lib/site";

export function CopyValue({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label="Sao chép"
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
      className="text-muted-foreground hover:text-foreground hover:bg-muted inline-flex size-8 items-center justify-center rounded-md"
    >
      {done ? <Check className="text-success size-4" /> : <Copy className="size-4" />}
    </button>
  );
}

/** Hỏi trạng thái đơn mỗi 3 giây; tiền về thì tải lại trang để hiện màn thành công */
export function PaymentWatcher({ orderId }: { orderId: string }) {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(async () => {
      try {
        const res = await fetch(`/api/don-hang/${orderId}`, { cache: "no-store" });
        const { status } = await res.json();
        if (status !== "pending") {
          clearInterval(timer);
          router.refresh();
        }
      } catch {
        // mạng chập chờn -> thử lại lượt sau
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [orderId, router]);

  return (
    <p className="text-muted-foreground flex items-center gap-2 text-xs">
      <LoaderCircle className="size-3.5 animate-spin" /> Đang chờ xác nhận thanh toán… (giữ nguyên trang này)
    </p>
  );
}

type ZaloGroup = { name: string; url: string };

/** Vừa trả tiền xong thì tự mở nhóm Zalo sau vài giây, mỗi đơn 1 lần. Nút luôn còn để bấm lại. */
function ZaloJoin({ orderId, group, autoOpen }: { orderId: string; group: ZaloGroup; autoOpen: boolean }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const key = `zalo-${orderId}`;
    if (!autoOpen || sessionStorage.getItem(key)) return;
    let s = 5;
    const t = setInterval(() => {
      setLeft(--s);
      if (s > 0) return;
      clearInterval(t);
      sessionStorage.setItem(key, "1");
      window.location.assign(group.url);
    }, 1000);
    return () => clearInterval(t);
  }, [orderId, group.url, autoOpen]);
  return (
    <div className="mt-6">
      <a href={group.url} className="flex h-14 w-full items-center justify-center rounded-lg bg-[#0068ff] text-lg font-bold text-white transition hover:bg-[#0057d6]">
        Vào {group.name}
      </a>
      <p className="text-muted-foreground mt-2 text-sm" aria-live="polite">
        {left ? `Tự mở nhóm sau ${left} giây. ` : ""}Bấm Tham gia trong Zalo để vào nhóm.
      </p>
    </div>
  );
}

export function PaidPanel({ email, courseSlug, courseTitle, orderId, zalo, autoOpen = false }: { email: string; courseSlug: string; courseTitle: string; orderId: string; zalo?: ZaloGroup | null; autoOpen?: boolean }) {
  const loginHref = learnHref(`/hoc/dang-nhap?email=${encodeURIComponent(email)}&from=${encodeURIComponent(courseSlug ? `/hoc/${courseSlug}` : "/hoc")}`);
  return (
    <Card className="p-8 text-center">
      <span className="bg-success-soft text-success mx-auto flex size-14 items-center justify-center rounded-full">
        <PartyPopper className="size-7" />
      </span>
      <h1 className="mt-4 text-2xl font-semibold">Thanh toán thành công!</h1>
      <p className="text-muted-foreground mt-2 text-sm">
        Khóa <b className="text-foreground">{courseTitle}</b> đã được mở cho tài khoản{" "}
        <b className="text-foreground">{email}</b>.
      </p>
      {zalo && <ZaloJoin orderId={orderId} group={zalo} autoOpen={autoOpen} />}
      <Button asChild variant={zalo ? "outline" : undefined} className="mt-6 h-12 w-full text-base">
        <Link href={loginHref}>Vào học ngay</Link>
      </Button>
      <p className="text-muted-foreground mt-3 text-xs">
        Đăng nhập bằng email trên — hệ thống gửi mã xác nhận vào hộp thư, không cần mật khẩu.
      </p>
    </Card>
  );
}
