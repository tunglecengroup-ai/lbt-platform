/**
 * Tài khoản NHÂN VIÊN khu admin (khác chủ: chủ đăng nhập bằng APP_PASSWORD).
 * - Mật khẩu băm scrypt: "scrypt$<salt hex>$<hash hex>"
 * - Phiên: cookie "lbt_staff" = "<staff id>.<hết hạn (giây)>.<HMAC-SHA256>" ký bằng APP_SESSION_SECRET
 * File này KHÔNG import server-only vì proxy.ts cũng dùng (proxy chạy runtime Node).
 */
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const STAFF_COOKIE = "lbt_staff";
export const STAFF_SESSION_SECONDS = 60 * 60 * 24 * 7; // 7 ngày

export function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 32);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string) {
  const [algo, saltHex, hashHex] = (stored || "").split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const got = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return got.length === expected.length && timingSafeEqual(got, expected);
}

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update("staff:" + payload).digest("base64url");
}

export function signStaffToken(staffId: string, secret: string) {
  const exp = Math.floor(Date.now() / 1000) + STAFF_SESSION_SECONDS;
  const payload = `${staffId}.${exp}`;
  return `${payload}.${sign(payload, secret)}`;
}

/** Trả về id nhân viên nếu chữ ký đúng và còn hạn (chưa kiểm tra tài khoản còn hoạt động — việc đó ở admin-guard) */
export function verifyStaffToken(token: string | undefined, secret: string | undefined) {
  if (!token || !secret) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [id, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !Number.isFinite(exp) || exp < Date.now() / 1000) return null;
  const want = Buffer.from(sign(`${id}.${expStr}`, secret));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return id;
}

/** Trang chỉ chủ được vào (nhân viên vào sẽ bị đẩy về Tổng quan) */
export const OWNER_ONLY_PATHS = ["/admin/nhan-vien", "/admin/nhat-ky", "/admin/api"];
export const isOwnerOnlyPath = (p: string) => OWNER_ONLY_PATHS.some((x) => p === x || p.startsWith(x + "/"));
