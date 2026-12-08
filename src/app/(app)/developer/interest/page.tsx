import type { Metadata } from "next";
import { RecordingPlayer } from "@/components/app/support-extras";
import { MessageSquare } from "lucide-react";
import { requireUser } from "@/server/auth/guards";
import { listEnquiriesForDeveloper, listSupportForResponder } from "@/server/services/engagement.service";
import { setEnquiryStatusAction } from "@/server/actions/developer.actions";
import { ENQUIRY_STATUSES } from "@/domain/constants";
import { formatDate, humanize } from "@/lib/format";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/field";
import { buttonStyles } from "@/components/ui/button";
import { SupportReplyForm } from "@/components/developer/support-reply-form";

export const metadata: Metadata = { title: "Customer interest" };

export default async function DeveloperInterestPage() {
  const user = await requireUser(["developer"]);
  const [enquiries, support] = await Promise.all([listEnquiriesForDeveloper(user.id), listSupportForResponder(user)]);
  return (
    <>
      <PageHeader title="Customer interest" description="Enquiries from prospective customers, and support requests from your subscribers." />
      <Card>
        <CardHeader title={`Enquiries (${enquiries.length})`} description="Reply directly to the customer's email, then mark the enquiry as responded." />
        {enquiries.length === 0 ? <EmptyState icon={<MessageSquare className="size-5" />} title="No enquiries yet">They arrive here and by email when someone uses “Ask the publisher”.</EmptyState> : (
          <ul className="divide-y divide-line">
            {enquiries.map(({ enquiry, productName }) => (
              <li key={enquiry.id} className="flex flex-col gap-3 p-5 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{enquiry.name}{enquiry.company && ` · ${enquiry.company}`}</p>
                  <p className="text-xs">About {productName} · {formatDate(enquiry.createdAt)} · <a href={`mailto:${enquiry.email}`} className="text-brand hover:underline">{enquiry.email}</a>{enquiry.phone && ` · ${enquiry.phone}`}</p>
                  <p className="mt-2 text-sm whitespace-pre-line">{enquiry.message}</p>
                </div>
                <form action={setEnquiryStatusAction} className="flex shrink-0 items-center gap-2">
                  <input type="hidden" name="enquiryId" value={enquiry.id} />
                  <label htmlFor={`enq-${enquiry.id}`} className="sr-only">Status</label>
                  <Select id={`enq-${enquiry.id}`} name="status" defaultValue={enquiry.status} className="h-9 w-32">
                    {ENQUIRY_STATUSES.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
                  </Select>
                  <button type="submit" className={buttonStyles({ variant: "secondary", size: "sm" })}>Save</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card className="mt-6">
        <CardHeader title={`Support requests (${support.length})`} description="From customers using your applications." />
        {support.length === 0 ? <p className="px-5 py-6 text-sm">No support requests.</p> : (
          <ul className="divide-y divide-line">
            {support.map(({ request, productName, customer, company }) => (
              <li key={request.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-ink">{request.subject}</p>
                  <StatusBadge status={request.status === "open" ? "pending" : request.status === "answered" ? "active" : "closed"} label={humanize(request.status)} />
                </div>
                <p className="text-xs">{customer}{company && `, ${company}`} · {productName} · {formatDate(request.createdAt)}</p>
                <p className="mt-2 text-sm whitespace-pre-line">{request.message}</p>
                {request.attachmentAssetId && <RecordingPlayer requestId={request.id} />}
                {request.response ? (
                  <p className="mt-3 rounded-lg bg-paper p-3 text-sm whitespace-pre-line"><span className="font-medium text-ink">Your reply:</span> {request.response}</p>
                ) : request.status !== "closed" && <SupportReplyForm requestId={request.id} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
