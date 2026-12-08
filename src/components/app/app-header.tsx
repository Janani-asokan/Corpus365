import Link from "next/link";
import { getCurrentUser, HOME_FOR_ROLE } from "@/server/auth/guards";
import { ROLE_LABEL } from "@/lib/navigation";
import type { Role } from "@/domain/constants";
import { CommandSearch } from "./command-search";
import { NewMenu, SupportHub, UserMenu, type QuickAction } from "./header-menus";

const QUICK_ACTIONS: Record<Role, QuickAction[]> = {
  client: [
    { href: "/marketplace", title: "Start a free trial", description: "Try an application before you pay" },
    { href: "/marketplace?type=hardware", title: "Buy hardware", description: "Printers, scanners, attendance devices" },
    { href: "/account/support", title: "Support request", description: "Ask about an app or your billing" },
  ],
  partner: [
    { href: "/partner/orders", title: "Bulk order", description: "Order licences at partner prices" },
    { href: "/partner/clients", title: "New lead", description: "Record a business you’re talking to" },
  ],
  developer: [
    { href: "/developer/apps/new", title: "Submit application", description: "Create a new listing" },
    { href: "/developer/apps", title: "Publish a release", description: "Add release notes to an app" },
  ],
  admin: [
    { href: "/admin/apps", title: "Review applications", description: "Listings waiting for review" },
    { href: "/admin/integrations", title: "Connect a service", description: "Email, SMS and Google sign-in" },
  ],
};

/**
 * Header for signed-in work areas: workspace name, global search (Ctrl+K),
 * quick "New" actions, Support Hub and the account menu.
 */
export async function AppHeader() {
  const user = await getCurrentUser();
  if (!user) return null;
  const workspace = user.companyName ?? user.name;
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:gap-4 sm:px-6">
        <Link href={HOME_FOR_ROLE[user.role]} className="flex min-w-0 items-center gap-3 lg:w-64">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-ink">
            <svg viewBox="0 0 32 32" className="size-6"><path d="M22.5 10.2A8.5 8.5 0 1 0 22.5 21.8" fill="none" stroke="#15966a" strokeWidth="4" strokeLinecap="round" /><circle cx="23" cy="16" r="2.2" fill="#fff" /></svg>
          </span>
          <span className="hidden min-w-0 sm:block">
            <span className="block truncate text-sm font-medium tracking-wide text-ink uppercase">{workspace}</span>
            <span className="block truncate text-xs text-ink-muted">Corpus365 · {ROLE_LABEL[user.role]}</span>
          </span>
        </Link>
        <div className="mx-auto w-full max-w-xl min-w-0 flex-1"><CommandSearch /></div>
        <div className="flex shrink-0 items-center gap-2">
          <NewMenu actions={QUICK_ACTIONS[user.role]} />
          <span className="hidden sm:block"><SupportHub name={user.name} /></span>
          <span className="sm:hidden"><SupportHub name={user.name} compact /></span>
          <UserMenu name={user.name} email={user.email} roleLabel={ROLE_LABEL[user.role]} avatarUrl={user.avatarUrl} />
        </div>
      </div>
    </header>
  );
}
