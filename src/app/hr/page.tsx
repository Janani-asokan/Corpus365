import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, ShieldCheck, Smartphone, Zap } from "lucide-react";
import { config, hrUrl } from "@/lib/config";
import { currentHrUser } from "@/server/hr/context";
import { HR_SERVICES } from "@/content/hr-services";
import { ServiceIcon } from "@/components/hr/service-icon";

export const metadata: Metadata = {
  title: { absolute: "Corpus365 HR: people management for Indian businesses" },
  description: "Attendance, leave, time tracking, onboarding, performance and HR letters in one place. Now part of Corpus360.",
  alternates: { canonical: `${hrUrl}/` },
};

/** New teams start HR on Corpus360, where it is the "HR & people" add-on. */
const CORPUS360 = "https://corpus360lite.com";

const STEPS = [
  { title: "Start on Corpus360", body: "Sign up or sign in at corpus360lite.com and switch on “HR & people” in Settings → Features." },
  { title: "Add your people", body: "Add staff logins, then give each person a department, designation and reporting manager." },
  { title: "Run HR every day", body: "Your team checks in, applies for leave and logs time; managers approve from one inbox." },
];

function ProductPreview() {
  const rows = [
    ["Mon", "09:02 AM", "06:11 PM", "9h 09m", "Present"],
    ["Tue", "08:57 AM", "06:03 PM", "9h 06m", "Present"],
    ["Wed", "—", "—", "—", "Casual Leave"],
    ["Thu", "09:14 AM", "—", "Running", "Checked in"],
  ];
  return (
    <div className="relative [perspective:1600px]">
      <div aria-hidden className="absolute -inset-8 rounded-[40px] bg-[radial-gradient(circle_at_30%_20%,rgba(21,150,106,0.35),transparent_60%)] blur-2xl" />
      <div className="relative origin-left rotate-x-[8deg] -rotate-y-[14deg] overflow-hidden rounded-2xl border border-white/15 bg-white shadow-[0_40px_80px_-20px_rgba(0,0,0,0.55)] transition-transform duration-700 hover:rotate-x-0 hover:rotate-y-0">
        <div className="flex h-10 items-center gap-2 border-b border-line bg-paper px-4">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 truncate text-[11px] text-ink-muted">corpus360lite.com/app/hr</span>
        </div>
        <div className="flex">
          <div className="hidden w-14 shrink-0 flex-col items-center gap-3 bg-[#10243f] py-4 sm:flex">
            {Array.from({ length: 6 }, (_, i) => <span key={i} className={`size-7 rounded-lg ${i === 2 ? "bg-brand" : "bg-white/10"}`} />)}
          </div>
          <div className="min-w-0 flex-1 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-ink">Attendance summary</p>
              <span className="rounded-full bg-brand-tint px-2.5 py-0.5 text-[11px] font-medium text-brand">General · 9:00 AM – 6:00 PM</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {[["Present", "3"], ["On leave", "1"], ["Hours", "27h 18m"]].map(([k, v]) => (
                <div key={k} className="rounded-lg bg-paper px-3 py-2"><p className="text-[10px] text-ink-muted uppercase">{k}</p><p className="text-sm font-medium text-ink">{v}</p></div>
              ))}
            </div>
            <table className="mt-3 w-full text-left text-[11px]">
              <tbody>
                {rows.map((r) => (
                  <tr key={r[0]} className="border-t border-line">
                    {r.map((c, i) => <td key={i} className={`py-2 pr-2 ${i === 4 ? (c === "Present" ? "text-brand" : c === "Checked in" ? "text-info" : "text-[#7c3aed]") : "text-ink-soft"}`}>{c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-6 -left-4 hidden rotate-[-4deg] rounded-xl border border-line bg-white p-3 shadow-xl sm:block">
        <p className="text-[11px] text-ink-muted">Leave request</p>
        <p className="text-sm font-medium text-ink">Priya S. · 2 days Casual</p>
        <div className="mt-2 flex gap-1.5"><span className="rounded-md bg-brand px-2 py-1 text-[11px] font-medium text-white">Approve</span><span className="rounded-md border border-line px-2 py-1 text-[11px] font-medium text-ink">Reject</span></div>
      </div>
    </div>
  );
}

export default async function HrLandingPage() {
  const { ctx } = await currentHrUser();
  // Teams already running HR here keep their workspace; everyone else starts on Corpus360.
  const primary = ctx ? { href: "/hr/home", label: `Open ${ctx.org.name}` } : { href: `${CORPUS360}/signup`, label: "Get started on Corpus360" };
  return (
    <div className="min-h-dvh bg-white">
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-4 sm:px-6">
          <Link href="/hr" className="flex items-center gap-2.5 text-white">
            <span className="grid size-8 place-items-center rounded-lg bg-brand"><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5" /><path d="M16 5.5a3 3 0 0 1 0 5.6M18 14c1.4.7 2.3 2.4 2.6 5" /></svg></span>
            <span className="text-[1.05rem] font-bold tracking-wide">CORPUS<span className="text-brand-light">365</span> HR</span>
          </Link>
          <nav className="flex items-center gap-1 text-sm font-medium sm:gap-3">
            <a href="#features" className="hidden rounded-lg px-3 py-2 text-white/80 hover:text-white sm:block">Features</a>
            <a href={`${CORPUS360}/pricing`} className="hidden rounded-lg px-3 py-2 text-white/80 hover:text-white sm:block">Pricing</a>
            {!ctx && <a href={`${CORPUS360}/login`} className="rounded-lg px-3 py-2 text-white/90 hover:text-white">Sign in</a>}
            <Link href={primary.href} className="rounded-lg bg-white px-4 py-2 text-ink hover:bg-white/90">{ctx ? "Open HR" : "Get started"}</Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="relative overflow-hidden bg-[#0b1b31] pt-32 pb-24 text-white sm:pt-36 lg:pb-32">
          <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
          <div className="relative mx-auto grid max-w-[1240px] items-center gap-14 px-4 sm:px-6 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-brand-light">
                <span className="size-1.5 rounded-full bg-brand-light" /> Part of Corpus365
              </p>
              <h1 className="mt-5 text-4xl text-white leading-[1.1] font-bold sm:text-5xl lg:text-[56px]">People management that your whole team will actually use</h1>
              <p className="mt-5 max-w-xl text-lg text-white/75">Attendance, leave, time tracking, onboarding, performance, HR letters and approvals in one simple workspace, built for Indian businesses.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={primary.href} className="inline-flex h-12 items-center gap-2 rounded-lg bg-brand px-6 font-medium text-white hover:bg-brand-hover">{primary.label}<ArrowRight className="size-4" aria-hidden /></Link>
                <a href="#features" className="inline-flex h-12 items-center rounded-lg border border-white/25 px-6 font-medium text-white hover:bg-white/10">See features</a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
                {["Sign in with Google, email or mobile OTP", "Works on any phone", "Your data stays in India"].map((x) => <li key={x} className="flex items-center gap-2"><Check className="size-4 text-brand-light" aria-hidden />{x}</li>)}
              </ul>
            </div>
            <ProductPreview />
          </div>
        </section>

        <section id="features" className="scroll-mt-8 py-20 sm:py-24">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="eyebrow">Everything HR needs</p>
              <h2 className="section-title mt-2">{HR_SERVICES.length} services, one sign-in</h2>
              <p className="mt-3 text-ink-soft">Each service works on its own and together: approved leave shows on attendance, timesheets add up time logs, and every request lands in one approvals inbox.</p>
            </div>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {HR_SERVICES.map((s) => (
                <li key={s.key} className="group flex gap-4 rounded-xl border border-line bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-18px_rgba(16,36,63,0.35)]">
                  <ServiceIcon name={s.key} color={s.color} />
                  <div className="min-w-0">
                    <h3 className="text-base font-medium text-ink">{s.title}</h3>
                    <p className="mt-1 text-sm text-ink-muted">{s.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-paper py-20 sm:py-24">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
            <h2 className="section-title text-center">Up and running in an afternoon</h2>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-xl border border-line bg-white p-6">
                  <span className="grid size-10 place-items-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
                  <h3 className="mt-4 text-lg font-medium text-ink">{s.title}</h3>
                  <p className="mt-2 text-sm text-ink-soft">{s.body}</p>
                </li>
              ))}
            </ol>
            <div className="mt-12 grid gap-4 sm:grid-cols-3">
              {[
                { Icon: ShieldCheck, title: "Role-based access", body: "Employees see their own data, managers their team, HR everything." },
                { Icon: Smartphone, title: "Mobile friendly", body: "Check in, apply for leave and approve requests from a phone." },
                { Icon: Zap, title: "Part of Corpus360", body: "Billing, stock, attendance and HR in one Corpus360 account." },
              ].map(({ Icon, title, body }) => (
                <div key={title} className="flex gap-3">
                  <Icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                  <div><p className="font-medium text-ink">{title}</p><p className="mt-1 text-sm text-ink-soft">{body}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
            <div className="rounded-2xl bg-[linear-gradient(120deg,#10243f,#15966a)] px-6 py-12 text-center text-white sm:px-12">
              <h2 className="text-3xl font-bold text-white">Bring your team on board today</h2>
              <p className="mx-auto mt-3 max-w-xl text-white/80">{ctx ? "Your team’s HR is one click away." : "Start on Corpus360 and switch on “HR & people”."}</p>
              <Link href={primary.href} className="mt-7 inline-flex h-12 items-center gap-2 rounded-lg bg-white px-6 font-medium text-ink hover:bg-white/90">{primary.label}<ArrowRight className="size-4" aria-hidden /></Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-3 px-4 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Corpus365. Corpus365 HR is a Corpus365 product.</p>
          <nav className="flex gap-5">
            <Link href="/hr/home" className="hover:text-ink">Existing Corpus365 HR workspace</Link>
            <a href={config.appUrl} className="hover:text-ink">Corpus365 marketplace</a>
            <a href={`${config.appUrl}/legal/privacy`} className="hover:text-ink">Privacy</a>
            <a href={`${config.appUrl}/contact`} className="hover:text-ink">Contact</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
