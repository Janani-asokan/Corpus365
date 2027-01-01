import type { Metadata } from "next";
import { ArrowRight, AudioLines, Cable, Cpu, House, Monitor, Network, ShieldCheck, Sun } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Section, SectionHeading } from "@/components/home/section";
import { PageHero3D } from "@/components/layout/page-hero-3d";
import { PROJECT_STEPS, SOLUTION_AREAS, type SolutionArea } from "@/domain/project";

export const metadata: Metadata = {
  title: "Solutions: one order from enquiry to AMC",
  description:
    "IT hardware, networking, security, business software, home and building automation, audio-visual, solar and IoT. One quotation, installation by MoU-signed partners, warranty and annual maintenance.",
  alternates: { canonical: "/solutions" },
};

const ICON: Record<SolutionArea, typeof Monitor> = {
  "it-hardware": Monitor,
  networking: Network,
  security: ShieldCheck,
  "business-software": Cpu,
  "home-building-automation": House,
  "audio-visual": AudioLines,
  solar: Sun,
  "integration-iot": Cable,
};

export default function SolutionsPage() {
  return (
    <>
      <PageHero3D variant="hardware" size="lg">
        <p className="eyebrow !text-amber">Solutions</p>
        <h1 className="mt-4 max-w-3xl text-4xl leading-[1.08] font-bold tracking-tight sm:text-6xl">
          One order, from enquiry <span className="text-flame">to annual maintenance.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-white/75">
          Tell us about your site. An MoU-signed partner near you surveys it, you get one quotation for the product, installation and
          support, and Corpus365 tracks it all the way to warranty and AMC.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <LinkButton href="/account/projects/new" size="lg" className="shadow-[0_12px_30px_-8px_rgb(216_38_2/0.7)]">
            Start a project <ArrowRight className="size-4" aria-hidden />
          </LinkButton>
          <LinkButton href="/partners" variant="inverse" size="lg">Partner with us</LinkButton>
        </div>
      </PageHero3D>

      <Section>
        <SectionHeading eyebrow="What we cover" title="All technology products" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SOLUTION_AREAS.map((area, i) => {
            const Icon = ICON[area.slug];
            return (
              <a
                key={area.slug}
                href={`/account/projects/new?area=${area.slug}`}
                data-reveal
                style={{ "--reveal-delay": `${(i % 4) * 70}ms` } as React.CSSProperties}
                className="lift-3d group rounded-[var(--radius-card)] border border-line bg-white p-6 shadow-card hover:border-brand/30"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-brand-tint"><Icon className="size-5 text-brand" aria-hidden /></span>
                <h3 className="mt-4 text-base font-semibold">{area.label}</h3>
                <p className="mt-1.5 text-sm text-ink-muted">{area.blurb}</p>
                <p className="mt-3 text-sm font-medium text-brand group-hover:underline">Ask for a quotation</p>
              </a>
            );
          })}
        </div>
      </Section>

      <Section tone="grey">
        <SectionHeading eyebrow="How it works" title="Seven steps, one place to follow them" />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROJECT_STEPS.map((step, i) => (
            <li key={step.stage} data-reveal style={{ "--reveal-delay": `${(i % 4) * 70}ms` } as React.CSSProperties} className="lift-3d rounded-[var(--radius-card)] border border-line bg-white p-5 shadow-card">
              <span className="grid size-8 place-items-center rounded-full bg-brand text-sm font-semibold text-white">{i + 1}</span>
              <h3 className="mt-3 text-base font-semibold">{step.label}</h3>
              <p className="mt-1.5 text-sm text-ink-muted">{step.detail}</p>
            </li>
          ))}
        </ol>
        <ul className="mt-8 grid gap-3 text-sm text-ink-soft sm:grid-cols-3">
          {[
            "Only MoU-signed partners install and maintain",
            "You pay Corpus365; the installer is paid after you sign off",
            "Warranty and AMC on every order billed through Corpus365",
          ].map((t) => (
            <li key={t} className="rounded-xl border border-line bg-white p-4 shadow-card">{t}</li>
          ))}
        </ul>
      </Section>

      <Section>
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[var(--radius-card)] border border-line bg-white p-8 shadow-card">
          <div>
            <h2 className="text-2xl font-semibold">Have a site in mind?</h2>
            <p className="mt-1 text-ink-muted">Sign in or create a free account, then describe what you need. It takes two minutes.</p>
          </div>
          <LinkButton href="/account/projects/new" size="lg">Start a project</LinkButton>
        </div>
      </Section>
    </>
  );
}
