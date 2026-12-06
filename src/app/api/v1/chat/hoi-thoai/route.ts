import { NextResponse } from "next/server";
import { apiError, authenticate } from "@/lib/api-auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/chat/hoi-thoai?kenh=<id>&since=<unix>&until=<unix> — hội thoại cập nhật trong khoảng (cho bot CSKH).
 * Dạng giống Pancake public API (conversations[].customers/from/type/updated_at) để bot cũ dùng lại.
 */
export async function GET(req: Request) {
  if (!(await authenticate(req))) return apiError(401, "unauthorized", "Sai API key");
  const sp = new URL(req.url).searchParams;
  const kenh = sp.get("kenh") ?? "";
  const since = new Date((Number(sp.get("since")) || Date.now() / 1000 - 86400) * 1000).toISOString();
  const until = new Date((Number(sp.get("until")) || Date.now() / 1000 + 120) * 1000).toISOString();
  const { data, error } = await createAdminSupabase()
    .from("chat_hoi_thoai")
    .select("id, loai, khach_ma, ten, post_id, snippet, cap_nhat, nhan, trang_thai, sdt")
    .eq("kenh_id", kenh)
    .gte("cap_nhat", since)
    .lt("cap_nhat", until)
    .order("cap_nhat", { ascending: false })
    .limit(100);
  if (error) return apiError(500, "db", error.message);
  return NextResponse.json({
    conversations: (data ?? []).map((h) => ({
      id: h.id,
      type: h.loai,
      page_id: kenh,
      post_id: h.post_id,
      snippet: h.snippet,
      updated_at: h.cap_nhat,
      customers: [{ id: h.khach_ma, fb_id: h.khach_ma, name: h.ten }],
      from: { id: h.khach_ma, name: h.ten },
      tags: h.nhan ?? [],
      trang_thai: h.trang_thai,
      recent_phone_numbers: h.sdt ?? [],
    })),
  });
}
