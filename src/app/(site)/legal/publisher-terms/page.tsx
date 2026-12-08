import type { Metadata } from "next";
import { ProsePage } from "@/components/content/prose-page";

export const metadata: Metadata = { title: "Publisher terms", alternates: { canonical: "/legal/publisher-terms" } };

export default function PublisherTermsPage() {
  return (
    <ProsePage eyebrow="Legal" title="Publisher terms" note="Plain-language summary for review by a qualified lawyer before launch. Where it differs from a signed agreement, the agreement governs.">
      <section><h2>Listings</h2><ul><li>You may list applications you own or have the right to distribute.</li><li>Listings must describe the real product: accurate screenshots, features and prices, and no unverifiable claims.</li><li>Every listing is reviewed before publication. Corpus365 may reject, or later suspend, listings that break these terms, with a reason.</li></ul></section>
      <section><h2>Customers</h2><ul><li>Provide the support you advertise, at the support email you give.</li><li>Customer details shared with you may be used only to provide and support your application.</li></ul></section>
      <section><h2>Payments</h2><p>Subscriptions sold through Corpus365 checkout are collected by Corpus365. Revenue share and settlement terms are set out in your publisher agreement.</p></section>
      <section><h2>Separate from the partner programme</h2><p>Publishing does not make you a channel partner, and channel partners do not gain publishing rights. The two programmes have separate accounts and terms.</p></section>
    </ProsePage>
  );
}
