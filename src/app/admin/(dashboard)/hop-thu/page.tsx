import { Topbar } from "@/components/topbar";
import { pancakePages } from "@/lib/pancake";
import { HopThu } from "./hop-thu-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hộp thư đa kênh" };

export default function HopThuPage() {
  const pages = pancakePages();
  return (
    <>
      <Topbar title="Hộp thư đa kênh" subtitle="Fanpage · Zalo · TikTok chung 1 cửa sổ (qua Pancake)" />
      {pages.length ? (
        <HopThu />
      ) : (
        <main className="p-8 text-sm">
          <p className="font-medium">Chưa nối kênh nào.</p>
          <p className="text-muted-foreground mt-2">
            Thêm biến môi trường <code>PANCAKE_PAGES</code> trên Netlify (danh sách page + token Pancake dạng JSON), rồi deploy lại.
          </p>
        </main>
      )}
    </>
  );
}
