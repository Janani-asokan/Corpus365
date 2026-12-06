import Link from "next/link";
import { config } from "@/lib/config";
import { Logo } from "./logo";

const columns = [
  {
    title: "Marketplace",
    links: [
      { href: "/marketplace", label: "Explore applications" },
      { href: "/categories", label: "Categories" },
      { href: "/hardware", label: "Hardware" },
      { href: "/compare", label: "Compare applications" },
    ],
  },
  {
    title: "Developers",
    links: [
      { href: "/developers/join", label: "Publish an application" },
      { href: "/developers", label: "Why publish on Corpus365" },
      { href: "/developers/resources", label: "Developer resources" },
      { href: "/legal/publisher-terms", label: "Publisher terms" },
    ],
  },
  {
    title: "Partners",
    links: [
      { href: "/partners", label: "Partner programme" },
      { href: "/partners/apply", label: "Become a partner" },
      { href: "/legal/partner-agreement", label: "Partner agreement" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About Corpus365" },
      { href: "/support", label: "Support" },
      { href: "/contact", label: "Contact" },
      { href: "/legal/privacy", label: "Privacy policy" },
      { href: "/legal/terms", label: "Terms and conditions" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="no-print mt-auto bg-ink text-white/75">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.5fr_repeat(4,1fr)]">
        <div className="space-y-4">
          <Logo tone="light" />
          <p className="max-w-xs text-sm leading-relaxed">The platform where applications find their audience. Build it. Publish it. Get discovered.</p>
          <p className="text-sm">
            <a className="hover:text-white" href={`mailto:${config.supportEmail}`}>{config.supportEmail}</a>
          </p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <h2 className="mb-3 text-sm font-semibold text-white">{column.title}</h2>
            <ul className="space-y-2.5 text-sm">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-white">{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-white/55 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Corpus365. Prices exclude GST unless stated.</p>
          <p>Partners earn only from software sold and renewed, never from recruiting.</p>
        </div>
      </div>
    </footer>
  );
}
