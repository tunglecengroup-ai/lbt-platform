import Link from "next/link";
import { redirect } from "next/navigation";
import { Topbar, MobileHeading } from "@/components/topbar";
import { PageBody } from "@/components/ui/page";
import { Card } from "@/components/ui/card";
import { getAdminActor } from "@/lib/admin-guard";
import { META_APP_ID, WEBHOOK_FIELDS, verifyToken } from "@/lib/chat/facebook";
import { dsKenh } from "@/lib/chat/store";
import { siteUrl } from "@/lib/site";
import { batTatKenh, dongBoNgay, ketNoiBangToken } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cài đặt kênh chat" };

const btn = "rounded-md border px-3 py-1.5 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800";

/** Cầu Zalo trên máy anh báo nhịp mỗi ~4 giây; quá 3 phút không báo = không chạy */
function cauZaloSong(t?: string | null) {
  return !!t && Date.now() - new Date(t).getTime() < 180_000;
}

export default async function CaiDatKenh({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const actor = await getAdminActor();
  if (actor?.role !== "owner") redirect("/admin/hop-thu");
  const tb = (await searchParams).tb;
  const kenh = await dsKenh();
  const base = siteUrl.replace(/\/$/, "");
  const coSecret = !!process.env.META_APP_SECRET;
  const buoc = [
    { ok: coSecret, text: <>Netlify → Environment variables: thêm <code>META_APP_SECRET</code> (Meta for Developers → app {META_APP_ID} → Cài đặt ứng dụng → Thông tin cơ bản → Khóa bí mật), rồi deploy lại.</> },
    { ok: null, text: <>App Meta → thêm sản phẩm <b>Facebook Login for Business</b>, ô <i>Valid OAuth Redirect URIs</i> dán: <code>{base}/admin/hop-thu/ket-noi/facebook/callback</code></> },
    { ok: null, text: <>App Meta → thêm sản phẩm <b>Messenger</b> và <b>Webhooks</b> (đối tượng Page). Callback URL: <code>{base}/api/webhooks/meta</code> · Verify token: <code>{verifyToken()}</code> · Tích các trường: <code>{WEBHOOK_FIELDS.join(", ")}</code></> },
    { ok: kenh.some((k) => k.nen_tang === "facebook"), text: <>Bấm <b>Đăng nhập Facebook</b> bên dưới, chọn Fanpage, cấp đủ quyền (có <code>pages_messaging</code>).</> },
    { ok: kenh.some((k) => k.bat), text: <>Bật page cần trực ở bảng kênh → hệ thống tự đăng ký webhook + nạp lịch sử.</> },
  ];
  return (
    <>
      <Topbar title="Cài đặt kênh chat" subtitle="Nền tảng chat riêng — nối thẳng Fanpage, không qua Pancake" />
      <PageBody className="space-y-6">
        <MobileHeading title="Cài đặt kênh chat" />
        {tb && <p className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">{String(tb)}</p>}
        <Link href="/admin/hop-thu" className="text-sm underline">← Về Hộp thư</Link>

        <Card className="space-y-3 p-5">
          <h2 className="font-semibold">Thiết lập lần đầu (Fanpage)</h2>
          <ol className="space-y-2 text-sm">
            {buoc.map((b, i) => (
              <li key={i} className="flex gap-2">
                <span className="w-5 shrink-0">{b.ok === true ? "✅" : b.ok === false ? "⬜" : `${i + 1}.`}</span>
                <span className="[&_code]:rounded [&_code]:bg-neutral-100 [&_code]:px-1 [&_code]:break-all dark:[&_code]:bg-neutral-800">{b.text}</span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a href="/admin/hop-thu/ket-noi/facebook" className="rounded-md bg-[#1877f2] px-4 py-2 text-sm font-medium text-white">
              Đăng nhập Facebook để kết nối Fanpage
            </a>
            {!coSecret && <span className="text-xs text-red-600">Cần META_APP_SECRET trước khi bấm nút này</span>}
          </div>
          <details className="text-sm">
            <summary className="cursor-pointer text-neutral-500">Cách dự phòng: dán User token</summary>
            <form action={ketNoiBangToken} className="mt-2 flex gap-2">
              <input name="token" type="password" autoComplete="off" placeholder="User token từ Graph API Explorer (có pages_messaging…)" className="h-9 flex-1 rounded-md border px-2" />
              <button className={btn}>Kết nối</button>
            </form>
          </details>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 font-semibold">Kênh đã kết nối</h2>
          {kenh.length === 0 ? (
            <p className="text-sm text-neutral-500">Chưa có kênh nào.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="text-left text-xs text-neutral-500">
                  <tr><th className="py-2">Kênh</th><th>Trạng thái</th><th>Webhook</th><th>Đồng bộ gần nhất</th><th /></tr>
                </thead>
                <tbody>
                  {kenh.map((k) => (
                    <tr key={k.id} className="border-t">
                      <td className="py-2">
                        <b>{k.ten}</b>
                        <div className="text-xs text-neutral-500">{k.nen_tang} · {k.ma_ngoai}</div>
                      </td>
                      <td>{k.bat ? "🟢 Đang trực" : "⚪ Tắt"}</td>
                      <td>
                        {k.nen_tang === "zalo"
                          ? cauZaloSong(k.song_luc)
                            ? "✅ cầu Zalo đang chạy"
                            : "⚠️ cầu Zalo không chạy"
                          : k.webhook_ok ? "✅ đã nhận tin" : k.bat ? "⏳ chờ tin đầu tiên" : "—"}
                      </td>
                      <td className="text-xs">{k.dong_bo_luc ? new Date(k.dong_bo_luc).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "chưa"}</td>
                      <td className="space-x-2 text-right whitespace-nowrap">
                        <form action={batTatKenh} className="inline">
                          <input type="hidden" name="id" value={k.id} />
                          <input type="hidden" name="bat" value={k.bat ? "0" : "1"} />
                          <button className={btn}>{k.bat ? "Tắt" : "Bật"}</button>
                        </form>
                        {k.bat && k.nen_tang === "facebook" && (
                          <form action={dongBoNgay} className="inline">
                            <input type="hidden" name="id" value={k.id} />
                            <button className={btn}>Đồng bộ ngay</button>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-neutral-500">TikTok: chưa có API nhắn tin cho tài khoản thường.</p>
        </Card>

        <Card className="space-y-2 p-5 text-sm">
          <h2 className="font-semibold">Zalo cá nhân (cầu zca-js chạy trên máy anh)</h2>
          <p className="text-neutral-600">
            Zalo không có API chính thức cho nick cá nhân, nên một chương trình nhỏ chạy nền trên máy anh giữ phiên Zalo: tin khách nhắn về hộp thư này, tin anh trả lời được gửi đi trong vài giây. Máy tắt thì Zalo tạm ngừng (tin vẫn nằm trong Zalo, máy bật lại không tự nạp tin cũ).
          </p>
          <ol className="list-decimal space-y-1 pl-5 [&_code]:rounded [&_code]:bg-neutral-100 [&_code]:px-1 dark:[&_code]:bg-neutral-800">
            <li>Ngắt Zalo khỏi Pancake trước (1 nick chỉ giữ được 1 phiên web).</li>
            <li>PowerShell: <code>cd D:\Git\zalo-nhom; node hop-thu.mjs dang-nhap</code> → quét QR bằng Zalo của nick muốn trực.</li>
            <li>Đăng ký chạy nền khi bật máy: <code>powershell -ExecutionPolicy Bypass -File D:\Git\zalo-nhom\dang-ky-hop-thu.ps1</code></li>
          </ol>
          <p className="text-xs text-amber-700">Rủi ro: zca-js là công cụ không chính thức, Zalo có thể khóa nick nếu nhắn hàng loạt. Chỉ trả lời người đã nhắn mình.</p>
        </Card>
      </PageBody>
    </>
  );
}
