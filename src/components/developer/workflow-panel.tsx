import { CircleCheck, CircleDashed, Clock, Eye, Rocket, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ListingStatus } from "@/domain/constants";
import { LISTING_STATUS_LABEL } from "@/domain/marketplace";
import { listingWorkflowAction } from "@/server/actions/developer.actions";
import { ActionForm } from "@/components/ui/action-form";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";

const STEPS: { status: ListingStatus; label: string }[] = [
  { status: "draft", label: "Draft" },
  { status: "in_review", label: "Under review" },
  { status: "approved", label: "Approved" },
  { status: "published", label: "Published" },
];

/** Shows where a listing is in review and offers only the actions valid from there. */
export function WorkflowPanel({ productId, slug, status, reviewNote, problems }: { productId: string; slug: string; status: ListingStatus; reviewNote: string | null; problems: string[] }) {
  const reached = STEPS.findIndex((s) => s.status === status);
  const action = (to: string, label: string, variant: "primary" | "secondary" | "ghost" = "primary", confirm?: string) => (
    <ActionForm action={listingWorkflowAction} label={label} variant={variant} size="md" confirm={confirm}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="to" value={to} />
    </ActionForm>
  );

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Publication status</h2>
        <StatusBadge status={status === "in_review" ? "pending" : status === "published" ? "live" : status} label={LISTING_STATUS_LABEL[status]} />
      </div>
      <ol className="mt-4 space-y-2.5">
        {STEPS.map((s, i) => {
          const done = reached >= i && reached !== -1;
          const Icon = done ? CircleCheck : CircleDashed;
          return (
            <li key={s.status} className="flex items-center gap-2.5 text-sm">
              <Icon className={done ? "size-4 text-brand" : "size-4 text-line-strong"} aria-hidden />
              <span className={done ? "font-medium text-ink" : ""}>{s.label}</span>
            </li>
          );
        })}
      </ol>

      {(status === "rejected" || status === "suspended") && reviewNote && (
        <Alert tone="danger" title={status === "rejected" ? "Changes requested" : "Suspended"} className="mt-4">{reviewNote}</Alert>
      )}

      <div className="mt-5 space-y-3 border-t border-line pt-4">
        {(status === "draft" || status === "rejected") && (
          <>
            {problems.length > 0 ? (
              <Alert tone="warning" title="Before you submit">
                <ul className="list-disc pl-4">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
              </Alert>
            ) : (
              <p className="flex items-center gap-2 text-sm text-brand"><CircleCheck className="size-4" aria-hidden />Ready to submit.</p>
            )}
            {action("in_review", status === "rejected" ? "Resubmit for review" : "Submit for review")}
          </>
        )}
        {status === "in_review" && (
          <>
            <p className="flex items-start gap-2 text-sm"><Clock className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />Our team is reviewing your application. You’ll get an email with the decision. Editing is paused meanwhile.</p>
            {action("draft", "Withdraw submission", "ghost", "Withdraw from review to make changes?")}
          </>
        )}
        {status === "approved" && (
          <>
            <p className="flex items-start gap-2 text-sm"><Rocket className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />Approved. Publish when you’re ready to go live.</p>
            {action("published", "Publish now")}
          </>
        )}
        {status === "published" && (
          <>
            <Link href={`/marketplace/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"><Eye className="size-4" aria-hidden />View live page</Link>
            {action("approved", "Unpublish", "ghost", "Hide this application from the marketplace? It stays approved, so you can publish again any time.")}
          </>
        )}
        {status === "suspended" && <p className="flex items-start gap-2 text-sm"><TriangleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />Contact Corpus365 support to resolve the suspension.</p>}
        {status !== "published" && (
          <Link href={`/marketplace/${slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"><Eye className="size-4" aria-hidden />Preview page</Link>
        )}
      </div>
    </Card>
  );
}
