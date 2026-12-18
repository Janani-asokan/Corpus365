import type { ReactNode } from "react";
import Image from "next/image";
import { BadgeCheck, LayoutGrid, ShieldCheck } from "lucide-react";

const POINTS = [
  { icon: LayoutGrid, title: "Every app in one place", text: "Discover, try and subscribe to business software." },
  { icon: ShieldCheck, title: "Secure by default", text: "Encrypted sign-in, and every role checked on the server." },
  { icon: BadgeCheck, title: "GST invoices, instantly", text: "Licences and invoices land in your inbox." },
];

/** Split sign-in layout: brand panel on large screens, the form card beside it. */
export function AuthShell({ title, description, children, footer }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="bg-paper">
      <div className="container-page grid min-h-[calc(100dvh-4rem)] items-center gap-10 lg:items-stretch py-10 lg:grid-cols-[1fr_480px] lg:py-14">
        <aside className="relative hidden overflow-hidden rounded-3xl bg-ink p-10 text-white lg:block lg:min-h-[600px]">
          <div aria-hidden className="animate-orb absolute -top-24 -right-24 size-80 rounded-full bg-brand/40 blur-3xl" />
          <div aria-hidden className="animate-orb absolute -bottom-32 -left-16 size-96 rounded-full bg-amber/20 blur-3xl [animation-delay:-6s]" />
          <div aria-hidden className="absolute inset-0 bg-[url('/images/auth-panel.jpg')] bg-cover bg-center opacity-20 mix-blend-luminosity" />
          <div className="relative">
            <Image src="/brand/corpus365-logo-light.webp" alt="Corpus365" width={399} height={128} className="h-11 w-auto" />
            <h2 className="mt-4 max-w-md text-[34px] leading-tight font-bold text-white">Run your business on apps that work together.</h2>
            <ul className="mt-10 space-y-6">
              {POINTS.map(({ icon: Icon, title: t, text }) => (
                <li key={t} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15"><Icon className="size-5 text-brand-light" aria-hidden /></span>
                  <span>
                    <span className="block font-medium text-white">{t}</span>
                    <span className="text-sm text-white/70">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div aria-hidden className="animate-float-a mt-12 [perspective:900px]">
              <div className="w-72 [transform:rotateX(18deg)_rotateY(-22deg)] rounded-2xl bg-white/95 p-4 text-ink shadow-[0_40px_60px_-20px_rgb(0_0_0/0.6)]">
                <div className="flex items-center gap-2"><span className="size-2 rounded-full bg-brand" /><span className="text-xs font-medium">Subscription active</span></div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[60, 85, 40].map((h) => <span key={h} className="flex h-16 items-end rounded-lg bg-paper p-1.5"><span className="w-full rounded bg-brand/70" style={{ height: `${h}%` }} /></span>)}
                </div>
              </div>
            </div>
          </div>
        </aside>

        <div className="mx-auto flex w-full max-w-[480px] flex-col justify-center">
          <div className="rounded-2xl border border-line bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
            <Image src="/brand/corpus365-mark.webp" alt="" width={219} height={256} className="mb-4 h-10 w-auto lg:hidden" />
            <h1 className="text-2xl font-bold">{title}</h1>
            {description && <p className="mt-1.5 text-sm text-ink-muted">{description}</p>}
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-5 text-center text-sm text-ink-muted">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
