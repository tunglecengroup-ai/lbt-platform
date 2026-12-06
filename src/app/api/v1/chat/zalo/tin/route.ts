import { NextResponse } from "next/server";
import { apiError, authenticate } from "@/lib/api-auth";
import { kenhZalo, nhanTin, type Tep } from "@/lib/chat/store";

export const dynamic = "force-dynamic";

type TinZalo = { msg_id: string; thread_id: string; la_cua_minh: boolean; ten?: string | null; anh?: string | null; noi_dung?: string; tep?: Tep[]; luc?: number | string };

/** POST /api/v1/chat/zalo/tin — cầu Zalo (máy anh) đẩy tin 1-1 mới lên: {tai_khoan:{uid,ten,anh}, tin:[...]} */
export async function POST(req: Request) {
  if (!(await authenticate(req))) return apiError(401, "unauthorized", "Sai API key");
  const b = (await req.json().catch(() => ({}))) as { tai_khoan?: { uid: string; ten?: string; anh?: string }; tin?: TinZalo[] };
  if (!b.tai_khoan?.uid) return apiError(422, "missing", "Thiếu tai_khoan.uid");
  const kenh = await kenhZalo(b.tai_khoan);
  if (!kenh.bat) return NextResponse.json({ ok: true, bo_qua: "kenh_tat" });
  let moi = 0;
  for (const t of (b.tin ?? []).slice(0, 200)) {
    if (!t.msg_id || !t.thread_id) continue;
    const r = await nhanTin({
      kenh, loai: "INBOX", ma: String(t.thread_id), khachMa: String(t.thread_id),
      ten: t.la_cua_minh ? null : t.ten ?? null, anh: t.la_cua_minh ? null : t.anh ?? null,
      maTin: `zalo:${t.msg_id}`, tuPage: !!t.la_cua_minh, nguoi: t.la_cua_minh ? kenh.ten : t.ten ?? null,
      noiDung: String(t.noi_dung ?? "").slice(0, 4000), tep: t.tep ?? [], luc: t.luc ? new Date(Number(t.luc) || String(t.luc)) : new Date(),
    }).catch((e) => (console.error("zalo tin", (e as Error).message), null));
    if (r?.moi) moi++;
  }
  return NextResponse.json({ ok: true, moi });
}
