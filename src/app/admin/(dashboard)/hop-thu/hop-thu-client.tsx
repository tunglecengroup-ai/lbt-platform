"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Phone, RefreshCw, Search, Send, MessageSquare, MessagesSquare } from "lucide-react";
import { cn, timeAgo } from "@/lib/utils";

type Kenh = "facebook" | "zalo" | "tiktok" | "instagram";
type HoiThoai = {
  id: string; pageId: string; pageTen: string; kenh: Kenh; loai: "INBOX" | "COMMENT"; ten: string; avatar: string | null;
  khachId: string | null; snippet: string; capNhat: string; daXem: boolean; sdt: string[]; tags: string[]; postId: string | null;
};
type Tin = { id: string; tuPage: boolean; nguoi: string; noiDung: string; luc: string; tep: { loai: string; url: string | null; ten: string | null }[] };
type Hub = { id: string; ho_ten: string | null; sdt: string | null; email: string | null; giai_doan: string; tong_chi_tieu: number | null; nhan: string[] | null } | null;

const KENH: Record<Kenh, { ten: string; mau: string }> = {
  facebook: { ten: "Fanpage", mau: "bg-blue-600" },
  zalo: { ten: "Zalo", mau: "bg-sky-500" },
  tiktok: { ten: "TikTok", mau: "bg-neutral-900 dark:bg-neutral-100 dark:text-neutral-900" },
  instagram: { ten: "Instagram", mau: "bg-pink-600" },
};
const MAU_CAU_MAC_DINH = [
  "Dạ em chào anh/chị ạ, anh/chị đang quan tâm khóa học nào để em gửi thông tin chi tiết ạ?",
  "Anh/chị để lại SĐT giúp em, bên em gọi tư vấn kỹ hơn trong hôm nay nhé ạ.",
  "Dạ em gửi anh/chị link đăng ký: https://hoc.lebatung.com",
  "Em cảm ơn anh/chị ạ ❤️",
];
const key = (h: Pick<HoiThoai, "pageId" | "id">) => `${h.pageId}::${h.id}`;

function KenhBadge({ kenh }: { kenh: Kenh }) {
  const k = KENH[kenh] ?? KENH.facebook;
  return <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold text-white", k.mau)}>{k.ten}</span>;
}

