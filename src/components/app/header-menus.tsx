"use client";

import { useState } from "react";
import { BookOpen, ChevronDown, Headset, Inbox, LogOut, MessageSquareText, Plus, Settings, Store, Video } from "lucide-react";
import { Popover, MenuItem } from "./popover";
import { ChatPanel } from "./chat-panel";
import { ScreenRecorder } from "./screen-recorder";
import { logoutAction } from "@/server/actions/auth.actions";

/** Support Hub: Knowledge Base, chat (bot first, then the team), and a screen recorder. */
/** `siteUrl` makes the page links absolute when shown on another host (Corpus365 HR). */
export function SupportHub({ name, compact = false, siteUrl = "" }: { name: string; compact?: boolean; siteUrl?: string }) {
  const [panel, setPanel] = useState<"chat" | "record" | null>(null);
  return (
    <>
      <Popover
        label="Support Hub"
        buttonClassName={compact ? "grid size-10 place-items-center rounded-full bg-brand text-white hover:bg-brand-hover" : "flex h-10 items-center gap-2 rounded-full bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover"}
        trigger={compact ? <Headset className="size-5" aria-hidden /> : <><Headset className="size-4" aria-hidden />Support Hub</>}
        className="w-80"
      >
        {(close) => (
          <>
            <MenuItem href={`${siteUrl}/help`} onSelect={close} icon={<BookOpen className="size-5" />} title="Knowledge Base" description="How-to answers and feature guides" />
            <MenuItem onSelect={() => { close(); setPanel("chat"); }} icon={<MessageSquareText className="size-5" />} title="Chat with us" description="Help bot first, then our team" />
            <MenuItem onSelect={() => { close(); setPanel("record"); }} icon={<Video className="size-5" />} title="Record Screen" description="Show us the problem (up to 2 minutes)" />
            <div className="my-1 h-px bg-line" />
            <MenuItem href={`${siteUrl}/support-hub`} onSelect={close} icon={<Inbox className="size-5" />} title="My requests" description="Replies from our support team" />
          </>
        )}
      </Popover>
      {panel === "chat" && <ChatPanel name={name} onClose={() => setPanel(null)} />}
      {panel === "record" && <ScreenRecorder onClose={() => setPanel(null)} />}
    </>
  );
}

export interface QuickAction {
  href: string;
  title: string;
  description: string;
}

export function NewMenu({ actions }: { actions: QuickAction[] }) {
  if (actions.length === 0) return null;
  return (
    <Popover
      label="Create new"
      buttonClassName="hidden h-10 items-center gap-1.5 rounded-full border border-line-strong bg-white px-4 text-sm font-medium text-ink hover:bg-paper md:flex"
      trigger={<><Plus className="size-4" aria-hidden />New</>}
    >
      {(close) => actions.map((a) => <MenuItem key={a.href} href={a.href} onSelect={close} icon={<Plus className="size-4" />} title={a.title} description={a.description} />)}
    </Popover>
  );
}

export type MenuLink = { href: string; title: string; icon: React.ReactNode };

export function UserMenu({ name, email, roleLabel, avatarUrl, links }: { name: string; email: string; roleLabel: string; avatarUrl: string | null; links?: MenuLink[] }) {
  const initials = name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <Popover
      label="Your account"
      buttonClassName="flex items-center gap-1 rounded-full p-0.5 hover:bg-paper"
      trigger={
        <>
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" referrerPolicy="no-referrer" className="size-9 rounded-full object-cover" />
          ) : (
            <span className="grid size-9 place-items-center rounded-full bg-brand-tint text-sm font-medium text-brand">{initials}</span>
          )}
          <ChevronDown className="hidden size-4 text-ink-muted sm:block" aria-hidden />
        </>
      }
    >
      {(close) => (
        <>
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-medium text-ink">{name}</p>
            <p className="truncate text-xs text-ink-muted">{email}</p>
            <p className="mt-1 text-xs font-medium text-brand">{roleLabel}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          {(links ?? [
            { href: "/settings", title: "Settings", icon: <Settings className="size-4" /> },
            { href: "/marketplace", title: "Explore applications", icon: <Store className="size-4" /> },
          ]).map((l) => <MenuItem key={l.href} href={l.href} onSelect={close} icon={l.icon} title={l.title} />)}
          <form action={logoutAction}>
            <button type="submit" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-paper">
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </form>
        </>
      )}
    </Popover>
  );
}
