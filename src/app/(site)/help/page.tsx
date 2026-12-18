import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import { HELP_ARTICLES, HELP_CATEGORIES, searchHelp } from "@/content/help";
import { Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { PageHero3D } from "@/components/layout/page-hero-3d";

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
      <PageHero3D variant="help" align="center">
          <p className="eyebrow !text-amber">Knowledge Base</p>
          <h1 className="mt-3 text-[32px] font-bold sm:text-5xl">How can we <span className="text-flame">help?</span></h1>
          <form role="search" action="/help" className="mx-auto mt-8 flex max-w-xl gap-2">
            <label htmlFor="help-q" className="sr-only">Search help articles</label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
              <Input id="help-q" name="q" type="search" defaultValue={q} placeholder="e.g. verify email, invoice, OTP" className="h-12 bg-white pl-9 text-ink shadow-[0_18px_40px_-16px_rgb(0_0_0/0.6)]" />
            </div>
            <Button type="submit" size="lg">Search</Button>
          </form>
      </PageHero3D>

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
              <section key={c.slug} data-reveal className="lift-3d rounded-xl border border-line bg-white p-6 shadow-[var(--shadow-card)]">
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
