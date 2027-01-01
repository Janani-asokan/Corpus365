import Link from "next/link";
import { Check } from "lucide-react";
import type { ProjectView } from "@/server/services/project.service";
import { markSharePaidAction } from "@/server/actions/project.actions";
import {
  PROJECT_STEPS,
  SHARE_ROLE_LABEL,
  STAGE_LABEL,
  advanceFor,
  blockedReason,
  solutionAreaLabel,
  stepIndex,
  type ProjectAction,
  type ProjectStage,
  type RevenueRates,
} from "@/domain/project";
import type { Role } from "@/domain/constants";
import { bpsToPercent, formatMoney } from "@/domain/money";
import { cn } from "@/lib/cn";
import { formatDate, humanize } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge, StatusBadge, type Tone } from "@/components/ui/badge";
import { Table, Td, Th } from "@/components/ui/table";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { ActionForm } from "@/components/ui/action-form";
import { Alert } from "@/components/ui/alert";
import { QuoteLines, StepForm } from "./project-forms";

export const STAGE_TONE: Record<ProjectStage, Tone> = {
  enquiry: "warning",
  site_survey: "info",
  quotation: "info",
  advance_paid: "brand",
  installation: "warning",
  signed_off: "success",
  amc: "success",
  cancelled: "neutral",
};

export function StageBadge({ stage }: { stage: ProjectStage }) {
  return <Badge tone={STAGE_TONE[stage]}>{STAGE_LABEL[stage]}</Badge>;
}

export const PROJECTS_BASE: Record<Role, string> = {
  client: "/account/projects",
  partner: "/partner/projects",
  developer: "/developer/projects",
  admin: "/admin/projects",
};

const EVENT_LABEL: Record<string, string> = {
  created: "Project opened",
  assign: "Partners assigned",
  record_survey: "Site survey recorded",
  send_quote: "Quotation sent",
  accept_quote: "Quotation accepted",
  record_advance: "Advance payment recorded",
  report_installed: "Installation reported complete",
  report_problem: "Client reported a problem",
  sign_off: "Client signed off",
  record_balance: "Balance payment recorded",
  start_amc: "Warranty and AMC set",
  cancel: "Project cancelled",
};

/** Who the project is waiting for, in words, when the viewer has nothing to do. */
function waitingFor(stage: ProjectStage, hasInstaller: boolean, accepted: boolean, balancePaid: boolean): string {
  switch (stage) {
    case "enquiry":
      return hasInstaller ? "The installation partner is arranging the site survey." : "Corpus365 is assigning an MoU-signed partner near the site.";
    case "site_survey":
      return "The installation partner is preparing the quotation.";
    case "quotation":
      return accepted ? "Corpus365 is confirming the advance payment." : "Waiting for the client to accept the quotation.";
    case "advance_paid":
      return "The installation partner is installing.";
    case "installation":
      return "Waiting for the client to check the work and sign off.";
    case "signed_off":
      return balancePaid ? "Complete. Warranty is running." : "Corpus365 is settling the balance and the shares.";
    case "amc":
      return "Under warranty and annual maintenance.";
    case "cancelled":
      return "This project was cancelled.";
  }
}

export function Stepper({ stage }: { stage: ProjectStage }) {
  const current = stage === "cancelled" ? -1 : stepIndex(stage);
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7" aria-label="Project steps">
      {PROJECT_STEPS.map((s, i) => {
        const done = i < current || (stage === "amc" && i === current);
        const active = i === current && stage !== "amc";
        return (
          <li
            key={s.stage}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium",
              done ? "border-success/30 bg-success-tint text-success" : active ? "border-brand bg-brand-tint text-brand" : "border-line bg-surface text-ink-muted",
            )}
          >
            <span className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[0.65rem]", done ? "bg-success text-white" : active ? "bg-brand text-white" : "bg-ink/10")}>
              {done ? <Check className="size-3" aria-hidden /> : i + 1}
            </span>
            {s.label}
          </li>
        );
      })}
    </ol>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink">{children}</dd>
    </div>
  );
}

