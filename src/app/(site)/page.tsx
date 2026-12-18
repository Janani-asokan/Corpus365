import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Briefcase,
  Calculator,
  ClipboardCheck,
  Code,
  CreditCard,
  Dumbbell,
  Eye,
  GraduationCap,
  HeartPulse,
  Layers,
  LifeBuoy,
  Lock,
  Megaphone,
  Rocket,
  Search,
  ShoppingBag,
  Tags,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { catalogFacets, listProducts, startingPrice, type ProductWithPlans } from "@/server/services/catalog.service";
import { mediaUrl } from "@/server/services/media.service";
import { APP_CATEGORIES, INDUSTRIES, categoryName } from "@/domain/marketplace";
import { TIERS } from "@/domain/tiers";
import { bpsToPercent } from "@/domain/money";
import { formatMoney } from "@/lib/format";
import { LinkButton } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { ProductCard } from "@/components/catalog/product-card";
import { AppLogo } from "@/components/catalog/app-logo";
import { HeroOrbit } from "@/components/home/hero-orbit";
import type { ShowcaseApp } from "@/components/home/hero-showcase-types";
import { CountUp } from "@/components/motion/count-up";
import { Section, SectionHeading } from "@/components/home/section";
import { HrSpotlight } from "@/components/home/hr-spotlight";
import { PhotoStack } from "@/components/home/photo-stack";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Corpus365: Build it. Publish it. Get discovered." },
  description:
    "Corpus365 is the application marketplace where developers publish their software and businesses discover, compare, try and subscribe to the tools they need.",
  alternates: { canonical: "/" },
};

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  "business-erp": Briefcase,
  "accounting-finance": Calculator,
  education: GraduationCap,
  healthcare: HeartPulse,
  "fitness-wellness": Dumbbell,
  "retail-pos": ShoppingBag,
  "human-resources": Users,
  productivity: Layers,
  marketing: Megaphone,
  "developer-tools": Code,
};

const DEVELOPER_STEPS = [
  { title: "Create your developer account", text: "Free to join. Set up your publisher profile in minutes." },
  { title: "Submit your application", text: "Add your logo, screenshots, demo video, features and pricing." },
  { title: "Complete the review process", text: "Our team checks every listing for quality and accuracy." },
  { title: "Publish your application", text: "Go live when you're ready, with your own public product page." },
  { title: "Reach potential customers", text: "Appear in search, categories and comparisons." },
  { title: "Grow your application business", text: "Track views, enquiries, trials and subscriptions." },
];

const JOURNEYS = [
  { who: "For developers", steps: ["Build", "Submit", "Review", "Publish", "Grow"], href: "/developers", cta: "Start publishing" },
  { who: "For customers", steps: ["Discover", "Compare", "Try", "Subscribe", "Use"], href: "/marketplace", cta: "Explore applications" },
  { who: "For partners", steps: ["Register", "Promote", "Connect", "Sell", "Earn"], href: "/partners", cta: "Become a partner" },
];

const TRUST = [
  { Icon: ClipboardCheck, title: "Every application is reviewed", text: "Listings are checked by the Corpus365 team before they go live, and can be suspended if they break the rules." },
  { Icon: BadgeCheck, title: "Know who built it", text: "Each application shows its publisher, with a verified badge once we have confirmed their identity." },
  { Icon: Tags, title: "Transparent pricing", text: "Plans and prices are shown up front, before you sign up. GST is shown at checkout." },
  { Icon: Lock, title: "Secure accounts", text: "Passwords are hashed, sessions are server-side and every action is checked against your role." },
  { Icon: CreditCard, title: "Secure payments", text: "Payments are processed by Razorpay and verified on our server before anything is delivered." },
  { Icon: LifeBuoy, title: "Help when you need it", text: "Raise support requests from your account and reach publishers directly from their product pages." },
];

