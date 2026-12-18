import type { ReactNode } from "react";
import { PageHero3D } from "@/components/layout/page-hero-3d";

/** Long-form content page (about, legal). */
export function ProsePage({ eyebrow, title, intro, children, note }: { eyebrow: string; title: string; intro?: ReactNode; children: ReactNode; note?: ReactNode }) {
  return (
    <>
    <PageHero3D variant={eyebrow.toLowerCase() === "legal" ? "legal" : "help"}>
      <p className="eyebrow !text-amber">{eyebrow}</p>
      <h1 className="mt-2 max-w-3xl text-3xl font-bold sm:text-5xl">{title}</h1>
      {intro && <p className="mt-3 max-w-2xl text-lg text-white/75">{intro}</p>}
    </PageHero3D>
    <article className="container-page max-w-3xl py-12 sm:py-16">
      {note && <p className="mb-2 rounded-lg border border-line bg-paper px-4 py-3 text-sm">{note}</p>}
      <div data-reveal className="mt-8 space-y-8 leading-relaxed [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:mt-1.5 [&_p]:mt-2 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
    </article>
    </>
  );
}