export function ProjectDetail({
  view,
  viewerRole,
  installers = [],
  sellers = [],
  rates,
}: {
  view: ProjectView;
  viewerRole: Role;
  installers?: { id: string; name: string; city: string | null; region: string }[];
  sellers?: { id: string; name: string; city: string | null }[];
  rates: RevenueRates;
}) {
  const { project: p, relations } = view;
  const can = (a: ProjectAction) => blockedReason(a, relations, p) === null;
  const isAdmin = relations.includes("admin");
  const seesContact = relations.some((r) => r === "admin" || r === "client" || r === "seller" || r === "installer");
  const lines = p.quoteLines ?? [];

  const panels: React.ReactNode[] = [];
  if (can("assign")) {
    panels.push(
      <Card key="assign">
        <CardHeader title="Assign partners" description="Only approved partners with a signed MoU and a current licence are listed for installation and AMC." />
        <div className="p-5">
          {installers.length === 0 && <Alert tone="warning" className="mb-4">No partner is eligible yet. Record an MoU and a licence renewal under Partners first.</Alert>}
          <StepForm projectId={p.id} step="assign" label="Save partners">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Installation partner (VAR)" name="installerId">
                {(f) => (
                  <Select {...f} defaultValue={p.installerId ?? ""}>
                    <option value="">Not assigned</option>
                    {installers.map((i) => <option key={i.id} value={i.id}>{i.name} · {i.city ?? i.region}</option>)}
                  </Select>
                )}
              </Field>
              <Field label="B2B partner who brought the client" name="sellerId" optional>
                {(f) => (
                  <Select {...f} defaultValue={p.sellerId ?? ""}>
                    <option value="">None (direct)</option>
                    {sellers.map((s) => <option key={s.id} value={s.id}>{s.name}{s.city ? ` · ${s.city}` : ""}</option>)}
                  </Select>
                )}
              </Field>
            </div>
          </StepForm>
        </div>
      </Card>,
    );
  }
  if (can("record_survey")) {
    panels.push(
      <Card key="survey">
        <CardHeader title="Record the site survey" description="What you found on site: wiring, power, network, measurements, risks." />
        <div className="p-5">
          <StepForm projectId={p.id} step="record_survey" label="Save survey">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Survey date" name="surveyDate">{(f) => <Input {...f} type="date" required defaultValue={p.surveyDate ?? undefined} />}</Field>
              <Field label="Notes" name="note" className="sm:col-span-2">{(f) => <Textarea {...f} rows={3} defaultValue={p.surveyNotes ?? undefined} />}</Field>
            </div>
          </StepForm>
        </div>
      </Card>,
    );
  }
  if (can("send_quote")) {
    panels.push(
      <Card key="quote">
        <CardHeader title={p.quoteSentAt ? "Revise the quotation" : "Send the quotation"} description="One priced quotation covering products, installation and support. The client accepts it before the advance is collected." />
        <div className="p-5">
          <StepForm projectId={p.id} step="send_quote" label={p.quoteSentAt ? "Send revised quotation" : "Send quotation"}>
            <QuoteLines initial={lines} />
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Warranty (months)" name="warrantyMonths">{(f) => <Input {...f} type="number" min={0} max={120} defaultValue={p.warrantyMonths ?? 12} />}</Field>
              <Field label="Terms and notes" name="note" optional className="sm:col-span-2">{(f) => <Textarea {...f} rows={2} defaultValue={p.quoteNotes ?? undefined} />}</Field>
            </div>
          </StepForm>
        </div>
      </Card>,
    );
  }
  if (can("accept_quote")) {
    panels.push(
      <Card key="accept">
        <CardHeader title="Accept the quotation" description={`Total ${formatMoney(p.quoteAmount ?? 0)}. An advance of ${formatMoney(advanceFor(p.quoteAmount ?? 0, rates.advanceBps))} is paid to Corpus365 before installation; the balance after you sign off.`} />
        <div className="p-5">
          <StepForm projectId={p.id} step="accept_quote" label="Accept quotation" confirm={`Accept the quotation of ${formatMoney(p.quoteAmount ?? 0)}?`} />
        </div>
      </Card>,
    );
  }
  if (can("record_advance")) {
    panels.push(
      <Card key="advance">
        <CardHeader title="Record the advance payment" description="Enter the amount received by Corpus365 and the bank or UPI reference." />
        <div className="p-5">
          <StepForm projectId={p.id} step="record_advance" label="Record advance">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Amount (₹)" name="amount">{(f) => <Input {...f} inputMode="decimal" defaultValue={String(advanceFor(p.quoteAmount ?? 0, rates.advanceBps) / 100)} />}</Field>
              <Field label="Payment reference" name="reference">{(f) => <Input {...f} required placeholder="UTR / UPI / receipt no." />}</Field>
            </div>
          </StepForm>
        </div>
      </Card>,
    );
  }
  if (can("report_installed")) {
    panels.push(
      <Card key="installed">
        <CardHeader title="Report installation complete" description="List what was installed and tested. The client checks it before signing off; payment is released only after sign-off." />
        <div className="p-5">
          <StepForm projectId={p.id} step="report_installed" label="Report complete">
            <Field label="Work done" name="note">{(f) => <Textarea {...f} rows={4} required />}</Field>
          </StepForm>
        </div>
      </Card>,
    );
  }
  if (can("sign_off")) {
    panels.push(
      <Card key="signoff">
        <CardHeader title="Check the work and sign off" description="Sign off when everything works as quoted. If something is wrong, report it and the installer will come back." />
        <div className="grid gap-6 p-5 md:grid-cols-2">
          <StepForm projectId={p.id} step="sign_off" label="Sign off the work" confirm="Sign off this installation as complete?">
            <Field label="Comments" name="note" optional>{(f) => <Textarea {...f} rows={3} />}</Field>
          </StepForm>
          <StepForm projectId={p.id} step="report_problem" label="Report a problem" variant="secondary">
            <Field label="What is wrong?" name="note">{(f) => <Textarea {...f} rows={3} required />}</Field>
          </StepForm>
        </div>
      </Card>,
    );
  }
  if (can("record_balance") && !p.balancePaidAt) {
    panels.push(
      <Card key="balance">
        <CardHeader title="Record the balance payment" description={`Outstanding ${formatMoney((p.quoteAmount ?? 0) - (p.advanceAmount ?? 0))}.`} />
        <div className="p-5">
          <StepForm projectId={p.id} step="record_balance" label="Record balance">
            <Field label="Payment reference" name="reference">{(f) => <Input {...f} required placeholder="UTR / UPI / receipt no." />}</Field>
          </StepForm>
        </div>
      </Card>,
    );
  }
  if (can("start_amc")) {
    panels.push(
      <Card key="amc">
        <CardHeader title={p.amcUntil ? "Renew the AMC" : "Start annual maintenance (AMC)"} description="Only orders billed through Corpus365 get warranty and AMC." />
        <div className="p-5">
          <StepForm projectId={p.id} step="start_amc" label={p.amcUntil ? "Renew AMC" : "Start AMC"}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="AMC fee (₹ per period)" name="amount" optional>{(f) => <Input {...f} inputMode="decimal" defaultValue={p.amcAmount ? String(p.amcAmount / 100) : undefined} />}</Field>
              <Field label="Months" name="months">{(f) => <Input {...f} type="number" min={1} max={60} defaultValue={12} />}</Field>
            </div>
          </StepForm>
        </div>
      </Card>,
    );
  }

  return (
    <>
      <PageHeader
        eyebrow={`${p.number} · ${solutionAreaLabel(p.area)}`}
        title={p.title}
        description={`${p.city} · opened ${formatDate(p.createdAt)}`}
        actions={<StageBadge stage={p.stage} />}
      />
      <div className="mb-6">
        <Stepper stage={p.stage} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {panels.length > 0 ? panels : (
            <Alert tone={p.stage === "cancelled" ? "warning" : "info"} title="Next step">
              {waitingFor(p.stage, Boolean(p.installerId), Boolean(p.quoteAcceptedAt), Boolean(p.balancePaidAt))}
            </Alert>
          )}

          {p.quoteAmount !== null && (
            <Card>
              <CardHeader
                title="Quotation"
                description={p.quoteSentAt ? `Sent ${formatDate(p.quoteSentAt)}${p.quoteAcceptedAt ? ` · accepted ${formatDate(p.quoteAcceptedAt)}` : " · awaiting acceptance"}` : undefined}
              />
              <Table>
                <thead><tr><Th>Item</Th><Th className="text-right">Amount</Th></tr></thead>
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i}><Td>{l.description}</Td><Td className="text-right tabular-nums">{formatMoney(l.amount, 2)}</Td></tr>
                  ))}
                  <tr><Td className="font-semibold">Total</Td><Td className="text-right font-semibold tabular-nums">{formatMoney(p.quoteAmount, 2)}</Td></tr>
                </tbody>
              </Table>
              {(p.quoteNotes || p.warrantyMonths !== null) && (
                <p className="border-t border-line px-5 py-3 text-sm text-ink-muted">
                  {p.warrantyMonths !== null && <>Warranty {p.warrantyMonths} months. </>}
                  {p.quoteNotes}
                </p>
              )}
            </Card>
          )}

          {view.shares.length > 0 && (
            <Card>
              <CardHeader title={isAdmin ? "Revenue sharing" : "Your earnings"} description={isAdmin ? "Worked out at client sign-off. Partner shares are held while the partner's yearly licence has lapsed." : "Paid by Corpus365 after the client signs off, while your yearly licence is current."} />
              <Table>
                <thead><tr><Th>Share</Th><Th>Rate</Th><Th className="text-right">Amount</Th><Th>Status</Th>{isAdmin && <Th>Pay</Th>}</tr></thead>
                <tbody>
                  {view.shares.map((s) => (
                    <tr key={s.id}>
                      <Td>{SHARE_ROLE_LABEL[s.role]}</Td>
                      <Td>{s.rate !== null ? bpsToPercent(s.rate) : "Remainder"}</Td>
                      <Td className="text-right tabular-nums">{formatMoney(s.amount, 2)}</Td>
                      <Td>
                        <StatusBadge status={s.status === "on_hold" ? "suspended" : s.status === "due" ? "pending" : "paid"} label={s.status === "on_hold" ? "On hold: licence lapsed" : humanize(s.status)} />
                        {s.reference && <span className="block text-xs text-ink-muted">{s.reference}</span>}
                      </Td>
                      {isAdmin && (
                        <Td>
                          {s.status === "due" && s.role !== "corpus365" ? (
                            <ActionForm action={markSharePaidAction} label="Mark paid">
                              <input type="hidden" name="shareId" value={s.id} />
                              <label className="sr-only" htmlFor={`ref-${s.id}`}>Payment reference</label>
                              <Input id={`ref-${s.id}`} name="reference" placeholder="Reference" className="h-9 w-32" required />
                            </ActionForm>
                          ) : "—"}
                        </Td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>
          )}

          <Card>
            <CardHeader title="Timeline" />
            <ol className="divide-y divide-line">
              {view.events.map(({ event, actorName }) => (
                <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-ink">{EVENT_LABEL[event.action] ?? humanize(event.action)}</p>
                    {event.note && <p className="mt-0.5 text-ink-muted">{event.note}</p>}
                  </div>
                  <p className="text-xs text-ink-muted">{actorName ?? "Corpus365"} · {formatDate(event.createdAt)}</p>
                </li>
              ))}
            </ol>
          </Card>

          {isAdmin && can("cancel") && (
            <Card>
              <div className="p-5">
                <StepForm projectId={p.id} step="cancel" label="Cancel project" variant="ghost" confirm="Cancel this project? This cannot be undone.">
                  <Field label="Reason" name="note" optional>{(f) => <Input {...f} />}</Field>
                </StepForm>
              </div>
            </Card>
          )}
          {!isAdmin && relations.includes("client") && can("cancel") && (
            <StepForm projectId={p.id} step="cancel" label="Cancel this enquiry" variant="ghost" confirm="Cancel this project?" />
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Site and requirement" />
            <dl className="space-y-3 p-5">
              <Detail label="Solution area">{solutionAreaLabel(p.area)}</Detail>
              {view.product && <Detail label="Solution"><Link className="text-brand hover:underline" href={`/marketplace/${view.product.slug}`}>{view.product.name}</Link></Detail>}
              <Detail label="Requirement"><span className="whitespace-pre-line">{p.description}</span></Detail>
              {seesContact && <Detail label="Site address">{p.siteAddress}, {p.city}</Detail>}
              {seesContact && (
                <Detail label="Client contact">
                  {p.contactName}{p.companyName ? `, ${p.companyName}` : ""}
                  <span className="block text-ink-muted">{p.contactEmail} · {p.contactPhone}</span>
                </Detail>
              )}
              {p.surveyDate && <Detail label="Site survey">{formatDate(new Date(`${p.surveyDate}T00:00:00Z`))}{p.surveyNotes && <span className="block whitespace-pre-line text-ink-muted">{p.surveyNotes}</span>}</Detail>}
              {p.installationNotes && p.installedAt && <Detail label="Installation report"><span className="whitespace-pre-line">{p.installationNotes}</span></Detail>}
            </dl>
          </Card>

          <Card>
            <CardHeader title="People" />
            <dl className="space-y-3 p-5">
              <Detail label="Installation partner (VAR)">{view.installer ? view.installer.name : <span className="text-ink-muted">Not assigned yet</span>}</Detail>
              {view.seller && <Detail label="B2B partner">{view.seller.name}</Detail>}
              {view.technologist && <Detail label="Technologist">{view.technologist.name}</Detail>}
              <Detail label="Billing and support">Corpus365</Detail>
            </dl>
          </Card>

          {(p.advancePaidAt || p.balancePaidAt || p.warrantyUntil || p.amcUntil) && (
            <Card>
              <CardHeader title="Payments and cover" />
              <dl className="space-y-3 p-5">
                {p.advancePaidAt && <Detail label="Advance">{formatMoney(p.advanceAmount ?? 0)} · {formatDate(p.advancePaidAt)}</Detail>}
                {p.balancePaidAt && <Detail label="Balance">{formatMoney((p.quoteAmount ?? 0) - (p.advanceAmount ?? 0))} · {formatDate(p.balancePaidAt)}</Detail>}
                {p.signedOffAt && <Detail label="Signed off">{formatDate(p.signedOffAt)}{p.signOffNote && <span className="block text-ink-muted">“{p.signOffNote}”</span>}</Detail>}
                {p.warrantyUntil && <Detail label="Warranty until">{formatDate(new Date(`${p.warrantyUntil}T00:00:00Z`))}</Detail>}
                {p.amcUntil && <Detail label="AMC until">{formatDate(new Date(`${p.amcUntil}T00:00:00Z`))}{p.amcAmount ? ` · ${formatMoney(p.amcAmount)}` : ""}</Detail>}
              </dl>
            </Card>
          )}
          {viewerRole !== "admin" && (
            <p className="px-1 text-xs text-ink-muted">Payments go to Corpus365, which pays the partners after the client signs off. Warranty and AMC cover only orders billed through Corpus365.</p>
          )}
        </div>
      </div>
    </>
  );
}

export function ProjectTable({ rows, role }: { rows: { project: ProjectView["project"]; productName: string | null; sellerName: string | null; installerName: string | null }[]; role: Role }) {
  return (
    <Table>
      <thead>
        <tr><Th>Project</Th><Th>Area · city</Th>{role !== "client" && <Th>Client</Th>}<Th>Partner</Th><Th className="text-right">Quotation</Th><Th>Stage</Th></tr>
      </thead>
      <tbody>
        {rows.map(({ project: p, installerName }) => (
          <tr key={p.id}>
            <Td>
              <Link href={`${PROJECTS_BASE[role]}/${p.id}`} className="font-medium text-brand hover:underline">{p.title}</Link>
              <span className="block font-mono text-xs text-ink-muted">{p.number} · {formatDate(p.createdAt)}</span>
            </Td>
            <Td>{solutionAreaLabel(p.area)}<span className="block text-xs text-ink-muted">{p.city}</span></Td>
            {role !== "client" && <Td>{role === "developer" ? (p.companyName ?? "Client") : <>{p.contactName}{p.companyName && <span className="block text-xs text-ink-muted">{p.companyName}</span>}</>}</Td>}
            <Td>{installerName ?? <span className="text-ink-muted">Unassigned</span>}</Td>
            <Td className="text-right tabular-nums">{p.quoteAmount ? formatMoney(p.quoteAmount) : "—"}</Td>
            <Td><StageBadge stage={p.stage} /></Td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}
