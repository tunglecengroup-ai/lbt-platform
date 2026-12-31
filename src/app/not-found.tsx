import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Không tìm thấy trang — Học viện Lê Bá Tùng" };

/** Trang 404 chung: đường dẫn sai, link cũ, khóa hoặc bài đã gỡ */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[80dvh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-muted-foreground text-sm font-medium">Học viện Lê Bá Tùng</p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-balance">Không tìm thấy trang này</h1>
      <p className="text-muted-foreground mt-4 leading-relaxed">
        Đường dẫn có thể đã cũ hoặc gõ thiếu. Anh/chị đã mua khóa thì bấm Vào học, đăng nhập bằng email đã đăng ký.
      </p>
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button asChild><Link href="/hoc">Vào học</Link></Button>
        <Button asChild variant="outline"><Link href="/#khoa-hoc">Xem khóa học</Link></Button>
      </div>
      <p className="text-muted-foreground mt-8 text-sm">
        Cần hỗ trợ, nhắn Zalo{" "}
        <a href="https://zalo.me/0869126363" target="_blank" rel="noopener" className="text-foreground font-semibold underline underline-offset-4">0869.12.6363</a>
      </p>
    </main>
  );
}
