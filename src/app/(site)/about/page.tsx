import type { Metadata } from "next";
import Link from "next/link";
import { LinkButton } from "@/components/ui/button";
import { ProsePage } from "@/components/content/prose-page";
import { SOLUTION_AREAS } from "@/domain/project";

export const metadata: Metadata = {
  title: "About Corpus365",
  description:
    "Corpus365 is a partner marketplace that takes technology solutions from the people who build them to B2B clients, with local sales, MoU-signed installation and annual maintenance.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <ProsePage
      eyebrow="About us"
      title="From the people who build technology to the businesses that need it"
      intro="Corpus365 is one platform to list, sell, install, support and share the revenue of technology solutions."
    >
      <section>
        <h2>Why we exist</h2>
        <p>
          Good technology struggles to reach business clients. The people who build useful solutions often lack a sales and service
          network. Resellers and dealers earn mostly once per sale. And clients end up dealing with separate vendors for the product,
          the installation and the support. Corpus365 joins these into one order, from the first enquiry to annual maintenance.
        </p>
      </section>

      <section>
        <h2>Who does what</h2>
        <div className="not-prose overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-line text-ink-muted">
              <tr><th className="py-2 pr-4 font-medium">Role</th><th className="py-2 pr-4 font-medium">Who</th><th className="py-2 pr-4 font-medium">Does</th><th className="py-2 font-medium">Earns</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr><td className="py-2.5 pr-4 font-semibold text-ink">Technologist</td><td className="py-2.5 pr-4">Verified individual or company</td><td className="py-2.5 pr-4">Develops solutions for devices on the market and for people&apos;s needs</td><td className="py-2.5">Royalty on sales</td></tr>
              <tr><td className="py-2.5 pr-4 font-semibold text-ink">Value Added Reseller (VAR)</td><td className="py-2.5 pr-4">Seller adding technology or services</td><td className="py-2.5 pr-4">Adds customisation, integration, installation and training, and sells a ready package</td><td className="py-2.5">Profit margin</td></tr>
              <tr><td className="py-2.5 pr-4 font-semibold text-ink">B2B partner</td><td className="py-2.5 pr-4">B2B firms, IT dealers, distributors and others</td><td className="py-2.5 pr-4">Connects with B2B clients in their area and sells</td><td className="py-2.5">Yearly revenue, while the licence is renewed each year</td></tr>
              <tr><td className="py-2.5 pr-4 font-semibold text-ink">Corpus365</td><td className="py-2.5 pr-4">The platform</td><td className="py-2.5 pr-4">Listing, billing and revenue sharing</td><td className="py-2.5">Commission and licence fees</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>Our rules</h2>
        <ul>
          <li>Only partners who have signed an MoU with Corpus365 are listed for installation and annual maintenance (AMC).</li>
          <li>The client pays Corpus365. Partners are paid after the client signs off the work.</li>
          <li>Revenue is shared through Corpus365 for as long as the partner renews their licence each year.</li>
          <li>Warranty and AMC are given on orders billed through Corpus365.</li>
        </ul>
      </section>

      <section>
        <h2>What we cover</h2>
        <p>All technology products:</p>
        <ul>
          {SOLUTION_AREAS.map((a) => (
            <li key={a.slug}><strong>{a.label}</strong>: {a.blurb}</li>
          ))}
        </ul>
        <p>
          See <Link href="/solutions">how a project works</Link>, from enquiry to warranty and AMC.
        </p>
      </section>

      <section>
        <h2>Our own software: Corpus360 (planned)</h2>
        <p>
          We plan an in-house software range under the Corpus360 name, sold through the same partners: ERP for different kinds of
          organisations, billing and GST invoicing for shops and SMEs, and antivirus. Corpus360 Lite, our invoicing software, is the first.
        </p>
      </section>

      <section>
        <h2>Leadership</h2>
        <div className="not-prose grid gap-4 sm:grid-cols-2">
          <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-card">
            <p className="text-base font-semibold text-ink">Dr. Amal M R</p>
            <p className="text-sm font-medium text-brand">Founder and Chief Executive Officer</p>
            <p className="mt-2 text-sm text-ink-soft">Since 2019: runs two computer sales and service centres in two locations, and a 13-member research and development centre.</p>
          </div>
          <div className="rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-card">
            <p className="text-base font-semibold text-ink">Ms. Janani</p>
            <p className="text-sm font-medium text-brand">Co-Founder and Chief Technology Officer</p>
            <p className="mt-2 text-sm text-ink-soft">Leads technology and product at Corpus365.</p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-3 pt-2">
        <LinkButton href="/solutions">Start a project</LinkButton>
        <LinkButton href="/partners" variant="secondary">Become a partner</LinkButton>
        <LinkButton href="/developers" variant="secondary">Join as a Technologist</LinkButton>
      </div>
    </ProsePage>
  );
}
