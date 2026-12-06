"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CornerUpLeft, ExternalLink, Mail, MessageCircle, Phone, RefreshCw, Search, SendHorizontal, Settings, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Kenh = "facebook" | "zalo" | "tiktok" | "instagram";
type HoiThoai = {
  id: string; pageId: string; pageTen: string; kenh: Kenh; loai: "INBOX" | "COMMENT"; ten: string; avatar: string | null;
  khachId: string | null; snippet: string; capNhat: string; daXem: boolean; sdt: string[]; tags: string[]; postId: string | null;
  pageTraLoiCuoi: boolean; nguoiTraLoi: string | null; chuaDoc: number; trangThai: "mo" | "xong"; hubId: string | null; ngoai24h: boolean;
};
type Tep =
  | { loai: "ad"; adId: string; anh: string | null; moTa: string; url: string | null }
  | { loai: "bai"; tieuDe: string; moTa: string; anh: string | null; url: string | null }
  | { loai: "anh"; url: string }
  | { loai: "trich"; nguoi: string; noiDung: string }
  | { loai: "tep"; ten: string; url: string | null };
type Tin = { id: string; tuPage: boolean; nguoi: string; noiDung: string; luc: string; tep: Tep[]; cha: string | null; an: boolean; daXoa: boolean; daThich: boolean };
type Cho = { id: string; noiDung: string; nguoi: string | null; trangThai: string; loi: string | null; luc: string };
type Bai = { noi_dung: string | null; anh: string | null; link: string | null } | null;
type Hub = { id: string; ho_ten: string | null; sdt: string | null; email: string | null; giai_doan: string; tong_chi_tieu: number | null } | null;

const KENH: Record<Kenh, { ten: string; mau: string; chu: string }> = {
  facebook: { ten: "Fanpage", mau: "bg-[#1877f2]", chu: "f" },
  zalo: { ten: "Zalo", mau: "bg-[#0068ff]", chu: "Z" },
  tiktok: { ten: "TikTok", mau: "bg-black", chu: "♪" },
  instagram: { ten: "Instagram", mau: "bg-pink-600", chu: "ig" },
};
// Dải mẫu câu nhiều màu (giống dải thẻ của Pancake)
const MAU_DAI = ["bg-[#9aa0ae]", "bg-[#b494c9]", "bg-[#8fa6e0]", "bg-[#83c09a]", "bg-[#9cc4e8]", "bg-[#d98b8b]", "bg-[#d9b36b]", "bg-[#7fbfb8]"];
const MAU_AVATAR = ["bg-rose-400", "bg-amber-400", "bg-emerald-500", "bg-sky-500", "bg-violet-500", "bg-orange-400", "bg-teal-500", "bg-indigo-400"];
const MAU_CAU_MAC_DINH = [
  "Dạ em chào anh/chị ạ, anh/chị đang quan tâm khóa học nào để em gửi thông tin chi tiết ạ?",
  "Anh/chị để lại SĐT giúp em, bên em gọi tư vấn kỹ hơn trong hôm nay nhé ạ.",
  "Dạ em gửi anh/chị link đăng ký: https://hoc.lebatung.com",
  "Anh/chị check inbox giúp em nhé, em gửi thông tin chi tiết rồi ạ.",
  "Em cảm ơn anh/chị ạ ❤️",
];
const key = (h: Pick<HoiThoai, "id">) => h.id;
const ngayVN = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
const gioVN = (d: Date) => d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });

/** 15:07 · 15:07 hôm qua · 04.12 */
function gioDs(iso: string) {
  const d = new Date(iso);
  const nay = new Date();
  const hqua = new Date(nay.getTime() - 86400_000);
  if (ngayVN(d) === ngayVN(nay)) return gioVN(d);
  if (ngayVN(d) === ngayVN(hqua)) return `${gioVN(d)} hôm qua`;
  const [, m, dd] = ngayVN(d).split("-");
  return `${dd}.${m}`;
}
function nhanNgay(iso: string) {
  const d = new Date(iso);
  const nay = new Date();
  if (ngayVN(d) === ngayVN(nay)) return "Hôm nay";
  if (ngayVN(d) === ngayVN(new Date(nay.getTime() - 86400_000))) return "Hôm qua";
  const [y, m, dd] = ngayVN(d).split("-");
  return `${dd}/${m}/${y}`;
}

