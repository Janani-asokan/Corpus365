import type { Metadata } from "next";
import Link from "next/link";
import { Activity, Handshake, ShieldCheck, Users } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import {
  getUserMetrics,
  listRecentSignIns,
  listUsers,
} from "@/server/services/admin-users.service";
import { signInMethods } from "@/server/integrations/settings";
import { ROLES, type Role } from "@/domain/constants";
import { cn } from "@/lib/cn";
import { formatCount, formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { PageHeader } from "@/components/ui/page-header";
import { Stat } from "@/components/ui/stat";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Table, Td, Th } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateAdminForm } from "@/components/admin/create-admin-form";

export const metadata: Metadata = { title: "Users & sign-ins" };

const ROLE_LABEL: Record<Role, string> = {
  client: "Clients",
  partner: "Partners",
  developer: "Publishers",
  admin: "Admins",
};
const METHOD_LABEL: Record<string, string> = {
  google: "Google",
  password: "Email & password",
  sms: "SMS OTP",
  whatsapp: "WhatsApp OTP",
  signup: "New sign-up",
  sso: "HR single sign-on",
};
const METHOD_ORDER = ["google", "whatsapp", "sms", "password", "signup", "sso"];

const timeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});
const when = (d: Date | null) => (d ? timeFormatter.format(d) : "Never");

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string }>;
}) {
  await requireUser(["admin"], "/admin/users");
  const params = await searchParams;
  const role = ROLES.includes(params.role as Role)
    ? (params.role as Role)
    : undefined;
  const q = params.q?.slice(0, 80);
  const [m, recent, people, methods] = await Promise.all([
    getUserMetrics(),
    listRecentSignIns(15),
    listUsers({ q, role }),
    signInMethods(),
  ]);
  const totalMethods = Object.values(m.methods).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader
        title="Users & sign-ins"
        description="Everyone with an account, who is signed in right now, and how people sign in."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Accounts"
          value={formatCount(m.totalAccounts)}
          icon={<Users className="size-4" />}
          hint={`${formatCount(m.newThisWeek)} new in the last 7 days`}
        />
        <Stat
          label="Signed in now"
          value={formatCount(m.totalLive)}
          icon={<Activity className="size-4" />}
          hint="People with an active session"
        />
        <Stat
          label="Partners signed in"
          value={formatCount(m.live.partner)}
          icon={<Handshake className="size-4" />}
          hint={
            <>
              {formatCount(m.active.today.partner)} today ·{" "}
              {formatCount(m.active.month.partner)} in 30 days ·{" "}
              <Link
                href="/admin/partners"
                className="font-medium text-brand hover:underline"
              >
                {formatCount(m.accounts.partner)} partners
              </Link>
            </>
          }
        />
        <Stat
          label="Admins"
          value={formatCount(m.accounts.admin)}
          icon={<ShieldCheck className="size-4" />}
          hint={`${formatCount(m.live.admin)} signed in now`}
        />
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader
            title="Who is signed in"
            description="By account type. “Today”, “7 days” and “30 days” count people who signed in during that time."
          />
          <Table>
            <thead>
              <tr>
                <Th>Account type</Th>
                <Th className="text-right">Accounts</Th>
                <Th className="text-right">Signed in now</Th>
                <Th className="text-right">Today</Th>
                <Th className="text-right">7 days</Th>
                <Th className="text-right">30 days</Th>
              </tr>
            </thead>
            <tbody>
              {ROLES.map((r) => (
                <tr key={r}>
                  <Td>
                    <Link
                      href={`/admin/users?role=${r}`}
                      className="font-medium text-ink hover:text-brand"
                    >
                      {ROLE_LABEL[r]}
                    </Link>
                    {r === "partner" && (m.partnerStatus.pending ?? 0) > 0 && (
                      <span className="block text-xs text-ink-muted">
                        ({m.partnerStatus.approved ?? 0} approved ·{" "}
                        {m.partnerStatus.pending} pending)
                      </span>
                    )}
                  </Td>
                  <Td className="text-right tabular-nums">
                    {formatCount(m.accounts[r])}
                  </Td>
                  <Td className="text-right font-medium tabular-nums">
                    {formatCount(m.live[r])}
                  </Td>
                  <Td className="text-right tabular-nums">
                    {formatCount(m.active.today[r])}
                  </Td>
                  <Td className="text-right tabular-nums">
                    {formatCount(m.active.week[r])}
                  </Td>
                  <Td className="text-right tabular-nums">
                    {formatCount(m.active.month[r])}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <Card>
          <CardHeader
            title="How people sign in"
            description="Sign-ins in the last 30 days."
            action={
              <Link
                href="/admin/integrations"
                className="text-sm font-medium text-brand hover:underline"
              >
                Keys & integrations
              </Link>
            }
          />
          <div className="space-y-3 p-5">
            {METHOD_ORDER.map((key) => {
              const value = m.methods[key] ?? 0;
              const pct = totalMethods
                ? Math.round((value / totalMethods) * 100)
                : 0;
              const off =
                (key === "google" && !methods.google) ||
                (key === "whatsapp" && !methods.whatsapp) ||
                (key === "sms" && !methods.sms);
              return (
                <div key={key}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-ink">
                      {METHOD_LABEL[key]}{" "}
                      {off && <Badge className="ml-1">Keys needed</Badge>}
                    </span>
                    <span className="text-ink-muted tabular-nums">
                      {formatCount(value)}
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-paper">
                    <div
                      className="h-full rounded-full bg-[linear-gradient(90deg,#d82602,#febf12)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            {totalMethods === 0 && (
              <p className="text-sm text-ink-muted">
                No sign-ins recorded yet. Counting starts with this update.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recent sign-ins" />
          {recent.length === 0 ? (
            <EmptyState title="No sign-ins recorded yet" />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>When</Th>
                  <Th>Who</Th>
                  <Th>Type</Th>
                  <Th>Method</Th>
                </tr>
              </thead>
              <tbody>
                {recent.map((s, i) => (
                  <tr key={`${s.id}-${i}`}>
                    <Td className="whitespace-nowrap">{when(s.at)}</Td>
                    <Td>
                      <span className="font-medium text-ink">{s.name}</span>
                      <span className="block text-xs text-ink-muted">
                        {s.email}
                      </span>
                    </Td>
                    <Td>{ROLE_LABEL[s.role].replace(/s$/, "")}</Td>
                    <Td>{METHOD_LABEL[s.method] ?? s.method}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader
          title="All users"
          description="Newest sign-ins first. Up to 50 shown; search to find someone."
        />
        <form
          className="flex flex-wrap items-end gap-3 border-b border-line p-5"
          role="search"
        >
          <label className="min-w-56 flex-1 text-sm">
            <span className="mb-1 block font-medium text-ink">Search</span>
            <input
              name="q"
              defaultValue={q}
              placeholder="Name, email, company or phone"
              className="h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-sm focus:border-ink focus:ring-2 focus:ring-amber/40 focus:outline-none"
            />
          </label>
          {role && <input type="hidden" name="role" value={role} />}
          <button
            type="submit"
            className="h-10 rounded-lg bg-ink px-4 text-sm font-medium text-white hover:bg-ink/90"
          >
            Search
          </button>
          <nav
            aria-label="Filter by account type"
            className="flex flex-wrap gap-2"
          >
            {[undefined, ...ROLES].map((r) => (
              <Link
                key={r ?? "all"}
                href={`/admin/users?${new URLSearchParams({ ...(q ? { q } : {}), ...(r ? { role: r } : {}) })}`}
                aria-current={role === r ? "page" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm",
                  role === r
                    ? "border-brand bg-brand-tint font-medium text-brand"
                    : "border-line bg-surface hover:border-line-strong",
                )}
              >
                {r ? ROLE_LABEL[r] : "All"}
              </Link>
            ))}
          </nav>
        </form>
        {people.length === 0 ? (
          <EmptyState title="Nobody matches" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>User</Th>
                <Th>Type</Th>
                <Th>Can sign in with</Th>
                <Th>Joined</Th>
                <Th>Last sign-in</Th>
              </tr>
            </thead>
            <tbody>
              {people.map((u) => (
                <tr key={u.id}>
                  <Td>
                    <span className="flex items-center gap-2 font-medium text-ink">
                      {u.signedIn && (
                        <span
                          className="size-2 rounded-full bg-[#1f9d55]"
                          title="Signed in now"
                          aria-label="Signed in now"
                        />
                      )}
                      {u.name}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      {u.email}
                      {u.phone ? ` · ${formatPhone(u.phone)}` : ""}
                    </span>
                    {u.companyName && (
                      <span className="block text-xs text-ink-muted">
                        {u.companyName}
                        {u.city ? `, ${u.city}` : ""}
                      </span>
                    )}
                  </Td>
                  <Td>
                    {ROLE_LABEL[u.role].replace(/s$/, "")}
                    {u.partnerStatus && (
                      <span className="ml-1">
                        <StatusBadge status={u.partnerStatus} />
                      </span>
                    )}
                  </Td>
                  <Td>
                    <span className="flex flex-wrap gap-1">
                      {u.google && <Badge tone="info">Google</Badge>}
                      {u.phoneVerified && (
                        <Badge tone="success">Mobile OTP</Badge>
                      )}
                      {u.hasPassword && <Badge>Password</Badge>}
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap">
                    {formatDate(u.createdAt)}
                  </Td>
                  <Td className="whitespace-nowrap">
                    {when(u.lastLoginAt)}
                    {u.lastMethod && (
                      <span className="block text-xs text-ink-muted">
                        {METHOD_LABEL[u.lastMethod] ?? u.lastMethod}
                      </span>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <Card className="mt-6">
        <CardHeader
          title="Add an admin"
          description="Admins see this page and can change keys, review partners and manage the catalogue. Use a new email; existing accounts are not changed."
        />
        <div className="p-5">
          <CreateAdminForm />
        </div>
      </Card>
    </>
  );
}
