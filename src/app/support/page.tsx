import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, LifeBuoy, Mail, MessageSquare } from "lucide-react";
import { config } from "@/lib/config";

export const metadata: Metadata = { title: "Support", description: "Get help with Corpus365: your account, subscriptions, billing, publishing and the partner programme.", alternates: { canonical: "/support" } };

const TOPICS = [
  { Icon: LifeBuoy, title: "Help with an application", text: "Signed-in customers can raise a support request about any application they use. The publisher (or Corpus365) replies by email and in your account.", href: "/account/support", cta: "Open a support request" },
  { Icon: MessageSquare, title: "Questions before you buy", text: "Every application page has an “Ask the publisher” form for questions, demos and quotes.", href: "/marketplace", cta: "Browse applications" },
  { Icon: BookOpen, title: "Publishing an application", text: "Listing requirements, review guidelines, pricing and release notes.", href: "/developers/resources", cta: "Read the publishing guide" },
];

export default function SupportPage() {
  return (
    <div className="container-page py-12 sm:py-16">
      <p className="eyebrow">Support</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">How can we help?</h1>
      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {TOPICS.map(({ Icon, title, text, href, cta }) => (
          <div key={title} className="flex flex-col rounded-[var(--radius-card)] border border-line p-6">
            <Icon className="size-6 text-brand" aria-hidden />
            <h2 className="mt-4 text-lg font-semibold">{title}</h2>
            <p className="mt-2 flex-1 text-sm">{text}</p>
            <Link href={href} className="mt-4 text-sm font-semibold text-brand hover:underline">{cta} →</Link>
          </div>
        ))}
      </div>
      <p className="mt-10 flex items-center gap-2"><Mail className="size-4 text-brand" aria-hidden />Anything else: <a href={`mailto:${config.supportEmail}`} className="font-medium text-brand hover:underline">{config.supportEmail}</a></p>
    </div>
  );
}