function AnhKhach({ h, size = 48 }: { h: Pick<HoiThoai, "ten" | "avatar" | "kenh">; size?: number }) {
  const mau = MAU_AVATAR[[...h.ten].reduce((s, c) => s + c.charCodeAt(0), 0) % MAU_AVATAR.length];
  const k = KENH[h.kenh] ?? KENH.facebook;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {h.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={h.avatar} alt="" className="size-full rounded-full object-cover" />
      ) : (
        <span className={cn("flex size-full items-center justify-center rounded-full font-semibold text-white", mau)} style={{ fontSize: size / 2.6 }}>
          {h.ten.trim().split(/\s+/).pop()?.slice(0, 1).toUpperCase() ?? "?"}
        </span>
      )}
      <span className={cn("absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full border-2 border-white text-[8px] font-bold text-white", k.mau)} title={k.ten}>
        {k.chu}
      </span>
    </div>
  );
}

function TepView({ t, tuPage }: { t: Tep; tuPage: boolean }) {
  if (t.loai === "ad")
    return (
      <div className="w-72 overflow-hidden rounded-xl border border-amber-200 bg-[#fdf8e4] text-neutral-900 shadow-sm">
        <div className="flex items-center gap-2 px-3 py-2 text-xs text-neutral-600">
          <span className="font-bold text-[#0866ff]">∞</span> Ad ID: {t.adId}
          {t.url && <a href={t.url} target="_blank" rel="noreferrer" className="ml-auto"><ExternalLink className="size-3.5" /></a>}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {t.anh && <img src={t.anh} alt="" className="max-h-56 w-full object-cover" />}
        {t.moTa && <p className="line-clamp-3 px-3 py-2 text-sm">{t.moTa}</p>}
      </div>
    );
  if (t.loai === "bai")
    return (
      <a href={t.url ?? "#"} target="_blank" rel="noreferrer" className="block w-80 overflow-hidden rounded-xl border bg-white text-neutral-900 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {t.anh && <img src={t.anh} alt="" className="max-h-56 w-full object-cover" />}
        <div className="px-3 py-2">
          {t.tieuDe && <p className="line-clamp-2 text-sm font-medium">{t.tieuDe}</p>}
          {t.moTa && <p className="line-clamp-3 text-xs text-neutral-600">{t.moTa}</p>}
        </div>
      </a>
    );
  if (t.loai === "anh")
    return (
      <a href={t.url} target="_blank" rel="noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={t.url} alt="" className="max-h-64 max-w-64 rounded-xl" />
      </a>
    );
  if (t.loai === "trich")
    return (
      <div className={cn("border-l-2 pl-2 text-xs opacity-80", tuPage ? "border-white/60" : "border-neutral-300")}>
        <b>{t.nguoi}</b>: {t.noiDung}
      </div>
    );
  return (
    <a href={t.url ?? "#"} target="_blank" rel="noreferrer" className="text-xs underline">
      📎 {t.ten}
    </a>
  );
}

