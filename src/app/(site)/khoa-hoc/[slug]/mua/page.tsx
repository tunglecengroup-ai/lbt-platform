import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CourseCover } from "@/components/course-cover";
import { getPublishedOutline, outlineStats } from "@/lib/courses";
import { formatVND } from "@/lib/utils";
import { VAT_PERCENT, vatNote, vatOf, withVat } from "@/lib/vat";
import { CheckoutForm } from "./checkout-form";
import { TrackEvent } from "@/components/track-event";

export const metadata = { title: "Đăng ký khóa học — Học viện Lê Bá Tùng", robots: { index: false } };

// Lưu sẵn trên CDN (khách từ quảng cáo bấm "Đăng ký" là vào ngay); tên/email người đã đăng nhập điền ở trình duyệt
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

export default async function CheckoutPage({ params }: PageProps<"/khoa-hoc/[slug]/mua">) {
  const { slug } = await params;
  const course = await getPublishedOutline(slug);
  if (!course) notFound();
  const { total } = outlineStats(course);


  return (
    <main className="mx-auto max-w-4xl px-4 py-8 md:px-6 md:py-12">
      <TrackEvent event="begin_checkout" item={{ id: course.id, name: course.title, price: course.price_vnd, category: "course" }} />
      <Link href={`/khoa-hoc/${slug}`} className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 text-sm font-medium">
        <ArrowLeft className="size-4" /> Quay lại khóa học
      </Link>
      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <Card className="p-6">
          <h1 className="text-xl font-semibold">Thông tin đăng ký</h1>
          <p className="text-muted-foreground mt-1 mb-6 text-sm">Bước 1/2 — Điền thông tin, bước sau quét mã QR để thanh toán.</p>
          <CheckoutForm
            slug={slug}
          />
        </Card>
        <Card className="h-fit overflow-hidden">
          <CourseCover course={course} className="aspect-video" />
          <div className="p-5">
            <p className="font-semibold">{course.title}</p>
            <p className="text-muted-foreground mt-1 text-sm">{total} bài học</p>
            {vatNote(course.price_vnd) && (
              <dl className="mt-4 space-y-1 border-t pt-4 text-sm tabular-nums">
                <div className="flex justify-between gap-4"><dt>Học phí</dt><dd>{formatVND(course.price_vnd)}</dd></div>
                <div className="flex justify-between gap-4"><dt>VAT {VAT_PERCENT}%</dt><dd>{formatVND(vatOf(course.price_vnd))}</dd></div>
              </dl>
            )}
            <div className="mt-4 flex items-center justify-between border-t pt-4">
              <span className="text-sm">Tổng thanh toán</span>
              <span className="text-xl font-bold">{course.price_vnd ? formatVND(withVat(course.price_vnd)) : "Miễn phí"}</span>
            </div>
          </div>
        </Card>
      </div>
    </main>
  );
}
