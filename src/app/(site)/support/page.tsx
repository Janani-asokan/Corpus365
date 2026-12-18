import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, LifeBuoy, Mail, MessageSquare } from "lucide-react";
import { config } from "@/lib/config";
import { PageHero3D } from "@/components/layout/page-hero-3d";

export const metadata: Metadata = { title: "Support", description: "Get help with Corpus365: your account, subscriptions, billing, publishing and the partner programme.", alternates: { canonical: "/support" } };

const TOPICS = [
  { Icon: LifeBuoy, title: "Help with an application", text: "Signed-in customers can raise a support request about any application they use. The publisher (or Corpus365) replies by email and in your account.", href: "/account/support", cta: "Open a support request" },
  { Icon: MessageSquare, title: "Questions before you buy", text: "Every application page has an “Ask the publisher” form for questions, demos and quotes.", href: "/marketplace", cta: "Browse applications" },
  { Icon: BookOpen, title: "Publishing an application", text: "Listing requirements, review guidelines, pricing and release notes.", href: "/developers/resources", cta: "Read the publishing guide" },
];

export default function SupportPage() {
  return (
    <>
    <PageHero3D variant="help">
      <p className="eyebrow !text-amber">Support</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-5xl">How can we <span className="text-flame">help?</span></h1>
      <p className="mt-3 max-w-2xl text-lg text-white/75">Guides, your requests and a direct line to our team.</p>
    </PageHero3D>
    <div className="container-page py-12 sm:py-16">
      <div className="grid gap-6 lg:grid-cols-3">
        {TOPICS.map(({ Icon, title, text, href, cta }, i) => (
          <div key={title} data-reveal style={{ "--reveal-delay": `${(i) * 80}ms` } as React.CSSProperties} className="lift-3d flex flex-col rounded-[var(--radius-card)] border border-line bg-white p-6">
            <span className="grid size-11 place-items-center rounded-xl bg-brand-tint"><Icon className="size-5 text-brand" aria-hidden /></span>
            <h2 className="mt-4 text-lg font-semibold">{title}</h2>
            <p className="mt-2 flex-1 text-sm">{text}</p>
            <Link href={href} className="mt-4 text-sm font-semibold text-brand hover:underline">{cta} →</Link>
          </div>
        ))}
      </div>
      <p className="mt-10 flex items-center gap-2"><Mail className="size-4 text-brand" aria-hidden />Anything else: <a href={`mailto:${config.supportEmail}`} className="font-medium text-brand hover:underline">{config.supportEmail}</a></p>
    </div>
    </>
  );
}
