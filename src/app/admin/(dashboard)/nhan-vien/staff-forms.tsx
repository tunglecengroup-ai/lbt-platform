"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { createStaff, resetStaffPassword, type StaffState } from "./actions";

function Credentials({ s }: { s: StaffState }) {
  if (s.error) return <p className="text-danger bg-danger-soft mt-3 rounded-md px-3 py-2 text-sm">{s.error}</p>;
  if (!s.password) return null;
  return (
    <div className="bg-success-soft border-success/20 mt-3 rounded-md border px-3 py-2 text-sm">
      <p className="font-medium">{s.message} — gửi cho nhân viên (chỉ hiện 1 lần):</p>
      <p className="mt-1 font-mono">
        Tên đăng nhập: <b>{s.username}</b> · Mật khẩu: <b>{s.password}</b>
      </p>
    </div>
  );
}

export function CreateStaffForm() {
  const [state, action, pending] = useActionState(createStaff, {} as StaffState);
  return (
    <form action={action}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Họ tên">
          <input name="full_name" required className={inputClass} placeholder="Nguyễn Văn A" />
        </Field>
        <Field label="Tên đăng nhập" hint="chữ thường không dấu, vd: nv.lan">
          <input name="username" required className={inputClass} autoCapitalize="none" />
        </Field>
        <Field label="Mật khẩu" hint="Bỏ trống = tự tạo ngẫu nhiên">
          <input name="password" className={inputClass} autoComplete="new-password" />
        </Field>
      </div>
      <Button type="submit" disabled={pending} className="mt-3">
        {pending ? "Đang tạo…" : "Tạo tài khoản nhân viên"}
      </Button>
      <Credentials s={state} />
    </form>
  );
}

export function ResetPasswordForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(resetStaffPassword, {} as StaffState);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "…" : "Đặt lại mật khẩu"}
      </Button>
      <Credentials s={state} />
    </form>
  );
}
