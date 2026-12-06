import "server-only";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { pagesOf } from "@/lib/chat/facebook";

/** Lưu các Fanpage của user token vào chat_kenh. Page mới mặc định TẮT (anh tự bật page cần trực). */
export async function luuFanpage(userToken: string) {
  const pages = await pagesOf(userToken);
  const db = createAdminSupabase();
  const { data: cu } = await db.from("chat_kenh").select("ma_ngoai").eq("nen_tang", "facebook");
  const daCo = new Set((cu ?? []).map((r) => r.ma_ngoai as string));
  for (const p of pages) {
    const row = { nen_tang: "facebook", ma_ngoai: p.id, ten: p.ten, anh: p.anh, token: p.token };
    if (daCo.has(p.id)) await db.from("chat_kenh").update(row).eq("nen_tang", "facebook").eq("ma_ngoai", p.id);
    else await db.from("chat_kenh").insert({ ...row, bat: false });
  }
  return pages.map((p) => p.ten);
}
