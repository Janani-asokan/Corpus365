import Image from "next/image";
import { ArrowRight, CalendarCheck2, CheckCircle2, Clock3, FileText, LogIn, Plane, Target, Timer, UserPlus, Users } from "lucide-react";
import { LinkButton } from "@/components/ui/button";
import { Layer, Tilt3D } from "./tilt-3d";

/** HR runs inside Corpus360 as the "HR & people" add-on. */
const CORPUS360_URL = "https://corpus360lite.com";

const FEATURES = [
  { Icon: Clock3, label: "Attendance and shifts" },
  { Icon: CalendarCheck2, label: "Leave and holidays" },
  { Icon: Timer, label: "Time logs and timesheets" },
  { Icon: UserPlus, label: "Onboarding and exits" },
  { Icon: Target, label: "Performance and OKRs" },
  { Icon: FileText, label: "HR letters and files" },
  { Icon: Plane, label: "Travel and claims" },
  { Icon: Users, label: "Reports and approvals" },
];

/** Landing-page feature for Corpus365 HR, with a tilting 3D product scene. */
export function HrSpotlight() {
  return (
    <section data-tilt-area className="relative overflow-hidden bg-white py-16 sm:py-20 lg:py-24">
      <div aria-hidden className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(60%_60%_at_60%_50%,rgb(21_150_106/0.10),transparent_70%)]" />
      <div className="container-page relative grid items-center gap-14 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand">New · Built by Corpus365</p>
          <h2 className="section-title mt-5">Corpus365 HR. Your whole team, in one place.</h2>
          <p className="section-lead">
            Check-ins, leave, timesheets, onboarding, performance and HR letters, with approvals that reach the right manager. Part of Corpus360: sign in at corpus360lite.com and switch on “HR & people”.
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {FEATURES.map(({ Icon, label }) => (
              <li key={label} className="flex items-center gap-3 text-sm font-medium text-ink">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-tint text-brand"><Icon className="size-4" aria-hidden /></span>
                {label}
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap gap-3">
            <LinkButton href={CORPUS360_URL} size="lg">Open Corpus365 HR <ArrowRight className="size-4" aria-hidden /></LinkButton>
            <LinkButton href="/marketplace/corpus365-hr" variant="secondary" size="lg">Details</LinkButton>
          </div>
        </div>

        <Tilt3D className="mx-auto w-full max-w-xl" innerClassName="relative aspect-[1/1] w-full sm:aspect-[6/5]" rx={6} ry={-16} strength={7}>
          <Layer depth={-40} className="absolute inset-x-[6%] inset-y-[4%] overflow-hidden rounded-3xl shadow-[0_40px_90px_-30px_rgb(15_23_42/0.55)]">
            <Image src="/images/hr-team.webp" alt="Two colleagues celebrating at a desk" fill sizes="(min-width: 1024px) 560px, 90vw" className="object-cover" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/60 via-ink/10 to-transparent" />
          </Layer>

          <Layer depth={70} className="absolute top-[8%] left-1 w-40 sm:-left-6 sm:w-52">
            <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_24px_50px_-12px_rgb(15_23_42/0.45)]">
              <p className="text-[11px] font-medium text-ink-muted">Today · General shift</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-wider text-ink">09:02</p>
              <span className="mt-3 flex items-center justify-center gap-1.5 rounded-lg bg-brand py-2 text-xs font-semibold text-white"><LogIn className="size-3.5" aria-hidden /> Checked in</span>
            </div>
          </Layer>

          <Layer depth={120} className="absolute right-0 bottom-[16%] hidden w-56 sm:-right-6 sm:block">
            <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_24px_50px_-12px_rgb(15_23_42/0.45)]">
              <p className="text-xs font-semibold text-ink">Leave balance</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[["Casual", "8 / 12"], ["Earned", "15 / 15"], ["Sick", "11 / 12"], ["Without pay", "30 / 30"]].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-paper px-2.5 py-2">
                    <p className="text-[10px] text-ink-muted">{k}</p>
                    <p className="text-sm font-semibold text-ink">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          </Layer>

          <Layer depth={95} className="absolute bottom-[2%] left-[8%] w-56 sm:w-60">
            <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 shadow-[0_20px_40px_-12px_rgb(15_23_42/0.45)]">
              <CheckCircle2 className="size-5 shrink-0 text-brand" aria-hidden />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-ink">Timesheet approved</p>
                <p className="truncate text-[10px] text-ink-muted">Week of 7 Dec · 38h 30m</p>
              </div>
            </div>
          </Layer>

          <Layer depth={30} className="absolute top-3 right-[10%]">
            <span className="rounded-full bg-ink/70 px-2 py-0.5 text-[10px] text-white/90 backdrop-blur">Sample data</span>
          </Layer>
        </Tilt3D>
      </div>
    </section>
  );
}
