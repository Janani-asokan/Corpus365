"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Send, X } from "lucide-react";
import { searchHelp, type HelpArticle } from "@/content/help";
import { chatEscalateAction } from "@/server/actions/support.actions";
import { Form, useFormAction } from "@/components/ui/form";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

type Message = { from: "bot" | "you"; text: string; articles?: HelpArticle[]; ask?: boolean };

/**
 * Help chat: the bot answers from the Knowledge Base; one click hands the
 * whole conversation to the support team as a request.
 */
export function ChatPanel({ name, onClose }: { name: string; onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([
    { from: "bot", text: `Hi ${name.split(" ")[0]}! Ask me anything about Corpus365. I’ll check our Knowledge Base first, and our team is one click away.` },
  ]);
  const [draft, setDraft] = useState("");
  const [handoff, setHandoff] = useState(false);
  const [state, action] = useFormAction(chatEscalateAction);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [messages, handoff]);

  const ask = () => {
    const question = draft.trim();
    if (!question) return;
    setDraft("");
    const articles = searchHelp(question, 3);
    setMessages((m) => [
      ...m,
      { from: "you", text: question },
      articles.length
        ? { from: "bot", text: "These articles should help:", articles, ask: true }
        : { from: "bot", text: "I couldn’t find an article for that. Shall I pass it to our support team?", ask: true },
    ]);
  };

  const firstQuestion = messages.find((m) => m.from === "you")?.text ?? "";
  const transcript = messages.map((m) => `${m.from === "you" ? "Customer" : "Help bot"}: ${m.text}${m.articles ? ` [${m.articles.map((a) => a.title).join("; ")}]` : ""}`).join("\n");

  return (
    <div role="dialog" aria-label="Chat with us" className="fixed right-4 bottom-4 z-[55] flex h-[min(620px,calc(100dvh-2rem))] w-[min(400px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-12px_rgb(20_45_78/0.35)]">
      <div className="flex items-center gap-3 bg-ink px-4 py-3 text-white">
        <span className="grid size-9 place-items-center rounded-full bg-brand"><Bot className="size-5" aria-hidden /></span>
        <div className="flex-1">
          <p className="text-sm font-medium">Corpus365 Support</p>
          <p className="text-xs text-white/70">Help bot first, then our team</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close chat" className="grid size-8 place-items-center rounded-lg hover:bg-white/10"><X className="size-4" /></button>
      </div>

      <div ref={list} className="flex-1 space-y-3 overflow-y-auto bg-paper p-4" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={m.from === "you" ? "flex justify-end" : "flex"}>
            <div className={m.from === "you" ? "max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-3.5 py-2 text-sm text-white" : "max-w-[90%] rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-sm text-ink shadow-sm"}>
              <p>{m.text}</p>
              {m.articles && (
                <ul className="mt-2 space-y-1.5">
                  {m.articles.map((a) => (
                    <li key={a.slug}><Link href={`/help/${a.slug}`} target="_blank" className="block rounded-lg border border-line px-3 py-2 hover:border-brand"><span className="block font-medium text-brand">{a.title}</span><span className="text-xs text-ink-muted">{a.summary}</span></Link></li>
                  ))}
                </ul>
              )}
              {m.ask && i === messages.length - 1 && !handoff && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {m.articles && <button type="button" className="rounded-full border border-line px-3 py-1 text-xs font-medium hover:bg-paper" onClick={() => setMessages((ms) => [...ms, { from: "bot", text: "Great! Ask another question any time." }])}>That helped</button>}
                  <button type="button" className="rounded-full bg-ink px-3 py-1 text-xs font-medium text-white hover:bg-ink-soft" onClick={() => setHandoff(true)}>Talk to our team</button>
                </div>
              )}
            </div>
          </div>
        ))}

        {handoff && (
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            {state.ok ? (
              <FormMessage state={state} />
            ) : (
              <Form state={state} action={action} className="space-y-3">
                <p className="text-sm font-medium text-ink">Send this to our support team</p>
                <input type="hidden" name="transcript" value={transcript} />
                <Field label="Subject" name="subject" errors={state.fieldErrors?.subject}>{(p) => <Input {...p} defaultValue={firstQuestion.slice(0, 100)} required />}</Field>
                <Field label="Details" name="message" errors={state.fieldErrors?.message}>{(p) => <Textarea {...p} rows={3} defaultValue={firstQuestion} required />}</Field>
                <FormMessage state={state} />
                <SubmitButton className="w-full" pendingLabel="Sending…">Send to support</SubmitButton>
              </Form>
            )}
          </div>
        )}
      </div>

      {!handoff && (
        <form className="flex items-center gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); ask(); }}>
          <label htmlFor="chat-input" className="sr-only">Your question</label>
          <input id="chat-input" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type your question…" className="h-10 flex-1 rounded-full border border-line-strong px-4 text-sm outline-none focus:border-brand" />
          <button type="submit" aria-label="Send" className="grid size-10 place-items-center rounded-full bg-brand text-white hover:bg-brand-hover"><Send className="size-4" /></button>
        </form>
      )}
    </div>
  );
}
