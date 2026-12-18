import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, Clock, ShieldCheck, Smartphone, Zap } from "lucide-react";
import { config, hrUrl } from "@/lib/config";
import { currentHrUser } from "@/server/hr/context";
import { HR_SERVICES } from "@/content/hr-services";
import { ServiceIcon } from "@/components/hr/service-icon";
import { Layer, Tilt3D } from "@/components/home/tilt-3d";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";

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
    <Tilt3D className="relative w-full" innerClassName="relative" rx={8} ry={-14} strength={9}>
      <div aria-hidden className="absolute -inset-8 rounded-[40px] bg-[radial-gradient(circle_at_30%_20%,rgba(216,38,2,0.35),transparent_60%)] blur-2xl" style={{ transform: "translateZ(-160px)" }} />
      <div aria-hidden className="absolute inset-x-[6%] -top-[6%] bottom-[8%] rounded-2xl border border-white/10 bg-white/[0.05]" style={{ transform: "translateZ(-70px)" }} />
      <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white shadow-[0_40px_80px_-20px_rgba(0,0,0,0.55)]">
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
      <Layer depth={90} className="absolute -bottom-8 -left-6 hidden sm:block">
        <div className="animate-float-a rounded-xl border border-line bg-white p-3 shadow-[0_24px_40px_-12px_rgba(0,0,0,0.5)]">
          <p className="text-[11px] text-ink-muted">Leave request</p>
          <p className="text-sm font-medium text-ink">Priya S. · 2 days Casual</p>
          <div className="mt-2 flex gap-1.5"><span className="rounded-md bg-brand px-2 py-1 text-[11px] font-medium text-white">Approve</span><span className="rounded-md border border-line px-2 py-1 text-[11px] font-medium text-ink">Reject</span></div>
        </div>
      </Layer>
      <Layer depth={120} className="absolute -top-8 -right-4 hidden sm:block">
        <div className="animate-float-b rounded-xl border border-white/20 bg-[#0d1f38] p-3 text-white shadow-[0_24px_40px_-12px_rgba(0,0,0,0.6)]">
          <p className="flex items-center gap-1.5 text-[11px] text-white/60"><Clock className="size-3" aria-hidden />Today · General shift</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tracking-wider text-amber">09:02</p>
          <span className="mt-1.5 inline-block rounded-md bg-brand px-2 py-1 text-[11px] font-medium">Checked in</span>
        </div>
      </Layer>
      <Layer depth={60} className="absolute -right-6 bottom-10 hidden lg:block">
        <div className="animate-float-a flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 shadow-[0_20px_36px_-12px_rgba(0,0,0,0.45)] [animation-delay:-3s]">
          <CheckCircle2 className="size-4 text-success" aria-hidden />
          <span className="text-xs font-medium text-ink">Timesheet approved · 38h 30m</span>
        </div>
      </Layer>
    </Tilt3D>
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
          <Link href="/hr" className="flex items-center gap-2 text-white" aria-label="Corpus365 HR">
            <Image src="/brand/corpus365-logo-light.webp" alt="Corpus365" width={399} height={128} priority className="h-8 w-auto sm:h-9" />
            <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-xs font-bold tracking-wide">HR</span>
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
        <RevealOnScroll />
        <section data-tilt-area className="relative overflow-hidden bg-[#0d1f38] pt-32 pb-24 text-white sm:pt-36 lg:pb-32">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_70%_at_80%_35%,rgb(216_38_2/0.28),transparent_65%),radial-gradient(35%_50%_at_5%_5%,rgb(254_191_18/0.08),transparent_70%)]" />
          <div aria-hidden className="animate-orb absolute right-[-6rem] bottom-[-8rem] size-[28rem] rounded-full bg-brand/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><div className="floor-3d" /></div>
          <div className="relative mx-auto grid max-w-[1240px] items-center gap-14 px-4 sm:px-6 lg:grid-cols-[1fr_1.05fr]">
            <div className="animate-fade-up">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-amber backdrop-blur">
                <span className="size-1.5 rounded-full bg-amber" /> Now part of Corpus360
              </p>
              <h1 className="mt-5 text-4xl text-white leading-[1.1] font-bold sm:text-5xl lg:text-[56px]">People management that your <span className="text-flame">whole team will actually use</span></h1>
              <p className="mt-5 max-w-xl text-lg text-white/75">Attendance, leave, time tracking, onboarding, performance, HR letters and approvals in one simple workspace, built for Indian businesses.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={primary.href} className="inline-flex h-12 items-center gap-2 rounded-lg bg-brand px-6 font-medium text-white shadow-[0_12px_30px_-8px_rgb(216_38_2/0.7)] hover:bg-brand-hover">{primary.label}<ArrowRight className="size-4" aria-hidden /></Link>
                <a href="#features" className="inline-flex h-12 items-center rounded-lg border border-white/25 px-6 font-medium text-white hover:bg-white/10">See features</a>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
                {["One Corpus360 sign-in", "Works on any phone", "Your data stays in India"].map((x) => <li key={x} className="flex items-center gap-2"><Check className="size-4 text-amber" aria-hidden />{x}</li>)}
              </ul>
            </div>
            <ProductPreview />
          </div>
        </section>

        <section id="features" className="scroll-mt-8 py-20 sm:py-24">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
            <div data-reveal className="max-w-2xl">
              <p className="eyebrow">Everything HR needs</p>
              <h2 className="section-title mt-2">{HR_SERVICES.length} services, one sign-in</h2>
              <p className="mt-3 text-ink-soft">Each service works on its own and together: approved leave shows on attendance, timesheets add up time logs, and every request lands in one approvals inbox.</p>
            </div>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {HR_SERVICES.map((s, i) => (
                <li key={s.key} data-reveal style={{ "--reveal-delay": `${(i % 3) * 80}ms` } as React.CSSProperties} className="lift-3d group flex gap-4 rounded-xl border border-line bg-white p-5 hover:border-brand/30">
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
            <h2 data-reveal className="section-title text-center">Up and running in an afternoon</h2>
            <ol className="relative mt-12 grid gap-6 md:grid-cols-3">
              <li aria-hidden className="absolute top-11 right-[16%] left-[16%] hidden h-px bg-[linear-gradient(90deg,transparent,#d82602,#febf12,transparent)] md:block" />
              {STEPS.map((s, i) => (
                <li key={s.title} data-reveal style={{ "--reveal-delay": `${i * 120}ms` } as React.CSSProperties} className="lift-3d relative rounded-xl border border-line bg-white p-6">
                  <span className="grid size-10 place-items-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffb067,#d82602_60%,#9a1b00)] text-sm font-bold text-white shadow-[0_10px_20px_-6px_rgb(216_38_2/0.6),inset_0_-3px_6px_rgb(0_0_0/0.25)]">{i + 1}</span>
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
                <div key={title} data-reveal className="flex gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-tint"><Icon className="size-5 text-brand" aria-hidden /></span>
                  <div><p className="font-medium text-ink">{title}</p><p className="mt-1 text-sm text-ink-soft">{body}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
            <div data-reveal className="relative overflow-hidden rounded-2xl bg-[linear-gradient(120deg,#0d1f38,#10243f_45%,#d82602)] px-6 py-14 text-center text-white shadow-[0_40px_80px_-30px_rgb(13_31_56/0.6)] sm:px-12">
              <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden"><div className="floor-3d" /></div>
              <div aria-hidden className="float-mark absolute top-6 right-8 hidden w-16 md:block"><Image src="/brand/corpus365-mark.webp" alt="" width={219} height={256} className="w-full drop-shadow-[0_18px_24px_rgb(0_0_0/0.45)]" /></div>
              <div className="relative">
              <h2 className="text-3xl font-bold text-white">Bring your team on board today</h2>
              <p className="mx-auto mt-3 max-w-xl text-white/80">{ctx ? "Your team’s HR is one click away." : "Start on Corpus360 and switch on “HR & people”."}</p>
              <Link href={primary.href} className="mt-7 inline-flex h-12 items-center gap-2 rounded-lg bg-white px-6 font-medium text-ink hover:bg-white/90">{primary.label}<ArrowRight className="size-4" aria-hidden /></Link>
              </div>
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
