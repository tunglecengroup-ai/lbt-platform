"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertOwner } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { longLived, subscribePage } from "@/lib/chat/facebook";
import { luuFanpage } from "@/lib/chat/ket-noi";
import { dongBoFacebook, kenhTheoId } from "@/lib/chat/store";

const ve = (tb: string) => redirect(`/admin/hop-thu/cai-dat?tb=${encodeURIComponent(tb)}`);

export async function batTatKenh(form: FormData) {
  await assertOwner("hop_thu_bat_tat_kenh", form);
  const kenh = await kenhTheoId(String(form.get("id")));
  if (!kenh) ve("Không thấy kênh");
  const bat = form.get("bat") === "1";
  let tb = bat ? `Đã bật ${kenh!.ten}` : `Đã tắt ${kenh!.ten}`;
  if (bat && kenh!.nen_tang === "facebook" && kenh!.token) {
    try {
      await subscribePage(kenh!.ma_ngoai, kenh!.token);
      tb += " · đã đăng ký nhận webhook";
    } catch (e) {
      tb += ` · CHƯA đăng ký webhook: ${(e as Error).message}`;
    }
  }
  await createAdminSupabase().from("chat_kenh").update({ bat }).eq("id", kenh!.id);
  revalidatePath("/admin/hop-thu");
  ve(tb);
}

export async function dongBoNgay(form: FormData) {
  await assertOwner("hop_thu_dong_bo", form);
  const kenh = await kenhTheoId(String(form.get("id")));
  if (!kenh) ve("Không thấy kênh");
  const r = await dongBoFacebook(kenh!, { hetGio: Date.now() + 20_000 });
  ve(
    `Đồng bộ ${kenh!.ten}: +${r.binhLuan} bình luận, +${r.inbox} tin inbox${r.conDo ? " (còn tiếp, cron 5 phút sẽ nạp nốt)" : ""}${r.loi.length ? ` · Lỗi: ${r.loi.join("; ")}` : ""}`,
  );
}

/** Cách dự phòng: dán User token (Graph API Explorer) thay cho nút Đăng nhập Facebook */
export async function ketNoiBangToken(form: FormData) {
  await assertOwner("hop_thu_ket_noi_token", null); // không ghi token vào nhật ký
  const token = String(form.get("token") ?? "").trim();
  if (!token) ve("Chưa dán token");
  try {
    const ten = await luuFanpage(await longLived(token));
    ve(`Đã kết nối ${ten.length} Fanpage: ${ten.join(", ")}`);
  } catch (e) {
    if ((e as { digest?: string }).digest?.startsWith("NEXT_REDIRECT")) throw e;
    ve(`Lỗi: ${(e as Error).message}`);
  }
}
