"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, Download, Info, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import {
  type CaiDatVai, type Canh, type GioiTinh, type Mau, MAU,
  caiDatMacDinh, cauLenh, docKichBan, kiemLoi, soGiay, vaiCua, xuatMarkdown,
} from "@/lib/flow-mau";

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

export function FlowVideoTool({ mauBanDau }: { mauBanDau?: string }) {
  const dau = MAU.find((m) => m.id === mauBanDau) ?? MAU[0];
  const [mau, setMau] = useState<Mau>(dau);
  const [text, setText] = useState(dau.mau);
  const [cd, setCd] = useState<CaiDatVai>(() => caiDatMacDinh(dau));
  const [canh, setCanh] = useState<Canh[]>(() => docKichBan(dau, dau.mau, caiDatMacDinh(dau)));

  const tong = useMemo(() => canh.reduce((s, c) => s + soGiay(mau, c.thoai), 0), [canh, mau]);
  const soLoi = useMemo(() => canh.reduce((s, c) => s + kiemLoi(mau, c).length, 0), [canh, mau]);

  const chonMau = (m: Mau) => {
    const moi = caiDatMacDinh(m);
    setMau(m);
    setText(m.mau);
    setCd(moi);
    setCanh(docKichBan(m, m.mau, moi));
    const url = new URL(window.location.href);
    url.searchParams.set("mau", m.id);
    window.history.replaceState(null, "", url);
  };

  const sua = (i: number, patch: Partial<Canh>) =>
    setCanh((cs) => cs.map((c, k) => (k === i ? { ...c, ...patch } : c)));

  const taiVe = () => {
    const blob = new Blob([xuatMarkdown(mau, canh, cd)], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `cau-lenh-flow-${mau.id}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const nhanVai = mau.vaiTro.map((v) => v.tienTo[0].toUpperCase());

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-semibold">1. Chọn mẫu video</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MAU.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => chonMau(m)}
              aria-pressed={m.id === mau.id}
              className={`rounded-xl border p-4 text-left shadow-sm transition ${
                m.id === mau.id ? "border-primary bg-primary/5 ring-primary/30 ring-2" : "bg-card hover:border-primary/50"
              }`}
            >
              <p className="text-sm font-semibold">{m.ten}</p>
              <p className="text-muted-foreground mt-1 text-xs leading-relaxed">{m.moTa}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-card rounded-xl border p-5 shadow-sm md:p-6">
        <h2 className="text-lg font-semibold">2. {mau.coThoai ? "Dán kịch bản" : "Mô tả từng cảnh"}</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {!mau.coThoai ? (
            <>Mỗi dòng là một cảnh (khoảng {soGiay(mau, "")} giây). Ghi ngắn người mẫu làm gì, công cụ tự viết câu lệnh. Video không lời, lồng nhạc khi dựng.</>
          ) : mau.vaiTro.length > 1 ? (
            <>
              Mỗi lượt nói một dòng, mở đầu bằng{" "}
              {mau.vaiTro.map((v, i) => (
                <span key={v.key}>
                  {i > 0 && " hoặc "}
                  <b>{nhanVai[i]}:</b> ({v.nhan.toLowerCase()})
                </span>
              ))}
              . Câu dài quá 30 chữ sẽ tự tách thành nhiều cảnh. Viết số bằng chữ, không ghi tên nền tảng.
            </>
          ) : (
            <>Mỗi câu hoặc ý một dòng, không cần nhãn. Câu dài quá 30 chữ sẽ tự tách. Viết số bằng chữ, không ghi tên nền tảng.</>
          )}
        </p>
        {mau.ghiChu && (
          <p className="bg-primary/5 mt-3 flex gap-2 rounded-md p-3 text-sm">
            <Info className="text-primary mt-0.5 size-4 shrink-0" />
            {mau.ghiChu}
          </p>
        )}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={9}
          aria-label="Kịch bản"
          className="bg-background focus:border-primary focus:ring-primary/20 mt-4 w-full rounded-md border p-3 text-sm leading-relaxed outline-none focus:ring-2"
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {mau.vaiTro.map((v) => (
            <div key={v.key} className="grid grid-cols-[1fr_auto] items-end gap-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium">Tên nhân vật {v.nhan.toLowerCase()} trên Flow</span>
                <input
                  className={inputClass}
                  value={cd[v.key]?.ten ?? ""}
                  onChange={(e) => setCd({ ...cd, [v.key]: { ...cd[v.key], ten: e.target.value } })}
                />
              </label>
              <select
                value={cd[v.key]?.gioi ?? v.gioi}
                onChange={(e) => setCd({ ...cd, [v.key]: { ...cd[v.key], gioi: e.target.value as GioiTinh } })}
                className="bg-background h-10 rounded-md border px-2 text-sm"
                aria-label={`Giới tính ${v.nhan}`}
              >
                <option value="nu">Nữ</option>
                <option value="nam">Nam</option>
              </select>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" onClick={() => setCanh(docKichBan(mau, text, cd))}>
            <Wand2 className="size-4" /> Tạo câu lệnh
          </Button>
          <Button type="button" variant="ghost" onClick={() => setText("")}>Xóa trắng</Button>
          <Button type="button" variant="ghost" onClick={() => setText(mau.mau)}>Dùng kịch bản mẫu</Button>
        </div>
      </section>

      {canh.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">3. Câu lệnh từng cảnh</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                {canh.length} cảnh · tổng {tong} giây · ước <b className="text-foreground">{tong} tín dụng</b> (Omni 1.2 Flash
                360p, 1 tín dụng/giây)
                {soLoi > 0 && <span className="text-danger"> · {soLoi} chỗ cần sửa</span>}
              </p>
            </div>
            <div className="flex gap-2">
              <NutCopy text={xuatMarkdown(mau, canh, cd)} label="Chép tất cả" />
              <Button type="button" variant="outline" size="sm" onClick={taiVe}>
                <Download className="size-3.5" /> Tải file .md
              </Button>
            </div>
          </div>

          {canh.map((c, i) => {
            const loi = kiemLoi(mau, c);
            const v = vaiCua(mau, c.vai);
            const lenh = cauLenh(mau, c, cd);
            return (
              <article key={`${mau.id}-${i}`} className="bg-card rounded-xl border p-4 shadow-sm md:p-5">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="bg-muted rounded px-2 py-0.5 font-mono text-xs">{c.id}</span>
                  <span className="font-medium">@{cd[v.key]?.ten || v.tenMacDinh}</span>
                  <span className="text-muted-foreground">· {soGiay(mau, c.thoai)} giây</span>
                  <select
                    value={c.kieu}
                    onChange={(e) => sua(i, { kieu: e.target.value })}
                    className="bg-background ml-auto h-8 rounded-md border px-2 text-xs"
                    aria-label="Kiểu cảnh"
                  >
                    {v.hanhDong.map((h) => (
                      <option key={h.v} value={h.v}>{h.label}</option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={c.thoai}
                  onChange={(e) => sua(i, { thoai: e.target.value })}
                  rows={2}
                  className="bg-background mt-3 w-full rounded-md border p-2 text-sm outline-none"
                  aria-label={mau.coThoai ? "Lời thoại" : "Mô tả cảnh"}
                />
                {loi.length > 0 && (
                  <ul className="text-danger mt-2 space-y-0.5 text-xs">
                    {loi.map((l) => (
                      <li key={l} className="flex gap-1"><AlertTriangle className="mt-0.5 size-3 shrink-0" />{l}</li>
                    ))}
                  </ul>
                )}
                <div className="bg-muted/60 mt-3 rounded-md p-3 font-mono text-xs leading-relaxed break-words">{lenh}</div>
                <div className="mt-2 flex justify-end">
                  <NutCopy text={lenh} label="Chép câu lệnh" />
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
