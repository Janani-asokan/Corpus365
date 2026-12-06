import type { Metadata } from "next";
import Link from "next/link";
import { Handshake, Mail, Rocket } from "lucide-react";
import { config } from "@/lib/config";

export const metadata: Metadata = { title: "Contact", description: "Contact Corpus365 for sales, publishing or partnership enquiries.", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  return (
    <div className="container-page max-w-4xl py-12 sm:py-16">
      <p className="eyebrow">Contact</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Get in touch</h1>
      <div className="mt-10 grid gap-6 sm:grid-cols-3">
        <div className="rounded-[var(--radius-card)] border border-line p-6"><Mail className="size-6 text-brand" aria-hidden /><h2 className="mt-4 font-semibold">General and support</h2><a href={`mailto:${config.supportEmail}`} className="mt-2 block text-sm text-brand hover:underline">{config.supportEmail}</a></div>
        <div className="rounded-[var(--radius-card)] border border-line p-6"><Rocket className="size-6 text-brand" aria-hidden /><h2 className="mt-4 font-semibold">Publishing</h2><Link href="/developers/join" className="mt-2 block text-sm text-brand hover:underline">Create a publisher account</Link></div>
        <div className="rounded-[var(--radius-card)] border border-line p-6"><Handshake className="size-6 text-brand" aria-hidden /><h2 className="mt-4 font-semibold">Partnerships</h2><Link href="/partners/apply" className="mt-2 block text-sm text-brand hover:underline">Apply as a channel partner</Link></div>
      </div>
    </div>
  );
}
