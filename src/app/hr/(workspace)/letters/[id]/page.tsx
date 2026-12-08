import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { letter } from "@/server/hr/people.service";
import { PrintButton } from "@/components/ui/print-button";

export const metadata: Metadata = { title: "Letter" };

export default async function LetterPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireHr();
  const row = await letter(ctx, (await params).id);
  if (!row) notFound();
  return (
    <>
      <div className="no-print flex items-center justify-between">
        <Link href="/hr/letters" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"><ArrowLeft className="size-4" aria-hidden /> HR Letters</Link>
        <PrintButton />
      </div>
      <article className="mx-auto max-w-[800px] rounded-xl border border-line bg-white px-8 py-12 shadow-sm sm:px-14 print:border-0 print:shadow-none">
        <header className="mb-10 border-b-2 border-ink pb-4">
          <p className="text-xl font-bold text-ink">{ctx.org.name}</p>
          {ctx.org.gstin && <p className="text-sm text-ink-muted">GSTIN {ctx.org.gstin}</p>}
        </header>
        <h1 className="mb-8 text-center text-lg font-medium tracking-wide text-ink uppercase">{row.letter.title}</h1>
        <div className="text-[15px] leading-7 whitespace-pre-line text-ink">{row.letter.body}</div>
      </article>
    </>
  );
}
