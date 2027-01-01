import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/auth/guards";
import { getPerformance, listPartners } from "@/server/services/partner.service";
import { reviewPartnerAction } from "@/server/actions/admin.actions";
import { resolveTier } from "@/domain/tiers";
import { PARTNER_STATUSES, type PartnerStatus } from "@/domain/constants";
import { cn } from "@/lib/cn";
import { formatDate, humanize } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { Table, Td, Th } from "@/components/ui/table";
import { ActionForm } from "@/components/ui/action-form";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { partnerStandingAction } from "@/server/actions/project.actions";
import { getRevenueRates } from "@/server/services/project.service";
import { PARTNER_TYPES, PARTNER_TYPE_LABEL, eligibleForInstallation, licenceActive } from "@/domain/project";
import { formatMoney } from "@/domain/money";

export const metadata: Metadata = { title: "Partners" };

export default async function AdminPartnersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireUser(["admin"]);
  const requested = (await searchParams).status;
  const status = PARTNER_STATUSES.includes(requested as PartnerStatus) ? (requested as PartnerStatus) : undefined;
  const [partners, rates] = await Promise.all([listPartners(status), getRevenueRates()]);
  const performance = new Map(
    await Promise.all(partners.map(async ({ user }) => [user.id, await getPerformance(user.id)] as const)),
  );

  return (
    <>
      <PageHeader title="Partners" description="Review applications, set each partner's type, and record the MoU and yearly licence. Only MoU-signed partners with a current licence can be given installation and AMC work." />
      <nav aria-label="Filter partners" className="mb-4 flex flex-wrap gap-2">
        {[undefined, ...PARTNER_STATUSES].map((s) => (
          <Link
            key={s ?? "all"}
            href={s ? `/admin/partners?status=${s}` : "/admin/partners"}
            aria-current={status === s ? "page" : undefined}
            className={cn("rounded-full border px-3 py-1.5 text-sm", status === s ? "border-brand bg-brand-tint font-medium text-brand" : "border-line bg-surface hover:border-line-strong")}
          >
            {s ? humanize(s) : "All"}
          </Link>
        ))}
      </nav>

      <Card>
        {partners.length === 0 ? (
          <EmptyState title="No partners here" />
        ) : (
          <Table>
            <thead><tr><Th>Partner</Th><Th>Profile</Th><Th>Status</Th><Th>Tier · clients</Th><Th>Type, MoU and licence</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {partners.map(({ user, profile }) => {
                const perf = performance.get(user.id)!;
                return (
                  <tr key={user.id}>
                    <Td>
                      <p className="font-medium">{user.name}</p>
                      <p className="text-xs text-ink-muted">{user.email} · {user.phone}</p>
                      <p className="font-mono text-xs text-ink-muted">{profile.code}</p>
                    </Td>
                    <Td className="max-w-xs">
                      <p>{profile.profession}</p>
                      <p className="text-xs text-ink-muted">{user.city}, {profile.region} · applied {formatDate(profile.agreementAcceptedAt)}</p>
                      {profile.experience && <p className="mt-1 text-xs text-ink-soft">“{profile.experience}”</p>}
                    </Td>
                    <Td><StatusBadge status={profile.status} /></Td>
                    <Td className="whitespace-nowrap">
                      {profile.status === "approved" ? <>{resolveTier(perf).name.replace(" Channel Partner", "")} · {perf.activeClients}</> : "—"}
                    </Td>
                    <Td className="min-w-72 space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {eligibleForInstallation(profile) ? <Badge tone="success">Can install and do AMC</Badge> : <Badge tone="neutral">Not listed for installation</Badge>}
                      </div>
                      <ActionForm action={partnerStandingAction} label="Save type" variant="secondary">
                        <input type="hidden" name="partnerId" value={user.id} />
                        <input type="hidden" name="kind" value="types" />
                        {PARTNER_TYPES.map((t) => (
                          <label key={t} className="flex items-center gap-1.5 text-sm">
                            <input type="checkbox" name="types" value={t} defaultChecked={profile.partnerTypes.includes(t)} className="size-4 accent-brand" />
                            {PARTNER_TYPE_LABEL[t]}
                          </label>
                        ))}
                      </ActionForm>
                      {profile.mouSignedAt ? (
                        <p className="text-sm">MoU signed {formatDate(profile.mouSignedAt)}<span className="block text-xs text-ink-muted">{profile.mouReference}</span></p>
                      ) : (
                        <ActionForm action={partnerStandingAction} label="Record MoU" variant="secondary">
                          <input type="hidden" name="partnerId" value={user.id} />
                          <input type="hidden" name="kind" value="mou" />
                          <label className="sr-only" htmlFor={`mou-${user.id}`}>MoU reference</label>
                          <Input id={`mou-${user.id}`} name="reference" placeholder="MoU no. / file" className="h-9 w-36" required />
                        </ActionForm>
                      )}
                      <div className="space-y-1.5">
                        <p className="text-sm">
                          {profile.licenceValidUntil
                            ? <>Licence {licenceActive(profile) ? "valid" : <span className="font-medium text-danger">lapsed</span>} to {formatDate(new Date(`${profile.licenceValidUntil}T00:00:00Z`))}</>
                            : <span className="text-ink-muted">No licence yet</span>}
                        </p>
                        <ActionForm action={partnerStandingAction} label={profile.licenceValidUntil ? "Renew 1 year" : "Start licence"} variant="secondary" confirm={`Record the ${formatMoney(rates.licenceFee)} licence payment for ${user.name} and extend it by a year?`}>
                          <input type="hidden" name="partnerId" value={user.id} />
                          <input type="hidden" name="kind" value="licence" />
                          <label className="sr-only" htmlFor={`lic-${user.id}`}>Licence payment reference</label>
                          <Input id={`lic-${user.id}`} name="reference" placeholder={`${formatMoney(rates.licenceFee)} paid: ref`} className="h-9 w-40" required />
                        </ActionForm>
                      </div>
                    </Td>
                    <Td>
                      <div className="flex flex-wrap gap-2">
                        {profile.status !== "approved" && (
                          <ActionForm action={reviewPartnerAction} label="Approve" pendingLabel="Approving…">
                            <input type="hidden" name="partnerId" value={user.id} />
                            <input type="hidden" name="decision" value="approved" />
                          </ActionForm>
                        )}
                        {profile.status === "pending" && (
                          <ActionForm action={reviewPartnerAction} label="Reject" variant="ghost" confirm={`Reject ${user.name}'s application?`}>
                            <input type="hidden" name="partnerId" value={user.id} />
                            <input type="hidden" name="decision" value="rejected" />
                          </ActionForm>
                        )}
                        {profile.status === "approved" && (
                          <ActionForm action={reviewPartnerAction} label="Suspend" variant="ghost" confirm={`Suspend ${user.name}? Their link stops earning commission.`}>
                            <input type="hidden" name="partnerId" value={user.id} />
                            <input type="hidden" name="decision" value="suspended" />
                          </ActionForm>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
