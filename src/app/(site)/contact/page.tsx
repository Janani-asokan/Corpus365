import type { Metadata } from "next";
import Link from "next/link";
import { Handshake, Mail, Rocket } from "lucide-react";
import { config } from "@/lib/config";
import { PageHero3D } from "@/components/layout/page-hero-3d";

export const metadata: Metadata = { title: "Contact", description: "Contact Corpus365 for sales, publishing or partnership enquiries.", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  return (
    <>
    <PageHero3D variant="help">
      <p className="eyebrow !text-amber">Contact</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-5xl">Get in <span className="text-flame">touch</span></h1>
      <p className="mt-3 max-w-2xl text-lg text-white/75">Questions about an application, publishing or partnering? We read every message.</p>
    </PageHero3D>
    <div className="container-page max-w-4xl py-12 sm:py-16">
      <div className="grid gap-6 sm:grid-cols-3">
        <div data-reveal className="lift-3d rounded-[var(--radius-card)] border border-line bg-white p-6"><Mail className="size-6 text-brand" aria-hidden /><h2 className="mt-4 font-semibold">General and support</h2><a href={`mailto:${config.supportEmail}`} className="mt-2 block text-sm text-brand hover:underline">{config.supportEmail}</a></div>
        <div data-reveal className="lift-3d rounded-[var(--radius-card)] border border-line bg-white p-6"><Rocket className="size-6 text-brand" aria-hidden /><h2 className="mt-4 font-semibold">Publishing</h2><Link href="/developers/join" className="mt-2 block text-sm text-brand hover:underline">Create a publisher account</Link></div>
        <div data-reveal className="lift-3d rounded-[var(--radius-card)] border border-line bg-white p-6"><Handshake className="size-6 text-brand" aria-hidden /><h2 className="mt-4 font-semibold">Partnerships</h2><Link href="/partners/apply" className="mt-2 block text-sm text-brand hover:underline">Apply as a channel partner</Link></div>
      </div>
    </div>
    </>
  );
}
