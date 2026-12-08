import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/button";
import { ProsePage } from "@/components/content/prose-page";

export const metadata: Metadata = {
  title: "About Corpus365",
  description: "Corpus365 is an application marketplace connecting software developers with businesses, supported by local channel partners and hardware.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <ProsePage eyebrow="About us" title="The platform where applications find their audience" intro="Corpus365 connects the people who build software with the businesses that need it.">
      <section>
        <h2>Why we exist</h2>
        <p>Great applications often go unnoticed, and businesses spend weeks searching for tools that fit the way they work. Corpus365 brings both sides together in one marketplace: developers publish and grow, customers discover, compare, try and subscribe.</p>
      </section>
      <section>
        <h2>One ecosystem</h2>
        <ul>
          <li><strong>Applications</strong> from Corpus365 and independent publishers, each reviewed before it goes live.</li>
          <li><strong>Hardware</strong> that works with the apps: printers, scanners, attendance devices and POS terminals.</li>
          <li><strong>Channel partners</strong>: local accountants, IT shops and consultants who help businesses choose, install and use their software, and earn on every sale and renewal.</li>
        </ul>
      </section>
      <section>
        <h2>How we work</h2>
        <ul>
          <li>Every listing shows who published it and what it costs.</li>
          <li>Reviews come only from customers who have used the application.</li>
          <li>Partners earn only from software sold and renewed, never from recruiting.</li>
        </ul>
      </section>
      <div className="flex flex-wrap gap-3 pt-2">
        <LinkButton href="/marketplace">Explore applications</LinkButton>
        <LinkButton href="/developers" variant="secondary">Publish your application</LinkButton>
      </div>
    </ProsePage>
  );
}