export function HopThu() {
  const [ds, setDs] = useState<HoiThoai[]>([]);
  const [loiKenh, setLoiKenh] = useState<string[]>([]);
  const [dangTai, setDangTai] = useState(true);
  const [loc, setLoc] = useState<{ kenh: Kenh | "all"; loai: "all" | "INBOX" | "COMMENT"; chuaXem: boolean; q: string }>({ kenh: "all", loai: "all", chuaXem: false, q: "" });
  const [chon, setChon] = useState<string | null>(null);
  const [tin, setTin] = useState<Tin[]>([]);
  const [hub, setHub] = useState<Hub>(null);
  const [loiTin, setLoiTin] = useState("");
  const [soan, setSoan] = useState("");
  const [dangGui, setDangGui] = useState(false);
  // Mẫu câu chỉ hiện sau khi chọn hội thoại -> đọc localStorage lúc khởi tạo không lệch hydrate
  const [mauCau, setMauCau] = useState<string[]>(() => {
    if (typeof window === "undefined") return MAU_CAU_MAC_DINH;
    try {
      const s = JSON.parse(localStorage.getItem("hop-thu-mau-cau") ?? "null");
      return Array.isArray(s) && s.length ? s : MAU_CAU_MAC_DINH;
    } catch {
      return MAU_CAU_MAC_DINH;
    }
  });
  const cuoi = useRef<HTMLDivElement>(null);

  const taiDs = useCallback(async () => {
    try {
      const r = await fetch("/admin/hop-thu/du-lieu?ngay=7", { cache: "no-store" });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setDs(j.hoiThoai ?? []);
      setLoiKenh(j.loi ?? []);
    } catch (e) {
      setLoiKenh([(e as Error).message]);
    } finally {
      setDangTai(false);
    }
  }, []);

  useEffect(() => {
    const dau = setTimeout(taiDs, 0);
    const t = setInterval(() => document.visibilityState === "visible" && taiDs(), 20_000);
    return () => { clearTimeout(dau); clearInterval(t); };
  }, [taiDs]);

  const ht = useMemo(() => ds.find((h) => key(h) === chon) ?? null, [ds, chon]);

  const taiTin = useCallback(async (h: HoiThoai) => {
    const q = new URLSearchParams({ page: h.pageId, conv: h.id, khach: h.khachId ?? "", sdt: h.sdt.join(",") });
    try {
      const r = await fetch(`/admin/hop-thu/tin?${q}`, { cache: "no-store" });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setTin(j.tin ?? []);
      setHub(j.hub ?? null);
      setLoiTin("");
    } catch (e) {
      setLoiTin((e as Error).message);
    }
  }, []);

  useEffect(() => {
    if (!ht) return;
    const dau = setTimeout(() => taiTin(ht), 0);
    const t = setInterval(() => document.visibilityState === "visible" && taiTin(ht), 8_000);
    return () => { clearTimeout(dau); clearInterval(t); };
    // chỉ chạy lại khi đổi hội thoại
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chon]);

  useEffect(() => cuoi.current?.scrollIntoView({ block: "end" }), [tin.length]);

  const loc_ = useMemo(() => {
    const q = loc.q.trim().toLowerCase();
    return ds.filter(
      (h) =>
        (loc.kenh === "all" || h.kenh === loc.kenh) &&
        (loc.loai === "all" || h.loai === loc.loai) &&
        (!loc.chuaXem || !h.daXem) &&
        (!q || h.ten.toLowerCase().includes(q) || h.snippet.toLowerCase().includes(q) || h.sdt.some((s) => s.includes(q))),
    );
  }, [ds, loc]);

  const dem = useMemo(() => {
    const d: Record<string, number> = { all: 0 };
    for (const h of ds) if (!h.daXem) { d.all++; d[h.kenh] = (d[h.kenh] ?? 0) + 1; }
    return d;
  }, [ds]);

  async function gui() {
    if (!ht || !soan.trim() || dangGui) return;
    setDangGui(true);
    const binhLuanId = ht.loai === "COMMENT" ? [...tin].reverse().find((m) => !m.tuPage)?.id ?? null : null;
    try {
      const r = await fetch("/admin/hop-thu/tin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: ht.pageId, conv: ht.id, noi_dung: soan.trim(), binh_luan_id: binhLuanId }),
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setSoan("");
      await taiTin(ht);
    } catch (e) {
      alert(`Chưa gửi được: ${(e as Error).message}`);
    } finally {
      setDangGui(false);
    }
  }

  function luuMauCau(next: string[]) {
    setMauCau(next);
    localStorage.setItem("hop-thu-mau-cau", JSON.stringify(next));
  }

  const nut = (on: boolean) => cn("rounded-full border px-2.5 py-1 text-xs", on ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted");

  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-0 border-t lg:h-[calc(100dvh-77px)] lg:border-t-0">
      {/* Cột 1: danh sách */}
      <aside className={cn("flex w-full min-h-0 flex-col border-r md:w-80 lg:w-96", ht && "hidden md:flex")}>
        <div className="space-y-2 border-b p-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="text-muted-foreground absolute top-2.5 left-2 size-4" />
              <input
                value={loc.q}
                onChange={(e) => setLoc({ ...loc, q: e.target.value })}
                placeholder="Tìm tên, nội dung, SĐT"
                className="bg-background focus:border-primary h-9 w-full rounded-md border pr-2 pl-8 text-sm outline-none"
              />
            </div>
            <button onClick={() => { setDangTai(true); taiDs(); }} className="hover:bg-muted rounded-md border p-2" title="Tải lại">
              <RefreshCw className={cn("size-4", dangTai && "animate-spin")} />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["all", "facebook", "zalo", "tiktok"] as const).map((k) => (
              <button key={k} className={nut(loc.kenh === k)} onClick={() => setLoc({ ...loc, kenh: k })}>
                {k === "all" ? "Tất cả" : KENH[k].ten}
                {dem[k] ? ` · ${dem[k]}` : ""}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["all", "INBOX", "COMMENT"] as const).map((l) => (
              <button key={l} className={nut(loc.loai === l)} onClick={() => setLoc({ ...loc, loai: l })}>
                {l === "all" ? "Inbox + bình luận" : l === "INBOX" ? "Inbox" : "Bình luận"}
              </button>
            ))}
            <button className={nut(loc.chuaXem)} onClick={() => setLoc({ ...loc, chuaXem: !loc.chuaXem })}>Chưa xem</button>
          </div>
        </div>
        {loiKenh.length > 0 && (
          <div className="border-b bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            {loiKenh.map((l) => <p key={l}>⚠ {l}</p>)}
          </div>
        )}
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {loc_.map((h) => (
            <li key={key(h)}>
              <button
                onClick={() => { if (chon !== key(h)) { setTin([]); setHub(null); setLoiTin(""); } setChon(key(h)); }}
                className={cn("hover:bg-muted/60 flex w-full gap-3 border-b px-3 py-2.5 text-left", chon === key(h) && "bg-muted")}
              >
                <div className="bg-muted relative size-10 shrink-0 overflow-hidden rounded-full">
                  {h.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={h.avatar} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-sm font-semibold">{h.ten.slice(0, 1)}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={cn("truncate text-sm", !h.daXem && "font-semibold")}>{h.ten}</span>
                    {h.sdt.length > 0 && <Phone className="size-3 shrink-0 text-emerald-600" />}
                    <span className="text-muted-foreground ml-auto shrink-0 text-[11px]">{timeAgo(h.capNhat)}</span>
                  </div>
                  <p className={cn("truncate text-xs", h.daXem ? "text-muted-foreground" : "text-foreground")}>{h.snippet || "…"}</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <KenhBadge kenh={h.kenh} />
                    <span className="text-muted-foreground flex items-center gap-0.5 text-[10px]">
                      {h.loai === "COMMENT" ? <MessageSquare className="size-3" /> : <MessagesSquare className="size-3" />}
                      {h.loai === "COMMENT" ? "Bình luận" : "Inbox"}
                    </span>
                    {!h.daXem && <span className="ml-auto size-2 rounded-full bg-red-500" />}
                  </div>
                </div>
              </button>
            </li>
          ))}
          {!dangTai && loc_.length === 0 && <li className="text-muted-foreground p-6 text-center text-sm">Không có hội thoại nào (7 ngày gần nhất).</li>}
        </ul>
      </aside>

      {/* Cột 2: khung chat */}
      <section className={cn("flex min-h-0 min-w-0 flex-1 flex-col", !ht && "hidden md:flex")}>
        {!ht ? (
          <div className="text-muted-foreground m-auto text-sm">Chọn một hội thoại bên trái để trả lời.</div>
        ) : (
          <>
            <header className="flex items-center gap-3 border-b px-4 py-2.5">
              <button className="md:hidden" onClick={() => setChon(null)}><ArrowLeft className="size-5" /></button>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{ht.ten}</p>
                <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <KenhBadge kenh={ht.kenh} /> {ht.pageTen} · {ht.loai === "COMMENT" ? "Bình luận" : "Inbox"}
                </p>
              </div>
              <a href={`https://pages.fm/${ht.pageId}?c_id=${encodeURIComponent(ht.id)}`} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs">
                Pancake <ExternalLink className="size-3" />
              </a>
            </header>
            <div className="bg-muted/30 min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
              {loiTin && <p className="text-xs text-red-600">⚠ {loiTin}</p>}
              {tin.map((m) => (
                <div key={m.id} className={cn("flex", m.tuPage ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[78%] rounded-2xl px-3 py-2 text-sm shadow-sm", m.tuPage ? "bg-primary text-primary-foreground" : "bg-background")}>
                    {m.noiDung && <p className="break-words whitespace-pre-wrap">{m.noiDung}</p>}
                    {m.tep.map((t, i) =>
                      t.url && /photo|image|sticker/.test(t.loai) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={i} src={t.url} alt="" className="mt-1 max-h-60 rounded-lg" />
                      ) : (
                        <a key={i} href={t.url ?? "#"} target="_blank" rel="noreferrer" className="mt-1 block text-xs underline">
                          [{t.loai}] {t.ten ?? "tệp đính kèm"}
                        </a>
                      ),
                    )}
                    <p className={cn("mt-1 text-[10px]", m.tuPage ? "text-primary-foreground/70" : "text-muted-foreground")}>
                      {m.tuPage ? `${m.nguoi} · ` : ""}
                      {new Date(m.luc).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={cuoi} />
            </div>
            <div className="border-t p-3">
              <div className="mb-2 flex gap-1.5 overflow-x-auto">
                {mauCau.map((c, i) => (
                  <button
                    key={i}
                    title="Bấm để chèn · chuột phải để xóa mẫu"
                    onClick={() => setSoan((s) => (s ? `${s} ${c}` : c))}
                    onContextMenu={(e) => { e.preventDefault(); if (confirm("Xóa mẫu câu này?")) luuMauCau(mauCau.filter((_, j) => j !== i)); }}
                    className="hover:bg-muted max-w-56 shrink-0 truncate rounded-full border px-2.5 py-1 text-xs"
                  >
                    {c}
                  </button>
                ))}
                <button
                  onClick={() => soan.trim() && luuMauCau([...mauCau, soan.trim()])}
                  className="text-muted-foreground hover:bg-muted shrink-0 rounded-full border border-dashed px-2.5 py-1 text-xs"
                  title="Lưu nội dung đang soạn thành mẫu câu"
                >
                  + Lưu mẫu
                </button>
              </div>
              <div className="flex items-end gap-2">
                <textarea
                  value={soan}
                  onChange={(e) => setSoan(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); gui(); } }}
                  rows={2}
                  placeholder={ht.loai === "COMMENT" ? "Trả lời bình luận… (Enter gửi, Shift+Enter xuống dòng)" : "Nhắn tin… (Enter gửi, Shift+Enter xuống dòng)"}
                  className="bg-background focus:border-primary min-h-11 flex-1 resize-none rounded-md border px-3 py-2 text-sm outline-none"
                />
                <button onClick={gui} disabled={dangGui || !soan.trim()} className="bg-primary text-primary-foreground flex h-11 items-center gap-1.5 rounded-md px-4 text-sm font-medium disabled:opacity-50">
                  <Send className="size-4" /> {dangGui ? "Đang gửi" : "Gửi"}
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Cột 3: thông tin khách */}
      {ht && (
        <aside className="hidden w-72 shrink-0 space-y-4 overflow-y-auto border-l p-4 text-sm xl:block">
          <div>
            <p className="font-semibold">{ht.ten}</p>
            <p className="text-muted-foreground text-xs">{KENH[ht.kenh]?.ten} · {ht.pageTen}</p>
          </div>
          {ht.sdt.length > 0 && (
            <div>
              <p className="text-muted-foreground mb-1 text-xs">SĐT khách để lại</p>
              {ht.sdt.map((s) => <a key={s} href={`tel:${s}`} className="block font-medium text-emerald-700">{s}</a>)}
            </div>
          )}
          {ht.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">{ht.tags.map((t) => <span key={t} className="bg-muted rounded px-1.5 py-0.5 text-xs">{t}</span>)}</div>
          )}
          <div className="rounded-lg border p-3">
            <p className="text-muted-foreground mb-1 text-xs">Hồ sơ LBT Hub</p>
            {hub ? (
              <>
                <p className="font-medium">{hub.ho_ten || "(không tên)"}</p>
                <p className="text-xs">{hub.sdt ?? ""} {hub.email ? `· ${hub.email}` : ""}</p>
                <p className="mt-1 text-xs">Giai đoạn: <b>{hub.giai_doan}</b> · Đã chi: {new Intl.NumberFormat("vi-VN").format(hub.tong_chi_tieu ?? 0)}₫</p>
                <Link href={`/admin/khach/${hub.id}`} className="text-primary mt-2 inline-block text-xs underline">Mở hồ sơ & dòng thời gian →</Link>
              </>
            ) : (
              <p className="text-muted-foreground text-xs">Chưa khớp hồ sơ (khách chưa để lại SĐT hoặc chưa vào Hub).</p>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
