import type { ReactNode } from "react";

/** Long-form content page (about, legal). */
export function ProsePage({ eyebrow, title, intro, children, note }: { eyebrow: string; title: string; intro?: ReactNode; children: ReactNode; note?: ReactNode }) {
  return (
    <article className="container-page max-w-3xl py-12 sm:py-16">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h1>
      {intro && <p className="mt-3 text-lg">{intro}</p>}
      {note && <p className="mt-6 rounded-lg border border-line bg-paper px-4 py-3 text-sm">{note}</p>}
      <div className="mt-8 space-y-8 leading-relaxed [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:mt-1.5 [&_p]:mt-2 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
    </article>
  );
}
