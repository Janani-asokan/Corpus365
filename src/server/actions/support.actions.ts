"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/server/auth/guards";
import { rateLimit } from "@/server/auth/rate-limit";
import { db } from "@/server/db/client";
import { orders, users } from "@/server/db/schema";
import { createSupportRequest } from "@/server/services/engagement.service";
import { storeUpload } from "@/server/services/media.service";
import { listProducts } from "@/server/services/catalog.service";
import { getMailer } from "@/server/mail/mailer";
import { searchHelp } from "@/content/help";
import { DASHBOARD_NAV } from "@/lib/navigation";
import { config } from "@/lib/config";
import { fieldErrorsOf, formToObject, type ActionState } from "@/lib/validation";
import { attempt } from "./helpers";

const ticketSchema = z.object({
  subject: z.string().trim().min(3, "Add a short subject.").max(120),
  message: z.string().trim().min(10, "Tell us a little more (at least a sentence).").max(4000),
  transcript: z.string().max(8000).optional(),
});

async function notifySupport(kind: string, user: { name: string; email: string }, subject: string) {
  await getMailer()
    .send({ to: config.supportEmail, subject: `[Support Hub] ${kind}: ${subject}`, text: `${user.name} <${user.email}> sent a ${kind.toLowerCase()} request.\n\nReply from ${config.appUrl}/admin/support` })
    .catch((error) => console.error("[support] notify failed", error));
}

/** "Chat with us": the conversation with the help bot goes to the team as a support request. */
export async function chatEscalateAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = ticketSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  if (!rateLimit(`support:${user.id}`, 10, 60 * 60_000).allowed) return { ok: false, message: "You’ve sent several requests already. We’ll reply soon." };
  const { subject, message, transcript } = parsed.data;
  const body = transcript ? `${message}\n\n— Help chat before this request —\n${transcript}` : message;
  const result = await attempt(async () => {
    await createSupportRequest({ userId: user.id, productId: null, subject, message: body, channel: "chat" });
    await notifySupport("Chat", user, subject);
  }, "Sent to our support team. We’ll reply by email and under My requests.");
  revalidatePath("/support-hub");
  return result;
}

/** "Record Screen": a recording of up to 2 minutes, stored privately and attached to a request. */
export async function screenRecordingAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = ticketSchema.safeParse(formToObject(form));
  if (!parsed.success) return fieldErrorsOf(parsed.error);
  const file = form.get("recording");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "The recording is missing. Record again and retry." };
  if (!rateLimit(`support:${user.id}`, 10, 60 * 60_000).allowed) return { ok: false, message: "You’ve sent several requests already. We’ll reply soon." };
  const result = await attempt(async () => {
    const assetId = await storeUpload(user.id, file, "video", db, { isPrivate: true });
    await createSupportRequest({ userId: user.id, productId: null, subject: parsed.data.subject, message: parsed.data.message, channel: "recording", attachmentAssetId: assetId });
    await notifySupport("Screen recording", user, parsed.data.subject);
  }, "Recording sent. Our team will watch it and reply by email.");
  revalidatePath("/support-hub");
  return result;
}

export interface SearchHit {
  group: "Applications" | "Help articles" | "Go to" | "Orders" | "People";
  title: string;
  subtitle?: string;
  href: string;
}

/** Ctrl+K search: applications, help, pages for the user's role, and their orders. */
export async function globalSearchAction(query: string): Promise<SearchHit[]> {
  const user = await requireUser();
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return [];
  const pattern = `%${q.replace(/[%_\\]/g, "")}%`;
  const lower = q.toLowerCase();

  const [apps, myOrders, people] = await Promise.all([
    listProducts({ query: q, limit: 5 }),
    db
      .select({ id: orders.id, number: orders.number, status: orders.status, billingName: orders.billingName })
      .from(orders)
      .where(user.role === "admin" ? or(ilike(orders.number, pattern), ilike(orders.billingName, pattern)) : and(eq(orders.userId, user.id), ilike(orders.number, pattern)))
      .orderBy(desc(orders.createdAt))
      .limit(5),
    user.role === "admin"
      ? db.select({ id: users.id, name: users.name, email: users.email, role: users.role }).from(users).where(or(ilike(users.name, pattern), ilike(users.email, pattern))).limit(5)
      : Promise.resolve([]),
  ]);

  const orderHref = (id: string) => (user.role === "admin" ? `/admin/orders?focus=${id}` : user.role === "client" ? `/account/orders?focus=${id}` : `/invoices/${id}`);
  return [
    ...DASHBOARD_NAV[user.role].filter((item) => item.label.toLowerCase().includes(lower)).slice(0, 4).map((item) => ({ group: "Go to" as const, title: item.label, href: item.href })),
    ...apps.map((p) => ({ group: "Applications" as const, title: p.name, subtitle: p.tagline, href: `/marketplace/${p.slug}` })),
    ...myOrders.map((o) => ({ group: "Orders" as const, title: o.number, subtitle: `${o.billingName} · ${o.status}`, href: orderHref(o.id) })),
    ...people.map((p) => ({ group: "People" as const, title: p.name, subtitle: `${p.email} · ${p.role}`, href: p.role === "partner" ? "/admin/partners" : p.role === "developer" ? "/admin/developers" : "/admin/orders" })),
    ...searchHelp(q, 4).map((a) => ({ group: "Help articles" as const, title: a.title, subtitle: a.summary, href: `/help/${a.slug}` })),
  ];
}
