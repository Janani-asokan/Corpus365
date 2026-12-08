import Link from "next/link";
import { ClipboardCheck, House, Settings, Store, UserRound } from "lucide-react";
import { config } from "@/lib/config";
import type { HrContext } from "@/server/hr/context";
import { CommandSearch } from "@/components/app/command-search";
import { SupportHub, UserMenu } from "@/components/app/header-menus";
import { hrSearchAction, switchOrgAction } from "@/server/actions/hr.actions";

/** Corpus365 HR top bar: organisation, search, approvals, Support Hub and the account menu. */
export function HrHeader({ ctx, approvals }: { ctx: HrContext; approvals: number }) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-white">
      <div className="flex h-16 items-center gap-3 px-4 sm:gap-4 sm:px-6">
        <Link href="/hr/home" className="flex min-w-0 shrink-0 items-center gap-3 lg:w-[260px]">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand text-white">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.8-3.2 3-5 5.5-5s4.7 1.8 5.5 5" /><path d="M16 5.5a3 3 0 0 1 0 5.6M18 14c1.4.7 2.3 2.4 2.6 5" /></svg>
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="block truncate text-sm font-medium tracking-wide text-ink uppercase">{ctx.org.name}</span>
            <span className="block truncate text-xs text-ink-muted">{ctx.org.gstin ? `GSTIN ${ctx.org.gstin}` : "Corpus365 HR"}</span>
          </span>
        </Link>
        {ctx.orgs.length > 1 && (
          <form action={switchOrgAction} className="hidden xl:block">
            <select name="orgId" defaultValue={ctx.org.id} aria-label="Switch organisation" className="h-9 rounded-lg border border-line px-2 text-sm">
              {ctx.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
            <button className="ml-1 text-xs font-medium text-brand">Switch</button>
          </form>
        )}
        <div className="mx-auto w-full max-w-xl min-w-0 flex-1"><CommandSearch placeholder="Search employees, services…" searchFn={hrSearchAction} /></div>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/hr/approvals" className="relative grid size-10 place-items-center rounded-full text-ink-soft hover:bg-paper" aria-label={`Approvals, ${approvals} waiting`}>
            <ClipboardCheck className="size-5" aria-hidden />
            {approvals > 0 && <span className="absolute -top-0.5 -right-0.5 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-medium text-white">{approvals > 99 ? "99+" : approvals}</span>}
          </Link>
          <span className="hidden sm:block"><SupportHub name={ctx.user.name} siteUrl={config.appUrl} /></span>
          <span className="sm:hidden"><SupportHub name={ctx.user.name} siteUrl={config.appUrl} compact /></span>
          <UserMenu
            name={ctx.me.name}
            email={ctx.me.email}
            roleLabel={`${ctx.me.designation} · ${ctx.isAdmin ? "HR administrator" : ctx.isManager ? "Manager" : "Employee"}`}
            avatarUrl={ctx.user.avatarUrl}
            links={[
              { href: `/hr/employees/${ctx.me.id}`, title: "My profile", icon: <UserRound className="size-4" /> },
              ...(ctx.isAdmin ? [{ href: "/hr/settings", title: "Organisation settings", icon: <Settings className="size-4" /> }] : []),
              { href: config.appUrl, title: "Corpus365 marketplace", icon: <Store className="size-4" /> },
              { href: `${config.appUrl}/settings`, title: "Account & sign-in", icon: <House className="size-4" /> },
            ]}
          />
        </div>
      </div>
    </header>
  );
}