export function HopThu({ laChu }: { laChu: boolean }) {
  const [ds, setDs] = useState<HoiThoai[]>([]);
  const [loiKenh, setLoiKenh] = useState<string[]>([]);
  const [dangTai, setDangTai] = useState(true);
  const [loc, setLoc] = useState<{ kenh: Kenh | "all"; loai: "all" | "INBOX" | "COMMENT"; chuaXem: boolean; coSdt: boolean; anXong: boolean; q: string }>({ kenh: "all", loai: "all", chuaXem: false, coSdt: false, anXong: false, q: "" });
  const [bai, setBai] = useState<Bai>(null);
  const [cho, setCho] = useState<Cho[]>([]);
  const [moLoc, setMoLoc] = useState(false);
  const [chon, setChon] = useState<string | null>(null);
  const [tin, setTin] = useState<Tin[]>([]);
  const [hub, setHub] = useState<Hub>(null);
  const [loiTin, setLoiTin] = useState("");
  const [soan, setSoan] = useState("");
  const [dangGui, setDangGui] = useState(false);
  const [traLoi, setTraLoi] = useState<Tin | null>(null); // bình luận đang trả lời
  const [nhanRieng, setNhanRieng] = useState(false);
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
  const oSoan = useRef<HTMLTextAreaElement>(null);

  const taiDs = useCallback(async () => {
    try {
      const r = await fetch("/admin/hop-thu/du-lieu?ngay=30", { cache: "no-store" });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setDs(j.hoiThoai ?? []);
      setLoiKenh(j.loi ?? []);
      const mo = new URLSearchParams(location.search).get("ht");
      if (mo) {
        setChon((c) => c ?? mo);
        history.replaceState(null, "", location.pathname);
      }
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
    try {
      const r = await fetch(`/admin/hop-thu/tin?ht=${h.id}`, { cache: "no-store" });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setTin(j.tin ?? []);
      setHub(j.hub ?? null);
      setBai(j.bai ?? null);
      setCho(j.cho ?? []);
      setDs((d) => d.map((x) => (x.id === h.id && x.chuaDoc ? { ...x, chuaDoc: 0, daXem: true } : x)));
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

  useEffect(() => {
    cuoi.current?.scrollIntoView({ block: "end" });
  }, [tin.length, cho.length]);

  const dsLoc = useMemo(() => {
    const q = loc.q.trim().toLowerCase();
    return ds.filter(
      (h) =>
        (loc.kenh === "all" || h.kenh === loc.kenh) &&
        (loc.loai === "all" || h.loai === loc.loai) &&
        (!loc.chuaXem || !h.daXem) &&
        (!loc.coSdt || h.sdt.length > 0) &&
        (!loc.anXong || h.trangThai !== "xong") &&
        (!q || h.ten.toLowerCase().includes(q) || h.snippet.toLowerCase().includes(q) || h.sdt.some((s) => s.includes(q))),
    );
  }, [ds, loc]);
  const soLoc = (loc.kenh !== "all" ? 1 : 0) + (loc.loai !== "all" ? 1 : 0) + (loc.chuaXem ? 1 : 0) + (loc.coSdt ? 1 : 0) + (loc.anXong ? 1 : 0);

  function chonHt(h: HoiThoai) {
    if (chon !== key(h)) {
      setTin([]);
      setHub(null);
      setBai(null);
      setCho([]);
      setLoiTin("");
      setTraLoi(null);
      setNhanRieng(false);
    }
    setChon(key(h));
  }

  /** Bình luận: mặc định trả lời bình luận mới nhất của khách */
  const binhLuanDich = useMemo(
    () => (ht?.loai === "COMMENT" ? traLoi ?? [...tin].reverse().find((m) => !m.tuPage && !m.daXoa) ?? null : null),
    [ht, tin, traLoi],
  );

  async function gui() {
    if (!ht || !soan.trim() || dangGui) return;
    setDangGui(true);
    try {
      const r = await fetch("/admin/hop-thu/tin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ht: ht.id, noi_dung: soan.trim(), binh_luan_id: binhLuanDich?.id ?? null, nhan_rieng: nhanRieng }),
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setSoan("");
      setTraLoi(null);
      await taiTin(ht);
      taiDs();
    } catch (e) {
      alert(`Chưa gửi được: ${(e as Error).message}`);
    } finally {
      setDangGui(false);
    }
  }

  async function thaoTac(hanhDong: string, tinId?: string) {
    if (!ht) return;
    if (hanhDong === "xoa" && !confirm("Xóa hẳn bình luận này trên Facebook? Không khôi phục được.")) return;
    const r = await fetch("/admin/hop-thu/thao-tac", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ht: ht.id, tin: tinId, hanh_dong: hanhDong }),
    });
    const j = await r.json().catch(() => ({}));
    if (j.error) return alert(j.error);
    if (tinId) await taiTin(ht);
    else {
      await taiDs();
      if (hanhDong === "chua_doc" || hanhDong === "xong") setChon(null);
    }
  }

  function luuMauCau(next: string[]) {
    setMauCau(next);
    localStorage.setItem("hop-thu-mau-cau", JSON.stringify(next));
  }

  const chip = (on: boolean) => cn("rounded-full border px-3 py-1 text-xs", on ? "border-[#4a6cc9] bg-[#4a6cc9] text-white" : "hover:bg-neutral-100 dark:hover:bg-neutral-800");

  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-0 bg-[#eef1f6] p-0 lg:h-[calc(100dvh-77px)] lg:p-3 dark:bg-neutral-950">
      <div className="flex min-h-0 flex-1 overflow-hidden bg-white shadow-sm lg:rounded-xl dark:bg-neutral-900">
        {/* ===== Cột 1: danh sách hội thoại ===== */}
        <aside className={cn("flex w-full min-h-0 flex-col border-r md:w-[360px] lg:w-[400px]", ht && "hidden md:flex")}>
          <div className="relative flex items-center gap-2 p-2.5">
            <div className="relative flex-1">
              <Search className="absolute top-2.5 left-3 size-4 text-neutral-500" />
              <input
                value={loc.q}
                onChange={(e) => setLoc({ ...loc, q: e.target.value })}
                placeholder="Tìm kiếm"
                className="h-9 w-full rounded-md bg-neutral-100 pr-2 pl-9 text-sm outline-none focus:ring-2 focus:ring-[#4a6cc9]/40 dark:bg-neutral-800"
              />
            </div>
            <button onClick={() => setMoLoc((v) => !v)} className={cn("h-9 rounded-md bg-neutral-100 px-3 text-sm dark:bg-neutral-800", soLoc && "text-[#4a6cc9]")}>
              ☰ Lọc theo{soLoc ? ` (${soLoc})` : ""}
            </button>
            <button onClick={() => { setDangTai(true); taiDs(); }} className="h-9 rounded-md bg-neutral-100 px-2.5 dark:bg-neutral-800" title="Tải lại">
              <RefreshCw className={cn("size-4", dangTai && "animate-spin")} />
            </button>
            {laChu && (
              <Link href="/admin/hop-thu/cai-dat" className="flex h-9 items-center rounded-md bg-neutral-100 px-2.5 dark:bg-neutral-800" title="Cài đặt kênh">
                <Settings className="size-4" />
              </Link>
            )}
            {moLoc && (
              <div className="absolute top-12 right-2.5 left-2.5 z-10 space-y-2 rounded-lg border bg-white p-3 shadow-lg dark:bg-neutral-900">
                <div className="flex flex-wrap gap-1.5">
                  {(["all", "facebook", "zalo", "tiktok"] as const).map((k) => (
                    <button key={k} className={chip(loc.kenh === k)} onClick={() => setLoc({ ...loc, kenh: k })}>{k === "all" ? "Mọi kênh" : KENH[k].ten}</button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(["all", "INBOX", "COMMENT"] as const).map((l) => (
                    <button key={l} className={chip(loc.loai === l)} onClick={() => setLoc({ ...loc, loai: l })}>{l === "all" ? "Inbox + bình luận" : l === "INBOX" ? "Inbox" : "Bình luận"}</button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button className={chip(loc.chuaXem)} onClick={() => setLoc({ ...loc, chuaXem: !loc.chuaXem })}>Chưa xem</button>
                  <button className={chip(loc.coSdt)} onClick={() => setLoc({ ...loc, coSdt: !loc.coSdt })}>Có SĐT</button>
                  <button className={chip(loc.anXong)} onClick={() => setLoc({ ...loc, anXong: !loc.anXong })}>Ẩn hội thoại đã xong</button>
                  {soLoc > 0 && <button className="ml-auto text-xs text-neutral-500 underline" onClick={() => setLoc({ ...loc, kenh: "all", loai: "all", chuaXem: false, coSdt: false, anXong: false })}>Bỏ lọc</button>}
                </div>
              </div>
            )}
          </div>
          {loiKenh.length > 0 && (
            <div className="bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              {loiKenh.map((l) => <p key={l}>⚠ {l}</p>)}
              {laChu && <Link href="/admin/hop-thu/cai-dat" className="font-medium underline">Mở Cài đặt kênh →</Link>}
            </div>
          )}
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {dsLoc.map((h) => (
              <li key={key(h)}>
                <button
                  onClick={() => chonHt(h)}
                  className={cn("flex w-full gap-3 px-3 pt-3 text-left", chon === key(h) ? "bg-[#dcebfc] dark:bg-[#1d3150]" : "hover:bg-neutral-50 dark:hover:bg-neutral-800/60")}
                >
                  <AnhKhach h={h} />
                  <div className="min-w-0 flex-1 border-b pb-3">
                    <div className="flex items-baseline gap-2">
                      <span className={cn("truncate text-[15px]", !h.daXem && "font-bold")}>{h.ten}</span>
                      {h.sdt.length > 0 && <Phone className="size-3 shrink-0 text-emerald-600" />}
                      <span className="ml-auto shrink-0 text-xs text-neutral-500">{gioDs(h.capNhat)}</span>
                    </div>
                    <p className={cn("mt-1 flex items-center gap-1 truncate text-sm", h.daXem ? "text-neutral-600 dark:text-neutral-400" : "font-semibold")}>
                      {h.pageTraLoiCuoi && <CornerUpLeft className="size-3.5 shrink-0 text-neutral-400" />}
                      <span className="truncate">{h.snippet || "…"}</span>
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      {h.tags.slice(0, 2).map((t) => <span key={t} className="rounded bg-neutral-100 px-1.5 text-[10px] dark:bg-neutral-800">{t}</span>)}
                      {h.trangThai === "xong" && <span className="flex items-center gap-0.5 text-[10px] text-emerald-600"><Check className="size-3" />Xong</span>}
                      {h.chuaDoc > 0 && <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-semibold text-white">{h.chuaDoc}</span>}
                      <span className="ml-auto text-neutral-400" title={h.loai === "COMMENT" ? "Bình luận" : "Inbox"}>
                        {h.loai === "COMMENT" ? <MessageCircle className="size-[18px]" /> : <Mail className="size-[18px]" />}
                      </span>
                    </div>
                  </div>
                </button>
              </li>
            ))}
            {!dangTai && dsLoc.length === 0 && <li className="p-6 text-center text-sm text-neutral-500">Không có hội thoại nào (30 ngày gần nhất).</li>}
          </ul>
        </aside>

        {/* ===== Cột 2: khung chat ===== */}
        <section className={cn("flex min-h-0 min-w-0 flex-1 flex-col", !ht && "hidden md:flex")}>
          {!ht ? (
            <div className="m-auto text-sm text-neutral-500">Chọn một hội thoại bên trái để trả lời.</div>
          ) : (
            <>
              <header className="flex items-center gap-3 border-b px-4 py-2.5">
                <button className="md:hidden" onClick={() => setChon(null)}><ArrowLeft className="size-5" /></button>
                <AnhKhach h={ht} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[17px] font-medium">{ht.ten}</p>
                  <p className="text-xs text-neutral-500">
                    {KENH[ht.kenh]?.ten} · {ht.pageTen} · {ht.loai === "COMMENT" ? "Bình luận" : "Inbox"}
                    {ht.nguoiTraLoi ? ` · ${ht.nguoiTraLoi} trả lời gần nhất` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => thaoTac("chua_doc")} className="rounded-md border px-2 py-1 text-xs hover:bg-neutral-100 dark:hover:bg-neutral-800">Chưa đọc</button>
                  <button
                    onClick={() => thaoTac(ht.trangThai === "xong" ? "mo" : "xong")}
                    className={cn("flex items-center gap-1 rounded-md border px-2 py-1 text-xs", ht.trangThai === "xong" ? "border-emerald-500 text-emerald-700" : "hover:bg-neutral-100 dark:hover:bg-neutral-800")}
                  >
                    <Check className="size-3.5" /> {ht.trangThai === "xong" ? "Đã xong" : "Xong"}
                  </button>
                </div>
              </header>

              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-[#e9e4df] px-4 py-3 dark:bg-neutral-950">
                {loiTin && <p className="text-xs text-red-600">⚠ {loiTin}</p>}
                {ht.loai === "COMMENT" && bai && (
                  <div className="my-2 flex flex-col items-center gap-1">
                    <span className="text-xs text-neutral-500">Bài viết khách bình luận</span>
                    <TepView t={{ loai: "bai", tieuDe: "", moTa: bai.noi_dung ?? "", anh: bai.anh, url: bai.link }} tuPage={false} />
                  </div>
                )}
                {tin.map((m, i) => {
                  const ngayMoi = i === 0 || nhanNgay(tin[i - 1].luc) !== nhanNgay(m.luc);
                  return (
                    <div key={m.id}>
                      {ngayMoi && (
                        <div className="my-3 flex justify-center">
                          <span className="rounded-md bg-white/80 px-3 py-1 text-sm text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">{nhanNgay(m.luc)}</span>
                        </div>
                      )}
                      {(
                        <div className={cn("flex items-end gap-2", m.tuPage ? "justify-end" : "justify-start")}>
                          {!m.tuPage && <AnhKhach h={{ ten: ht.ten, avatar: ht.avatar, kenh: ht.kenh }} size={30} />}
                          <div className={cn("flex max-w-[70%] flex-col gap-1", m.tuPage ? "items-end" : "items-start")}>
                            {m.tep.filter((t) => t.loai !== "trich").map((t, j) => <TepView key={j} t={t} tuPage={m.tuPage} />)}
                            {(m.noiDung || m.tep.some((t) => t.loai === "trich")) && (
                              <div
                                className={cn(
                                  "rounded-2xl px-3.5 py-2 text-[15px] shadow-sm",
                                  m.tuPage ? "bg-[#4a6cc9] text-white" : "bg-white text-neutral-900",
                                  binhLuanDich?.id === m.id && "ring-2 ring-amber-400",
                                )}
                              >
                                {m.tep.filter((t) => t.loai === "trich").map((t, j) => <TepView key={j} t={t} tuPage={m.tuPage} />)}
                                {m.noiDung && <p className={cn("break-words whitespace-pre-wrap", m.daXoa && "line-through opacity-60")}>{m.noiDung}</p>}
                              </div>
                            )}
                            <span className="flex items-center gap-2 px-1 text-[11px] text-neutral-500">
                              {m.tuPage ? `${m.nguoi} · ` : ""}
                              {gioVN(new Date(m.luc))}
                              {m.daXoa && <span className="text-red-600">đã xóa</span>}
                              {m.an && !m.daXoa && <span className="text-amber-600">đang ẩn</span>}
                              {ht.loai === "COMMENT" && !m.daXoa && (
                                <>
                                  {!m.tuPage && (
                                    <button className="font-medium text-[#4a6cc9] hover:underline" onClick={() => { setTraLoi(m); oSoan.current?.focus(); }}>
                                      Trả lời
                                    </button>
                                  )}
                                  <button className="hover:underline" onClick={() => thaoTac(m.daThich ? "bo_thich" : "thich", m.id)}>{m.daThich ? "Bỏ thích" : "Thích"}</button>
                                  {!m.tuPage && <button className="hover:underline" onClick={() => thaoTac(m.an ? "hien" : "an", m.id)}>{m.an ? "Hiện" : "Ẩn"}</button>}
                                  {laChu && <button className="text-red-600 hover:underline" onClick={() => thaoTac("xoa", m.id)}>Xóa</button>}
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
                {cho.map((g) => (
                  <div key={g.id} className="flex justify-end">
                    <div className="flex max-w-[70%] flex-col items-end gap-1">
                      <div className={cn("rounded-2xl px-3.5 py-2 text-[15px] text-white", g.trangThai === "loi" ? "bg-red-500" : "bg-[#4a6cc9]/60")}>
                        <p className="break-words whitespace-pre-wrap">{g.noiDung}</p>
                      </div>
                      <span className="px-1 text-[11px] text-neutral-500">
                        {g.nguoi} · {g.trangThai === "loi" ? `Lỗi: ${g.loi}` : "đang chờ cầu Zalo gửi…"}
                      </span>
                    </div>
                  </div>
                ))}
                <div ref={cuoi} />
              </div>

              {/* Dải mẫu câu nhiều màu */}
              <div className="flex overflow-x-auto bg-[#e9e4df] dark:bg-neutral-950">
                {mauCau.map((c, i) => (
                  <button
                    key={i}
                    title={`${c}\n(Bấm để chèn · chuột phải để xóa)`}
                    onClick={() => { setSoan((s) => (s ? `${s} ${c}` : c)); oSoan.current?.focus(); }}
                    onContextMenu={(e) => { e.preventDefault(); if (confirm("Xóa mẫu câu này?")) luuMauCau(mauCau.filter((_, j) => j !== i)); }}
                    className={cn("min-w-28 flex-1 truncate border-r border-white/40 px-2 py-1 text-xs text-white", MAU_DAI[i % MAU_DAI.length])}
                  >
                    {c}
                  </button>
                ))}
                <button
                  onClick={() => soan.trim() && luuMauCau([...mauCau, soan.trim()])}
                  className="shrink-0 bg-neutral-500 px-3 py-1 text-xs text-white"
                  title="Lưu nội dung đang soạn thành mẫu câu"
                >
                  + Lưu mẫu
                </button>
              </div>

              <div className="border-t px-3 py-2">
                {ht.loai === "INBOX" && ht.ngoai24h && (
                  <p className="mb-1.5 rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
                    Đã quá 24 giờ từ tin cuối của khách: Facebook có thể chặn tin page gửi. Nếu bị chặn, gọi SĐT hoặc chờ khách nhắn lại.
                  </p>
                )}
                {ht.loai === "COMMENT" && (
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
                    <button className={chip(!nhanRieng)} onClick={() => setNhanRieng(false)}>Trả lời bình luận</button>
                    <button className={chip(nhanRieng)} onClick={() => setNhanRieng(true)}>Nhắn riêng (inbox)</button>
                    {binhLuanDich && (
                      <span className="flex min-w-0 items-center gap-1 text-neutral-500">
                        → “<span className="max-w-60 truncate">{binhLuanDich.noiDung || "bình luận"}</span>”
                        {traLoi && <button onClick={() => setTraLoi(null)}><X className="size-3" /></button>}
                      </span>
                    )}
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <textarea
                    ref={oSoan}
                    value={soan}
                    onChange={(e) => setSoan(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); gui(); } }}
                    rows={2}
                    placeholder={`Trả lời từ ${ht.pageTen}  (Enter gửi · Shift+Enter xuống dòng)`}
                    className="min-h-12 flex-1 resize-none bg-transparent px-1 py-2 text-[15px] outline-none"
                  />
                  <button onClick={gui} disabled={dangGui || !soan.trim()} className="mb-1 rounded-full bg-[#4a6cc9] p-2.5 text-white disabled:opacity-40" title="Gửi">
                    <SendHorizontal className={cn("size-5", dangGui && "animate-pulse")} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* ===== Cột 3: thông tin khách ===== */}
        {ht && (
          <aside className="hidden w-72 shrink-0 space-y-4 overflow-y-auto border-l p-4 text-sm 2xl:block">
            <div className="flex flex-col items-center gap-2 text-center">
              <AnhKhach h={ht} size={64} />
              <p className="font-semibold">{ht.ten}</p>
              <p className="text-xs text-neutral-500">{KENH[ht.kenh]?.ten} · {ht.pageTen}</p>
            </div>
            {ht.sdt.length > 0 && (
              <div>
                <p className="mb-1 text-xs text-neutral-500">SĐT khách để lại</p>
                {ht.sdt.map((s) => <a key={s} href={`tel:${s}`} className="block font-medium text-emerald-700">{s}</a>)}
              </div>
            )}
            {ht.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">{ht.tags.map((t) => <span key={t} className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs dark:bg-neutral-800">{t}</span>)}</div>
            )}
            <div className="rounded-lg border p-3">
              <p className="mb-1 text-xs text-neutral-500">Hồ sơ LBT Hub</p>
              {hub ? (
                <>
                  <p className="font-medium">{hub.ho_ten || "(không tên)"}</p>
                  <p className="text-xs">{hub.sdt ?? ""} {hub.email ? `· ${hub.email}` : ""}</p>
                  <p className="mt-1 text-xs">Giai đoạn: <b>{hub.giai_doan}</b> · Đã chi: {new Intl.NumberFormat("vi-VN").format(hub.tong_chi_tieu ?? 0)}₫</p>
                  <Link href={`/admin/khach/${hub.id}`} className="mt-2 inline-block text-xs text-[#4a6cc9] underline">Mở hồ sơ & dòng thời gian →</Link>
                </>
              ) : (
                <p className="text-xs text-neutral-500">Chưa khớp hồ sơ (khách chưa để lại SĐT hoặc chưa vào Hub).</p>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