function toShowcase(product: ProductWithPlans): ShowcaseApp {
  const price = startingPrice(product);
  return {
    name: product.name,
    publisher: product.publisher.name,
    category: categoryName(product.category),
    price: price ? `${formatMoney(price.amount)}/${price.interval === "month" ? "mo" : "yr"}` : null,
    logoUrl: mediaUrl(product.logoAssetId),
    monogram: product.name.slice(0, 1),
  };
}

export default async function HomePage() {
  const [featured, popular, newest, hardware, facets] = await Promise.all([
    listProducts({ type: "app", sort: "featured", limit: 6 }),
    listProducts({ type: "app", sort: "popular", limit: 4 }),
    listProducts({ type: "app", sort: "newest", limit: 4 }),
    listProducts({ type: "hardware", limit: 6 }),
    catalogFacets(),
  ]);
  const showcase = featured.filter((p) => p.status === "live").concat(featured.filter((p) => p.status !== "live")).map(toShowcase);

  return (
    <>
      {/* B. Hero */}
      <section data-tilt-area className="relative overflow-hidden bg-[#0d1f38] text-white">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(55%_70%_at_80%_35%,rgb(216_38_2/0.28),transparent_65%),radial-gradient(40%_50%_at_10%_10%,rgb(254_191_18/0.07),transparent_70%)]" />
        <div aria-hidden className="animate-orb absolute -top-24 -left-24 size-96 rounded-full bg-amber/[0.07] blur-3xl" />
        <div aria-hidden className="animate-orb absolute right-[-6rem] bottom-[-8rem] size-[28rem] rounded-full bg-brand/20 blur-3xl [animation-delay:-7s]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><div className="floor-3d" /></div>
        <div className="container-page relative grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-amber backdrop-blur">
              <Rocket className="size-3.5" aria-hidden /> Build it. Publish it. Get discovered.
            </p>
            <h1 className="mt-6 text-4xl leading-[1.05] font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Build Something Great. <span className="text-flame">Let the World Discover It.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
              Publish your applications, reach new customers and grow your digital business. Discover powerful software solutions built by developers across different industries.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <LinkButton href="/developers/join" size="lg" className="shadow-[0_12px_30px_-8px_rgb(216_38_2/0.7)]">
                Publish Your Application <ArrowRight className="size-4" aria-hidden />
              </LinkButton>
              <LinkButton href="/marketplace" variant="inverse" size="lg">
                Explore Marketplace
              </LinkButton>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-white/10 pt-6 text-sm">
              <div><dt className="text-white/55">Categories</dt><dd className="mt-1 text-2xl font-semibold text-white"><CountUp value={APP_CATEGORIES.length} /></dd></div>
              <div><dt className="text-white/55">Industries</dt><dd className="mt-1 text-2xl font-semibold text-white"><CountUp value={INDUSTRIES.length} /></dd></div>
              <div><dt className="text-white/55">Joining fee</dt><dd className="mt-1 text-2xl font-semibold text-white">₹0</dd></div>
            </dl>
          </div>
          <HeroOrbit apps={showcase} />
        </div>
        {/* Industries we serve, drifting past */}
        <div className="marquee relative border-t border-white/10 bg-white/[0.03] py-4">
          <ul className="marquee-track flex gap-3" aria-label="Industries on Corpus365">
            {[...INDUSTRIES, ...INDUSTRIES].map((ind, i) => (
              <li key={`${ind.slug}-${i}`} aria-hidden={i >= INDUSTRIES.length || undefined}>
                <Link href={`/marketplace?industry=${ind.slug}`} tabIndex={i >= INDUSTRIES.length ? -1 : undefined} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm whitespace-nowrap text-white/80 transition hover:border-amber/60 hover:text-white">
                  <span className="size-1.5 rounded-full bg-amber" aria-hidden />
                  {ind.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Corpus365 HR spotlight */}
      <HrSpotlight />

      {/* C. Discovery */}
      <Section tone="grey">
        <SectionHeading eyebrow="Marketplace" title="Discover Applications That Move Your Business Forward." />
        <form action="/marketplace" role="search" className="grid gap-3 rounded-2xl border border-line bg-white p-3 shadow-[var(--shadow-card)] md:grid-cols-[1fr_220px_220px_auto]">
          <label htmlFor="home-q" className="sr-only">Search applications</label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <Input id="home-q" name="q" type="search" placeholder="Search by name, feature or publisher" className="border-transparent bg-paper pl-9" />
          </div>
          <label htmlFor="home-category" className="sr-only">Category</label>
          <Select id="home-category" name="category" defaultValue="" className="border-transparent bg-paper">
            <option value="">All categories</option>
            {APP_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </Select>
          <label htmlFor="home-industry" className="sr-only">Industry</label>
          <Select id="home-industry" name="industry" defaultValue="" className="border-transparent bg-paper">
            <option value="">All industries</option>
            {INDUSTRIES.map((i) => <option key={i.slug} value={i.slug}>{i.name}</option>)}
          </Select>
          <button type="submit" className="h-11 rounded-lg bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-hover">Search</button>
        </form>

        <div className="mt-12 flex items-end justify-between gap-4">
          <h3 className="text-xl font-semibold">Featured applications</h3>
          <Link href="/marketplace" className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">Browse all <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <CompactList title="Popular this month" href="/marketplace?sort=popular" products={popular} />
          <CompactList title="Recently published" href="/marketplace?sort=newest" products={newest} />
        </div>
      </Section>

      {/* D. Categories */}
      <Section>
        <SectionHeading eyebrow="Explore categories" title="Software for every kind of business" action={<LinkButton href="/categories" variant="secondary">All categories</LinkButton>} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {APP_CATEGORIES.map((c) => {
            const Icon = CATEGORY_ICONS[c.slug] ?? Layers;
            const n = facets.categories.get(c.slug) ?? 0;
            return (
              <Link key={c.slug} data-reveal href={`/categories/${c.slug}`} style={{ "--reveal-delay": `${(APP_CATEGORIES.indexOf(c) % 5) * 70}ms` } as React.CSSProperties} className="lift-3d group rounded-[var(--radius-card)] border border-line bg-white p-5 hover:border-brand/40">
                <span className="grid size-11 place-items-center rounded-xl bg-brand-tint text-brand transition group-hover:bg-brand group-hover:text-white">
                  <Icon className="size-5" aria-hidden />
                </span>
                <p className="mt-4 font-semibold text-ink">{c.name}</p>
                <p className="mt-1 text-xs text-ink-muted">{n > 0 ? `${n} application${n === 1 ? "" : "s"}` : "Be the first to publish"}</p>
              </Link>
            );
          })}
        </div>
      </Section>

      {/* E. For developers */}
      <Section tone="navy" className="relative overflow-hidden">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="eyebrow mb-3 !text-brand-light">For developers</p>
            <h2 className="section-title !text-white">You Build the Application. We Help You Reach the Audience.</h2>
            <p className="mt-4 max-w-xl text-lg text-white/70">Turn your application into a discoverable digital product. Publish it on Corpus365 and connect with customers looking for solutions like yours.</p>
            <ol className="mt-8 grid gap-3 sm:grid-cols-2">
              {DEVELOPER_STEPS.map((step, i) => (
                <li key={step.title} data-reveal style={{ "--reveal-delay": `${i * 60}ms` } as React.CSSProperties} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur transition hover:border-amber/40 hover:bg-white/[0.07]">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-semibold text-white">{i + 1}</span>
                  <div>
                    <p className="text-sm font-semibold text-white">{step.title}</p>
                    <p className="mt-0.5 text-xs text-white/60">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/developers/join" size="lg">Become a Publisher</LinkButton>
              <LinkButton href="/developers" variant="inverse" size="lg">How publishing works</LinkButton>
            </div>
          </div>
          <DeveloperConsolePreview />
        </div>
      </Section>

      {/* F. For customers */}
      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow mb-3">For customers</p>
            <h2 className="section-title">Find the Right Software for the Way You Work.</h2>
            <p className="section-lead">Search by what you need, filter by your industry, and compare applications side by side: features, pricing, trials and publisher details on one screen. Try free where a trial is offered, then subscribe and pay securely online.</p>
            <LinkButton href="/marketplace" size="lg" className="mt-8">Explore Applications</LinkButton>
          </div>
          <div>
          <PhotoStack />
          <div className="mt-14 grid gap-4 sm:grid-cols-2">
            {[
              { Icon: Search, title: "Discover", text: "Search by name, feature or publisher; browse by category and industry." },
              { Icon: Layers, title: "Compare", text: "Put up to three applications side by side before you decide." },
              { Icon: Eye, title: "Evaluate", text: "Screenshots, demo videos, documentation and verified reviews." },
              { Icon: CreditCard, title: "Subscribe", text: "Start a free trial where available, then subscribe online." },
            ].map(({ Icon, title, text }) => (
              <div key={title} data-reveal className="lift-3d rounded-[var(--radius-card)] border border-line bg-paper p-5">
                <Icon className="size-5 text-brand" aria-hidden />
                <p className="mt-3 font-semibold text-ink">{title}</p>
                <p className="mt-1 text-sm">{text}</p>
              </div>
            ))}
          </div>
          </div>
        </div>
      </Section>

      {/* G. For channel partners */}
      <Section tone="grey">
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="eyebrow mb-3">For channel partners</p>
            <h2 className="section-title">Build Your Business Through Software Partnerships.</h2>
            <p className="section-lead">
              Accountants, IT shops, consultants and freelancers refer businesses with a personal link or code, help them get set up, install hardware and provide local support. You earn on the first sale and on every renewal, paid monthly. No joining fee, and never from recruiting.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/partners/apply" size="lg">Become a partner</LinkButton>
              <LinkButton href="/partners" size="lg" variant="secondary">See how partners earn</LinkButton>
            </div>
          </div>
          <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-[var(--shadow-card)]">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Partner commission by tier</caption>
              <thead className="bg-ink text-white">
                <tr><th scope="col" className="px-4 py-3 font-medium">Tier</th><th scope="col" className="px-4 py-3 font-medium">Active clients</th><th scope="col" className="px-4 py-3 font-medium">On sale</th><th scope="col" className="px-4 py-3 font-medium">On renewal</th></tr>
              </thead>
              <tbody>
                {TIERS.map((tier, i) => (
                  <tr key={tier.id} className="border-t border-line">
                    <td className="px-4 py-3 font-medium text-ink">{tier.name.replace(" Channel Partner", "")}</td>
                    <td className="px-4 py-3">{i === TIERS.length - 1 ? `${tier.minActiveClients}+` : `${tier.minActiveClients}–${TIERS[i + 1]!.minActiveClients - 1}`}{tier.minRenewalRate && ` · ${bpsToPercent(tier.minRenewalRate)} renewing`}</td>
                    <td className="px-4 py-3 font-semibold text-brand">{bpsToPercent(tier.saleRate)}</td>
                    <td className="px-4 py-3 font-semibold text-brand">{bpsToPercent(tier.renewalRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-line px-4 py-3 text-xs">App subscriptions. Hardware earns a one-time margin plus installation fees. Rates confirmed in your written agreement.</p>
          </div>
        </div>
      </Section>

      {/* H. Hardware */}
      <Section>
        <SectionHeading eyebrow="Hardware marketplace" title="Devices that work with your applications" lead="Sold with the apps, installed and serviced by Corpus365 channel partners." action={<LinkButton href="/hardware" variant="secondary">All hardware</LinkButton>} />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {hardware.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </Section>

      {/* I. How it works */}
      <Section tone="grey">
        <SectionHeading eyebrow="How Corpus365 works" title="Three journeys, one platform" align="center" />
        <div className="grid gap-6 lg:grid-cols-3">
          {JOURNEYS.map((j) => (
            <div key={j.who} data-reveal className="lift-3d flex flex-col rounded-[var(--radius-card)] border border-line bg-white p-6 shadow-[var(--shadow-card)]">
              <h3 className="text-lg font-semibold">{j.who}</h3>
              <ol className="mt-5 flex flex-1 flex-col gap-3">
                {j.steps.map((s, i) => (
                  <li key={s} className="flex items-center gap-3">
                    <span className={i === j.steps.length - 1 ? "grid size-8 place-items-center rounded-full bg-brand text-sm font-semibold text-white" : "grid size-8 place-items-center rounded-full bg-paper text-sm font-semibold text-ink"}>{i + 1}</span>
                    <span className="font-medium text-ink">{s}</span>
                  </li>
                ))}
              </ol>
              <Link href={j.href} className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">{j.cta} <ArrowRight className="size-4" aria-hidden /></Link>
            </div>
          ))}
        </div>
      </Section>

      {/* J. Trust */}
      <Section>
        <SectionHeading eyebrow="Trust and security" title="A Marketplace Built Around Trust." />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {TRUST.map(({ Icon, title, text }) => (
            <div key={title} data-reveal className="lift-3d rounded-[var(--radius-card)] border border-line bg-white p-6">
              <Icon className="size-6 text-brand" aria-hidden />
              <h3 className="mt-4 text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm">{text}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* K. Final CTA */}
      <section className="relative overflow-hidden bg-brand">
        <div aria-hidden className="absolute inset-0 bg-[url('/images/all-hands.webp')] bg-cover bg-center opacity-20 mix-blend-luminosity" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-brand via-brand/90 to-brand/60" />
        <div className="container-page relative flex flex-col items-start justify-between gap-6 py-16 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Your Next Opportunity Starts Here.</h2>
            <p className="mt-2 text-white/85">Publish what you’ve built, or find what your business needs.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/developers/join" variant="white" size="lg">Publish Your Application</LinkButton>
            <LinkButton href="/marketplace" variant="inverse" size="lg">Discover Applications</LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}

function CompactList({ title, href, products }: { title: string; href: string; products: ProductWithPlans[] }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">{title}</h3>
        <Link href={href} className="text-sm font-medium text-brand hover:underline">See all</Link>
      </div>
      <ul className="divide-y divide-line">
        {products.map((p) => (
          <li key={p.id}>
            <Link href={`/marketplace/${p.slug}`} className="flex items-center gap-3 py-3 hover:text-ink">
              <AppLogo product={p} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink">{p.name}</p>
                <p className="truncate text-xs">{categoryName(p.category)} · {p.publisher.name}</p>
              </div>
              <ArrowRight className="size-4 text-ink-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Illustration of the publisher console, labelled as sample data. */
function DeveloperConsolePreview() {
  const rows = [
    { name: "Your application", status: "Published", tone: "bg-brand/15 text-brand-light" },
    { name: "Version 2.0 listing", status: "Under review", tone: "bg-white/10 text-white/80" },
  ];
  return (
    <div className="relative rounded-2xl border border-white/10 bg-ink-soft p-5 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.5)]">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm font-semibold text-white">Publisher console</p>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-white/70">Sample data</span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {[
          { Icon: Layers, label: "Published apps", value: "2" },
          { Icon: Eye, label: "Application views", value: "1,284" },
          { Icon: UserRound, label: "Enquiries", value: "37" },
          { Icon: Rocket, label: "Trial registrations", value: "52" },
          { Icon: BarChart3, label: "Subscriptions", value: "18" },
        ].map(({ Icon, label, value }) => (
          <div key={label} className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
            <Icon className="size-4 text-brand-light" aria-hidden />
            <p className="mt-2 text-lg font-semibold text-white">{value}</p>
            <p className="text-[11px] text-white/55">{label}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex h-20 items-end gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-3" aria-hidden>
        {[30, 42, 38, 55, 48, 62, 58, 70, 66, 80, 74, 88].map((h, i) => (
          <span key={i} className={i === 11 ? "w-full rounded-sm bg-brand" : "w-full rounded-sm bg-white/15"} style={{ height: `${h}%` }} />
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center justify-between rounded-lg bg-white/[0.04] px-3 py-2 text-xs">
            <span className="text-white/85">{r.name}</span>
            <span className={`rounded-full px-2 py-0.5 ${r.tone}`}>{r.status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
