import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { bankInfo, isBankConfigured, vietQrUrl } from "@/lib/payment";
import { formatVND } from "@/lib/utils";
import { splitVat, VAT_PERCENT } from "@/lib/vat";
import type { OrderRow } from "@/lib/types";
import { CopyValue, PaidPanel, PaymentWatcher } from "./order-client";
import { TrackEvent } from "@/components/track-event";
import { TikTokPixel } from "@/components/analytics";
import { getOffer, getSlots, secondsLeft } from "@/lib/slots";
import { ScrollTop } from "./hold-client";
import { ADVANCED_COURSE, zaloGroup } from "@/lib/zalo-groups";
import { HoldBar, HoldExpired, OtoPanel } from "./hold-panels";

/** Chỉ bắn Purchase cho đơn vừa trả trong 24 giờ (mở lại đơn cũ không tính thêm) */
const paidRecently = (iso: string) => new Date().getTime() - new Date(iso).getTime() < 86_400_000;

export const metadata = { title: "Thanh toán đơn hàng — Học viện Lê Bá Tùng", robots: { index: false } };

export default async function OrderPage({ params }: PageProps<"/don-hang/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = createAdminSupabase();
  const { data } = await db.from("orders").select("*, courses(title, slug), membership_plans(name), landing_pages(slug)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const order = data as OrderRow & { courses: { title: string; slug: string } | null; membership_plans: { name: string } | null; landing_pages: { slug: string } | null };
  // Đơn gói thành viên: hiển thị tên gói, vào học ở trang "Khóa của tôi"
  const base = order.courses ?? (order.membership_plans ? { title: order.membership_plans.name, slug: "" } : null);

  // Đơn có mua thêm khóa: hiện đủ tên, vào học ở trang "Khóa của tôi"
  const extraIds = order.oto_status === "accepted" ? (order.extra_course_ids ?? []) : [];
  const { data: extras } = extraIds.length ? await db.from("courses").select("title, slug").in("id", extraIds) : { data: null };
  const course = base && extras?.length ? { title: [base.title, ...extras.map((c) => c.title)].join(" + "), slug: "" } : base;

  const tiktok = order.landing_pages?.slug === "ads99a" ? <TikTokPixel /> : null;

  if (order.status === "paid") {
    return (
      <main className="mx-auto max-w-lg px-4 py-12">
        {tiktok}
        <PaidPanel email={order.customer_email ?? ""} courseSlug={course?.slug ?? ""} courseTitle={course?.title ?? ""} orderId={order.id} zalo={zaloGroup(order.landing_pages?.slug, !!extras?.some((c) => c.slug === ADVANCED_COURSE))} autoOpen={!!order.paid_at && paidRecently(order.paid_at)} />
        {order.amount_vnd > 0 && order.paid_at && paidRecently(order.paid_at) && (
          <TrackEvent
            event="purchase"
            transactionId={order.code}
            value={order.amount_vnd}
            item={{ id: order.course_id ?? (order as { plan_id?: string | null }).plan_id ?? "unknown", name: course?.title ?? "", price: order.amount_vnd, category: order.course_id ? "course" : "membership" }}
          />
        )}
      </main>
    );
  }

  if (order.status !== "pending") {
    return (
      <main className="mx-auto max-w-lg px-4 py-12 text-center">
        <h1 className="text-xl font-semibold">Đơn {order.code} đã bị hủy</h1>
        <p className="text-muted-foreground mt-2 text-sm">Vui lòng đăng ký lại hoặc liên hệ hỗ trợ.</p>
      </main>
    );
  }

  const hold = order.hold_expires_at ? secondsLeft(order.hold_expires_at) : null;
  if (hold === 0) {
    return (
      <main className="px-4 py-14">
        <HoldExpired code={order.code} backHref={order.landing_pages ? `/l/${order.landing_pages.slug}` : "/"} />
        <div className="mt-6 flex justify-center"><PaymentWatcher orderId={order.id} /></div>
      </main>
    );
  }
  const [slots, offer] = hold && order.landing_id
    ? await Promise.all([getSlots(order.landing_id), order.oto_status === "offered" ? getOffer(order.landing_id) : null])
    : [null, null];
  // Giữ chỗ thành công = "Hoàn tất đăng ký". Có ở cả màn lời mời lẫn màn mã QR, mỗi đơn chỉ bắn 1 lần
  const tracking = hold ? (
    <>
      {tiktok}
      <TrackEvent
        event="generate_lead"
        transactionId={order.code}
        value={order.amount_vnd}
        item={{ id: order.course_id ?? "unknown", name: base?.title ?? "", price: order.amount_vnd, category: "course" }}
      />
    </>
  ) : null;
  if (hold && offer) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-6 md:py-10">
        {tracking}
        <HoldBar seconds={hold} slots={slots} />
        <OtoPanel orderId={order.id} baseTitle={base?.title ?? ""} baseAmount={order.amount_vnd} offer={offer} seconds={hold} createdAt={order.created_at} />
      </main>
    );
  }

  const bank = bankInfo();
  const tax = splitVat(order.amount_vnd, order.created_at);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 md:py-12">
      {tracking}
      {hold ? <><ScrollTop screen="ma-qr" /><HoldBar seconds={hold} slots={slots} /></> : null}
      <h1 className="text-center text-2xl font-semibold">Quét mã QR để thanh toán</h1>
      <p className="text-muted-foreground mt-1 text-center text-sm">
        Bước 2/2 — Quyền học được mở tự động ngay khi tiền về tài khoản.
      </p>

      <Card className="mt-6 grid gap-6 p-6 md:grid-cols-[280px_1fr]">
        <div className="flex flex-col items-center">
          {isBankConfigured() ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={vietQrUrl(order.amount_vnd, order.code)} alt={`Mã QR thanh toán đơn ${order.code}`} className="w-full max-w-[280px] rounded-lg border bg-white" />
          ) : (
            <div className="text-muted-foreground flex aspect-square w-full items-center justify-center rounded-lg border p-4 text-center text-sm">
              Chưa cấu hình tài khoản ngân hàng (BANK_ID, BANK_ACCOUNT_NO)
            </div>
          )}
          <p className="text-muted-foreground mt-2 text-xs">Mở app ngân hàng → Quét QR</p>
        </div>

        <div className="space-y-3 text-sm">
          <p className="font-medium">{course?.title}</p>
          {tax && (
            <dl className="space-y-1 tabular-nums">
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Học phí</dt><dd>{formatVND(tax.net)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted-foreground">VAT {VAT_PERCENT}%</dt><dd>{formatVND(tax.vat)}</dd></div>
              <div className="flex justify-between gap-4 font-semibold"><dt>Tổng thanh toán</dt><dd>{formatVND(order.amount_vnd)}</dd></div>
            </dl>
          )}
          <dl className="divide-y rounded-lg border">
            <Row label="Ngân hàng" value={bank.bankId} />
            <Row label="Số tài khoản" value={bank.accountNo} copy />
            <Row label="Chủ tài khoản" value={bank.accountName} />
            <Row label="Số tiền" value={formatVND(order.amount_vnd)} copyValue={String(order.amount_vnd)} copy />
            <Row label="Nội dung CK" value={order.code} copy highlight />
          </dl>
          <p className="bg-warning-soft text-warning rounded-md px-3 py-2 text-xs">
            Ghi <b>đúng nội dung {order.code}</b> và đúng số tiền để hệ thống tự kích hoạt.
          </p>
          <PaymentWatcher orderId={order.id} />
        </div>
      </Card>
    </main>
  );
}

function Row({
  label,
  value,
  copy,
  copyValue,
  highlight,
}: {
  label: string;
  value: string;
  copy?: boolean;
  copyValue?: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5">
      <dt className="text-muted-foreground w-28 shrink-0">{label}</dt>
      <dd className={highlight ? "text-primary flex-1 font-bold" : "flex-1 font-medium"}>{value || "—"}</dd>
      {copy && value && <CopyValue value={copyValue ?? value} />}
    </div>
  );
}
