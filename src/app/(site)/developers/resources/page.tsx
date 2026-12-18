import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/button";
import { APP_CATEGORIES } from "@/domain/marketplace";
import { PageHero3D } from "@/components/layout/page-hero-3d";

export const metadata: Metadata = {
  title: "Developer resources: publishing guide",
  description: "How to prepare, submit and publish an application on Corpus365: listing requirements, review guidelines, pricing and release notes.",
  alternates: { canonical: "/developers/resources" },
};

const SECTIONS = [
  {
    title: "1. What a listing needs",
    items: [
      "Application name and a one-line description (10–140 characters).",
      "An overview of at least 80 characters explaining who it's for and what it does.",
      "At least three key features.",
      "A logo (PNG, JPEG or WebP, up to 2 MB; square works best).",
      "At least one screenshot of the real product (up to 8; 16:10 works best).",
      "Either pricing plans (monthly and/or yearly) or a website where customers can get it.",
      "A support email address customers can reach.",
    ],
  },
  {
    title: "2. Review guidelines",
    items: [
      "Screenshots and descriptions must show the actual application. No mock-ups of features that don't exist.",
      "Prices must be the prices customers pay. Say so in the overview if extra costs apply.",
      "No claims of certifications, awards or customers you can't verify.",
      "The application must work and be supported. Broken links and unreachable support are common reasons for rejection.",
      "Rejected listings come with notes. Fix them and resubmit from your console.",
    ],
  },
  {
    title: "3. Pricing and payments",
    items: [
      "Plans you set are sold through Corpus365 checkout with GST. Customers can start a free trial (1–90 days) if you offer one.",
      "Subscribers appear in your console with their licence key and contact email so you can provide access.",
      "If you prefer to sell on your own site, leave pricing blank and add your website link.",
      "Settlement of subscription revenue is covered by your publisher agreement.",
    ],
  },
  {
    title: "4. After publishing",
    items: [
      "Edit your listing at any time; it stays live while you update it.",
      "Publish release notes for each new version.",
      "Answer enquiries and support requests from your console.",
      "Unpublish to hide the listing without losing approval.",
    ],
  },
];

export default function DeveloperResourcesPage() {
  return (
    <>
    <PageHero3D variant="developers">
      <p className="eyebrow !text-amber">Developer resources</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-5xl">Publishing <span className="text-flame">guide</span></h1>
      <p className="mt-3 max-w-2xl text-lg text-white/75">Everything you need to get your application approved and discovered.</p>
    </PageHero3D>
    <article className="container-page max-w-3xl py-4 sm:py-8">
      {SECTIONS.map((s) => (
        <section key={s.title} data-reveal className="mt-10">
          <h2 className="text-xl font-semibold">{s.title}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">{s.items.map((i) => <li key={i}>{i}</li>)}</ul>
        </section>
      ))}
      <section className="mt-10">
        <h2 className="text-xl font-semibold">Categories</h2>
        <p className="mt-2">{APP_CATEGORIES.map((c) => c.name).join(" · ")}</p>
      </section>
      <div className="mt-12 flex flex-wrap gap-3">
        <LinkButton href="/developers/join">Create publisher account</LinkButton>
        <LinkButton href="/developer/apps/new" variant="secondary">Submit an application</LinkButton>
      </div>
    </article>
    </>
  );
}
