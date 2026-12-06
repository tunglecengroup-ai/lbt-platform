import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAdminActor } from "@/lib/admin-guard";
import { exchangeCode } from "@/lib/chat/facebook";
import { luuFanpage } from "@/lib/chat/ket-noi";

export const dynamic = "force-dynamic";

/** Facebook trả về đây sau khi anh cấp quyền -> lưu token các Fanpage */
export async function GET(req: Request) {
  const actor = await getAdminActor();
  if (actor?.role !== "owner") return new Response("Chỉ chủ kết nối kênh", { status: 403 });
  const url = new URL(req.url);
  const back = (msg: string) => NextResponse.redirect(`${url.origin}/admin/hop-thu/cai-dat?tb=${encodeURIComponent(msg)}`);
  const jar = await cookies();
  const state = jar.get("fb_oauth_state")?.value;
  if (!state || state !== url.searchParams.get("state")) return back("Phiên kết nối hết hạn, bấm kết nối lại");
  if (url.searchParams.get("error")) return back(`Facebook báo: ${url.searchParams.get("error_description") ?? "đã hủy"}`);
  try {
    const token = await exchangeCode(url.searchParams.get("code") ?? "", `${url.origin}/admin/hop-thu/ket-noi/facebook/callback`);
    const ten = await luuFanpage(token);
    const res = back(`Đã kết nối ${ten.length} Fanpage. Bật page cần trực ở bảng dưới.`);
    res.cookies.delete({ name: "fb_oauth_state", path: "/admin/hop-thu" });
    return res;
  } catch (e) {
    return back(`Lỗi kết nối: ${(e as Error).message}`);
  }
}
