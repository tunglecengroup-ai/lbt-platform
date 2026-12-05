"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, Download, Mic, UserRound, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import {
  type Ai, type Canh, type Kieu, KIEU_CG, KIEU_MC, MAU_KICH_BAN,
  cauLenh, docKichBan, kiemLoi, soGiay, xuatMarkdown,
} from "@/lib/phong-van";

function NutCopy({ text, label = "Sao chép" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setOk(true);
        setTimeout(() => setOk(false), 1500);
      }}
    >
      {ok ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {ok ? "Đã chép" : label}
    </Button>
  );
}

export function PhongVanTool() {
  const [text, setText] = useState(MAU_KICH_BAN);
  const [canh, setCanh] = useState<Canh[]>(() => docKichBan(MAU_KICH_BAN));
  const [ten, setTen] = useState<Record<Ai, string>>({ mc: "MC Lan", cg: "Chuyen gia Tung" });

  const tong = useMemo(() => canh.reduce((s, c) => s + soGiay(c.thoai), 0), [canh]);
  const soLoi = useMemo(() => canh.reduce((s, c) => s + kiemLoi(c).length, 0), [canh]);

  const sua = (i: number, patch: Partial<Canh>) =>
    setCanh((cs) => cs.map((c, k) => (k === i ? { ...c, ...patch } : c)));

  const taiVe = () => {
    const blob = new Blob([xuatMarkdown(canh, ten)], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cau-lenh-flow-phong-van.md";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-8">
      <section className="bg-card rounded-xl border p-5 shadow-sm md:p-6">
        <h2 className="text-lg font-semibold">1. Dán kịch bản</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Mỗi lượt nói một dòng, mở đầu bằng <b>MC:</b> (người hỏi) hoặc <b>CG:</b> (chuyên gia). Câu dài quá 30 chữ sẽ tự
          tách thành nhiều cảnh. Viết số bằng chữ, không ghi tên nền tảng (Flow hay chặn).
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          className="bg-background focus:border-primary focus:ring-primary/20 mt-4 w-full rounded-md border p-3 text-sm leading-relaxed outline-none focus:ring-2"
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Tên nhân vật người hỏi trên Flow</span>
            <input className={inputClass} value={ten.mc} onChange={(e) => setTen({ ...ten, mc: e.target.value })} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Tên nhân vật chuyên gia trên Flow</span>
            <input className={inputClass} value={ten.cg} onChange={(e) => setTen({ ...ten, cg: e.target.value })} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" onClick={() => setCanh(docKichBan(text))}>
            <Wand2 className="size-4" /> Tạo câu lệnh
          </Button>
          <Button type="button" variant="ghost" onClick={() => setText("")}>Xóa trắng</Button>
        </div>
      </section>

      {canh.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">2. Câu lệnh từng cảnh</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                {canh.length} cảnh · tổng {tong} giây · ước <b className="text-foreground">{tong} tín dụng</b> (Omni 1.2 Flash
                360p, 1 tín dụng/giây)
                {soLoi > 0 && <span className="text-danger"> · {soLoi} chỗ cần sửa</span>}
              </p>
            </div>
            <div className="flex gap-2">
              <NutCopy text={xuatMarkdown(canh, ten)} label="Chép tất cả" />
              <Button type="button" variant="outline" size="sm" onClick={taiVe}>
                <Download className="size-3.5" /> Tải file .md
              </Button>
            </div>
          </div>

          {canh.map((c, i) => {
            const loi = kiemLoi(c);
            const ds = c.ai === "mc" ? KIEU_MC : KIEU_CG;
            return (
              <article key={i} className="bg-card rounded-xl border p-4 shadow-sm md:p-5">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="bg-muted rounded px-2 py-0.5 font-mono text-xs">{c.id}</span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    {c.ai === "mc" ? <Mic className="size-4" /> : <UserRound className="size-4" />}@{ten[c.ai]}
                  </span>
                  <span className="text-muted-foreground">· {soGiay(c.thoai)} giây</span>
                  <select
                    value={c.kieu}
                    onChange={(e) => sua(i, { kieu: e.target.value as Kieu })}
                    className="bg-background ml-auto h-8 rounded-md border px-2 text-xs"
                    aria-label="Kiểu cảnh"
                  >
                    {ds.map((k) => (
                      <option key={k.v} value={k.v}>{k.label}</option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={c.thoai}
                  onChange={(e) => sua(i, { thoai: e.target.value })}
                  rows={2}
                  className="bg-background mt-3 w-full rounded-md border p-2 text-sm outline-none"
                  aria-label="Lời thoại"
                />
                {loi.length > 0 && (
                  <ul className="text-danger mt-2 space-y-0.5 text-xs">
                    {loi.map((l) => (
                      <li key={l} className="flex gap-1"><AlertTriangle className="mt-0.5 size-3 shrink-0" />{l}</li>
                    ))}
                  </ul>
                )}
                <div className="bg-muted/60 mt-3 rounded-md p-3 font-mono text-xs leading-relaxed break-words">{cauLenh(c)}</div>
                <div className="mt-2 flex justify-end">
                  <NutCopy text={cauLenh(c)} label="Chép câu lệnh" />
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
