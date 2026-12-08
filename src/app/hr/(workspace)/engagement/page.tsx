import type { Metadata } from "next";
import { Megaphone, Sparkles } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { employeeOptions } from "@/server/hr/org.service";
import { posts } from "@/server/hr/people.service";
import { addPostAction, deletePostAction } from "@/server/actions/hr.actions";
import { HrForm } from "@/components/hr/hr-form";
import { MiniAction } from "@/components/hr/decision";
import { Avatar, Empty, PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Employee Engagement" };

const when = (d: Date) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(d);

export default async function EngagementPage() {
  const ctx = await requireHr();
  const [feed, people] = await Promise.all([posts(ctx.org.id, 50), employeeOptions(ctx.org.id)]);
  return (
    <>
      <PageTitle title="Employee Engagement" description="Company announcements and thank-you notes between colleagues." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-4">
          {feed.length === 0 && <Panel><Empty>Nothing posted yet. Start by praising a colleague.</Empty></Panel>}
          {feed.map(({ post, author, authorDesignation, about }) => (
            <article key={post.id} className={`rounded-xl border bg-white p-5 ${post.kind === "praise" ? "border-[#f9a8d4]/60" : "border-line"}`}>
              <div className="flex items-start gap-3">
                <Avatar name={author} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm"><span className="font-medium text-ink">{author}</span> <span className="text-ink-muted">· {authorDesignation} · {when(post.createdAt)}</span></p>
                  <p className="mt-2 flex items-center gap-2 font-medium text-ink">
                    {post.kind === "praise" ? <Sparkles className="size-4 text-[#db2777]" aria-hidden /> : <Megaphone className="size-4 text-info" aria-hidden />}
                    {post.kind === "praise" ? `Praise for ${about}: ${post.title}` : post.title}
                  </p>
                  <p className="mt-1 text-sm whitespace-pre-line text-ink-soft">{post.body}</p>
                </div>
                {(ctx.isAdmin || post.authorId === ctx.me.id) && <MiniAction action={deletePostAction} values={{ id: post.id }} label="Delete" tone="danger" confirm="Delete this post?" />}
              </div>
            </article>
          ))}
        </div>
        <div className="space-y-6 xl:self-start">
          <Panel title="Praise a colleague">
            <HrForm
              action={addPostAction}
              hidden={{ kind: "praise" }}
              submitLabel="Post praise"
              fields={[
                { name: "aboutId", label: "Colleague", type: "select", options: people.filter((p) => p.id !== ctx.me.id).map((p) => ({ value: p.id, label: p.name })) },
                { name: "title", label: "For", placeholder: "Going the extra mile on the audit" },
                { name: "body", label: "Message", type: "textarea" },
              ]}
            />
          </Panel>
          {ctx.isAdmin && (
            <Panel title="Announcement">
              <HrForm action={addPostAction} hidden={{ kind: "announcement" }} submitLabel="Publish" fields={[{ name: "title", label: "Title", placeholder: "Office closed on Friday" }, { name: "body", label: "Message", type: "textarea" }]} />
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
