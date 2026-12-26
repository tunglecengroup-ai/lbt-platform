import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import type { CourseSeo } from "@/lib/course-seo";

export function CourseSeoIntro({ seo, buy }: { seo: CourseSeo; buy: ReactNode }) {
  return (
    <>
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Thông tin nhanh về khóa học</h2>
        <dl className="mt-3 divide-y rounded-xl border">
          {seo.facts.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[110px_1fr] gap-3 px-4 py-2.5 text-sm sm:grid-cols-[160px_1fr]">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        {/* Điện thoại: khung giá nằm cuối trang nên đặt thêm nút ở đây */}
        <div className="lg:hidden">{buy}</div>
      </section>
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Khóa học này hợp với ai?</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {seo.fit.map((t) => <li key={t} className="flex gap-2"><Check className="text-success mt-0.5 size-4 shrink-0" /> {t}</li>)}
        </ul>
        <h3 className="mt-5 font-semibold">Chưa nên mua khi</h3>
        <ul className="mt-2 space-y-2 text-sm">
          {seo.notFit.map((t) => <li key={t} className="flex gap-2"><X className="text-muted-foreground mt-0.5 size-4 shrink-0" /> {t}</li>)}
        </ul>
      </section>
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Lộ trình học quảng cáo Facebook từ đầu</h2>
        <ol className="mt-3 divide-y rounded-xl border">
          {seo.path.map(([k, v], i) => (
            <li key={k} className="flex gap-3 px-4 py-3 text-sm">
              <span className="text-primary tabular w-5 shrink-0 font-bold">{i + 1}</span>
              <span><b>{k}.</b> <span className="text-muted-foreground">{v}</span></span>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

export function CourseSeoOutro({ seo }: { seo: CourseSeo }) {
  return (
    <>
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Nên học qua video, học lớp hay kèm riêng?</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-muted/50"><tr>{seo.compare.head.map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y">
              {seo.compare.rows.map((r) => (
                <tr key={r[0]}>{r.map((c, i) => i ? <td key={i} className="px-4 py-2.5 align-top">{c}</td> : <th key={i} className="text-muted-foreground px-4 py-2.5 align-top font-medium">{c}</th>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-muted-foreground mt-3 text-sm">{seo.compare.note}</p>
      </section>
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Câu hỏi thường gặp</h2>
        <div className="mt-3 divide-y rounded-xl border">
          {seo.faq.map(([q, a]) => (
            <div key={q} className="px-4 py-3.5">
              <h3 className="text-sm font-semibold">{q}</h3>
              <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
