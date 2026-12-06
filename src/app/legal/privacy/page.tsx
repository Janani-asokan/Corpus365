import type { Metadata } from "next";
import { ProsePage } from "@/components/content/prose-page";
import { config } from "@/lib/config";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/legal/privacy" } };

export default function PrivacyPage() {
  return (
    <ProsePage eyebrow="Legal" title="Privacy policy" note="Plain-language summary for review by a qualified lawyer before launch. Where it differs from a signed agreement, the agreement governs.">
      <section><h2>What we collect</h2><ul><li>Account details you give us: name, email, phone, business name and city.</li><li>Orders, subscriptions and invoices, including your GSTIN if you add one.</li><li>Messages you send: enquiries to publishers, support requests and reviews.</li><li>Aggregated page-view counts per application (no personal browsing profile).</li></ul></section>
      <section><h2>What we don’t store</h2><p>Card, UPI and bank details are handled by our payment provider (Razorpay); we never see or store them. Passwords are stored only as secure hashes.</p></section>
      <section><h2>Who we share with</h2><ul><li><strong>Publishers</strong>: when you subscribe to, start a trial of, or ask about an application, its publisher receives your name, business and contact email so they can provide access and support.</li><li><strong>Your channel partner</strong>, if you were referred by one, to help you set up.</li><li>Payment and email providers, only as needed to run the service.</li></ul></section>
      <section><h2>Cookies</h2><p>We use essential cookies only: your sign-in session, your cart and a partner referral code. No advertising trackers.</p></section>
      <section><h2>Your choices</h2><p>You can update your profile in Settings. To export or delete your data, email <a href={`mailto:${config.supportEmail}`} className="text-brand underline">{config.supportEmail}</a>.</p></section>
    </ProsePage>
  );
}
