import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, LifeBuoy } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { listSupportForCustomer } from "@/server/services/engagement.service";
import { closeSupportAction } from "@/server/actions/marketplace.actions";
import { formatDate, humanize } from "@/lib/format";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";
import { ChannelChip, RecordingPlayer } from "@/components/app/support-extras";

export const metadata: Metadata = { title: "Support Hub" };

export default async function SupportHubPage() {
  const user = await requireUser(undefined, "/support-hub");
  const requests = await listSupportForCustomer(user.id);
  return (
    <DashboardShell user={user}>
      <PageHeader
        title="Support Hub"
        description="Everything you have sent our team: form requests, chats and screen recordings, with our replies."
        actions={<Link href="/help" className={buttonStyles({ variant: "secondary" })}><BookOpen className="size-4" aria-hidden /> Knowledge Base</Link>}
      />
      <Card>
        {requests.length === 0 ? (
          <EmptyState icon={<LifeBuoy className="size-5" />} title="No requests yet">Use Support Hub in the header to chat with us or record your screen.</EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {requests.map(({ request, productName }) => (
              <li key={request.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-ink">{request.subject}</p>
                  <StatusBadge status={request.status === "open" ? "pending" : request.status === "answered" ? "active" : "closed"} label={humanize(request.status)} />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  <ChannelChip channel={request.channel} />
                  <span>{productName ?? "Corpus365"} · {formatDate(request.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm whitespace-pre-line">{request.message}</p>
                {request.attachmentAssetId && <RecordingPlayer requestId={request.id} />}
                {request.response && (
                  <p className="mt-3 rounded-lg bg-brand-tint p-3 text-sm whitespace-pre-line text-ink">
                    <span className="font-medium">Reply ({formatDate(request.respondedAt)}):</span> {request.response}
                  </p>
                )}
                {request.status !== "closed" && (
                  <form action={closeSupportAction} className="mt-3">
                    <input type="hidden" name="requestId" value={request.id} />
                    <button type="submit" className={buttonStyles({ variant: "ghost", size: "sm" })}>Mark as resolved</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </DashboardShell>
  );
}
