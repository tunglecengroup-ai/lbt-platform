import { NextResponse } from "next/server";
import { apiError, authenticate } from "@/lib/api-auth";
import { dsKenh } from "@/lib/chat/store";

export const dynamic = "force-dynamic";

/** GET /api/v1/chat/kenh — các kênh đang trực của hộp thư riêng (cho bot CSKH). Không trả token. */
export async function GET(req: Request) {
  if (!(await authenticate(req))) return apiError(401, "unauthorized", "Sai API key");
  const ds = await dsKenh(true);
  return NextResponse.json({
    kenh: ds.map((k) => ({ id: k.id, nen_tang: k.nen_tang, ma_ngoai: k.ma_ngoai, ten: k.ten, webhook_ok: k.webhook_ok })),
  });
}
