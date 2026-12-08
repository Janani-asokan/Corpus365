import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HELP_ARTICLES, HELP_CATEGORIES, helpArticle } from "@/content/help";
import { HelpBody } from "@/components/content/help-body";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return HELP_ARTICLES.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const article = helpArticle((await params).slug);
  return article ? { title: article.title, description: article.summary, alternates: { canonical: `/help/${article.slug}` } } : {};
}

export default async function HelpArticlePage({ params }: { params: Params }) {
  const article = helpArticle((await params).slug);
  if (!article) notFound();
  const category = HELP_CATEGORIES.find((c) => c.slug === article.category)!;
  const related = HELP_ARTICLES.filter((a) => a.category === article.category && a.slug !== article.slug);
  return (
    <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_300px] lg:py-14">
      <article className="min-w-0">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
          <Link href="/help" className="hover:text-brand">Help Centre</Link> / <span>{category.name}</span>
        </nav>
        <h1 className="mt-3 text-[30px] leading-tight font-bold">{article.title}</h1>
        <p className="mt-2 text-lg text-ink-muted">{article.summary}</p>
        <div className="mt-8 max-w-2xl"><HelpBody body={article.body} /></div>
      </article>
      {related.length > 0 && (
        <aside className="lg:pt-10">
          <h2 className="text-sm font-medium tracking-wide text-ink uppercase">More in {category.name}</h2>
          <ul className="mt-3 space-y-2.5">
            {related.map((a) => <li key={a.slug}><Link href={`/help/${a.slug}`} className="text-sm text-ink hover:text-brand hover:underline">{a.title}</Link></li>)}
          </ul>
        </aside>
      )}
    </div>
  );
}
