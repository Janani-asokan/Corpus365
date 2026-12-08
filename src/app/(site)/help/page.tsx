import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import { HELP_ARTICLES, HELP_CATEGORIES, searchHelp } from "@/content/help";
import { Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Help Centre",
  description: "Answers about signing in, trials, billing, partners, publishing apps and Corpus365 HR.",
  alternates: { canonical: "/help" },
};

export default async function HelpPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = (await searchParams).q?.trim().slice(0, 100) ?? "";
  const results = q ? searchHelp(q, 10) : [];
  return (
    <>
      <section className="bg-ink text-white">
        <div className="container-page py-14 text-center sm:py-20">
          <p className="text-sm font-medium tracking-wide text-brand-light uppercase">Knowledge Base</p>
          <h1 className="mt-3 text-[32px] font-bold text-white sm:text-[40px]">How can we help?</h1>
          <form role="search" action="/help" className="mx-auto mt-8 flex max-w-xl gap-2">
            <label htmlFor="help-q" className="sr-only">Search help articles</label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
              <Input id="help-q" name="q" type="search" defaultValue={q} placeholder="e.g. verify email, invoice, OTP" className="bg-white pl-9 text-ink" />
            </div>
            <Button type="submit">Search</Button>
          </form>
        </div>
      </section>

      <div className="container-page py-12">
        {q ? (
          <section aria-live="polite">
            <h2 className="text-xl font-medium">{results.length ? `Results for “${q}”` : `No articles match “${q}”`}</h2>
            {!results.length && <p className="mt-2 text-ink-muted">Try other words, or use Chat with us in Support Hub after signing in.</p>}
            <ul className="mt-6 divide-y divide-line rounded-xl border border-line bg-white">
              {results.map((a) => <ArticleRow key={a.slug} slug={a.slug} title={a.title} summary={a.summary} />)}
            </ul>
          </section>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {HELP_CATEGORIES.map((c) => (
              <section key={c.slug} className="rounded-xl border border-line bg-white p-6 shadow-[var(--shadow-card)]">
                <h2 className="flex items-center gap-2 text-lg font-medium"><BookOpen className="size-5 text-brand" aria-hidden />{c.name}</h2>
                <ul className="mt-4 space-y-2.5">
                  {HELP_ARTICLES.filter((a) => a.category === c.slug).map((a) => (
                    <li key={a.slug}><Link href={`/help/${a.slug}`} className="text-sm text-ink hover:text-brand hover:underline">{a.title}</Link></li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function ArticleRow({ slug, title, summary }: { slug: string; title: string; summary: string }) {
  return (
    <li>
      <Link href={`/help/${slug}`} className="group flex items-center justify-between gap-4 p-5 hover:bg-paper">
        <span>
          <span className="block font-medium text-ink group-hover:text-brand">{title}</span>
          <span className="text-sm text-ink-muted">{summary}</span>
        </span>
        <ArrowRight className="size-4 shrink-0 text-ink-muted group-hover:text-brand" aria-hidden />
      </Link>
    </li>
  );
}
