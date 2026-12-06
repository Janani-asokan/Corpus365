import type { Metadata } from "next";
import { ProsePage } from "@/components/content/prose-page";

export const metadata: Metadata = { title: "Terms and conditions", alternates: { canonical: "/legal/terms" } };

export default function TermsPage() {
  return (
    <ProsePage eyebrow="Legal" title="Terms and conditions" note="Plain-language summary for review by a qualified lawyer before launch. Where it differs from a signed agreement, the agreement governs.">
      <section><h2>The marketplace</h2><p>Corpus365 lists applications published by Corpus365 and by independent publishers, and hardware sold through Corpus365. Each listing names its publisher. Publishers are responsible for their applications; Corpus365 reviews listings before they are published but does not guarantee third-party software.</p></section>
      <section><h2>Subscriptions and payments</h2><ul><li>Prices are shown before you pay; GST is added at checkout.</li><li>Subscriptions renew at the end of each period unless you turn off auto-renew in your account. Renewals are billed by payment link; access continues for 7 days while a renewal is unpaid.</li><li>Free trials end automatically; you are never charged without choosing a plan.</li></ul></section>
      <section><h2>Reviews</h2><p>Only customers who have used an application through Corpus365 may review it. Reviews must be honest and lawful; we may hide reviews that are not.</p></section>
      <section><h2>Acceptable use</h2><p>Don’t misuse the service, attempt to access other accounts, or upload content you don’t have the right to share.</p></section>
    </ProsePage>
  );
}
