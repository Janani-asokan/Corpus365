import type { Metadata } from "next";
import { requireUser } from "@/server/auth/guards";
import { listSupportForResponder } from "@/server/services/engagement.service";
import { formatDate, humanize } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ChannelChip, RecordingPlayer } from "@/components/app/support-extras";
import { SupportReplyForm } from "@/components/developer/support-reply-form";

export const metadata: Metadata = { title: "Support" };

export default async function AdminSupportPage() {
  const admin = await requireUser(["admin"]);
  const rows = await listSupportForResponder(admin);
  return (
    <>
      <PageHeader title="Support requests" description="All customer requests. Requests about a publisher's application are also visible to that publisher." />
      <Card>
        {rows.length === 0 ? <EmptyState title="No support requests" /> : (
          <ul className="divide-y divide-line">
            {rows.map(({ request, productName, customer, company, email }) => (
              <li key={request.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-ink">{request.subject}</p>
                  <StatusBadge status={request.status === "open" ? "pending" : request.status === "answered" ? "active" : "closed"} label={humanize(request.status)} />
                </div>
                <p className="text-xs">{customer}{company && `, ${company}`} · {email} · {productName ?? "Account / billing"} · {formatDate(request.createdAt)}</p>
                <div className="mt-1"><ChannelChip channel={request.channel} /></div>
                <p className="mt-2 text-sm whitespace-pre-line">{request.message}</p>
                {request.attachmentAssetId && <RecordingPlayer requestId={request.id} />}
                {request.response ? <p className="mt-3 rounded-lg bg-paper p-3 text-sm whitespace-pre-line"><span className="font-medium text-ink">Reply:</span> {request.response}</p> : request.status !== "closed" && <SupportReplyForm requestId={request.id} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
