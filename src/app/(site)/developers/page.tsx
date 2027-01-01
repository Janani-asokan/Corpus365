import type { Metadata } from "next";
import { ArrowRight, BarChart3, ClipboardCheck, CreditCard, Eye, FileText, Globe, MessageSquare, Search, Upload } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Section, SectionHeading } from "@/components/home/section";
import { APP_CATEGORIES } from "@/domain/marketplace";
import { PageHero3D } from "@/components/layout/page-hero-3d";

export const metadata: Metadata = {
  title: "For Technologists: publish your solution",
  description: "Turn your application into a discoverable digital product. Publish it on Corpus365 and connect with businesses looking for solutions like yours.",
  alternates: { canonical: "/developers" },
};

const BENEFITS = [
  { Icon: Globe, title: "A professional product page", text: "Logo, screenshots, demo video, features, pricing, documentation and release notes on a fast, search-friendly page." },
  { Icon: Search, title: "Get found", text: `Appear in search, in ${APP_CATEGORIES.length} categories, industry filters and side-by-side comparisons.` },
  { Icon: CreditCard, title: "Sell subscriptions, or link out", text: "Offer monthly or yearly plans and free trials through Corpus365 checkout, or send customers to your own website." },
  { Icon: MessageSquare, title: "Hear from customers", text: "Enquiries and demo requests arrive in your console and by email." },
  { Icon: BarChart3, title: "See what's working", text: "Track views, enquiries, trial registrations and subscription conversions for each application." },
  { Icon: FileText, title: "Keep it current", text: "Publish new versions and release notes so customers see what's new." },
];

const STEPS = [
  { Icon: Upload, title: "Create your account and submit", text: "Describe your app, choose its category and industries, upload a logo and screenshots, and set pricing or a website link." },
  { Icon: ClipboardCheck, title: "We review it", text: "Our team checks that the listing is accurate, complete and appropriate. If anything needs fixing, you'll get clear notes." },
  { Icon: Eye, title: "You publish", text: "Once approved, publish when you're ready. You can unpublish at any time." },
];

export default function DevelopersPage() {
  return (
    <>
      <PageHero3D variant="developers" size="lg">
          <p className="eyebrow !text-amber">For Technologists</p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-[1.08] font-bold tracking-tight sm:text-6xl">Your solution deserves <span className="text-flame">a sales and service network.</span></h1>
          <p className="mt-6 max-w-2xl text-lg text-white/75">Technologists are verified individuals and companies who build solutions for devices on the market and for people’s needs. List yours on Corpus365: local partners sell it to B2B clients, MoU-signed partners install and maintain it, and you earn a royalty on sales.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <LinkButton href="/developers/join" size="lg" className="shadow-[0_12px_30px_-8px_rgb(216_38_2/0.7)]">Join as a Technologist <ArrowRight className="size-4" aria-hidden /></LinkButton>
            <LinkButton href="/developers/resources" variant="inverse" size="lg">Read the publishing guide</LinkButton>
          </div>
          <p className="mt-6 text-sm text-white/55">Free to create an account. Every application is reviewed before it goes live. We don’t promise customers or revenue; we give your app a professional home where buyers look.</p>
      </PageHero3D>

      <Section>
        <SectionHeading eyebrow="What you get" title="Everything your application needs to be discovered" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map(({ Icon, title, text }, i) => (
            <div key={title} data-reveal style={{ "--reveal-delay": `${(i % 3) * 80}ms` } as React.CSSProperties} className="lift-3d rounded-[var(--radius-card)] border border-line bg-white p-6 hover:border-brand/30">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-tint"><Icon className="size-5 text-brand" aria-hidden /></span>
              <h3 className="mt-4 text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm">{text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="grey">
        <SectionHeading eyebrow="How it works" title="From submission to published, in three steps" />
        <ol className="grid gap-6 lg:grid-cols-3">
          {STEPS.map(({ Icon, title, text }, i) => (
            <li key={title} data-reveal style={{ "--reveal-delay": `${(i) * 80}ms` } as React.CSSProperties} className="lift-3d rounded-[var(--radius-card)] border border-line bg-white p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-3">
                <span className="orb-badge size-9 text-sm">{i + 1}</span>
                <Icon className="size-5 text-brand" aria-hidden />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap gap-3">
          <LinkButton href="/developers/join" size="lg">Create Technologist account</LinkButton>
          <LinkButton href="/login" size="lg" variant="secondary">I already have an account</LinkButton>
        </div>
      </Section>
    </>
  );
}
