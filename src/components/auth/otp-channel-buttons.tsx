"use client";

import { useFormStatus } from "react-dom";
import { MessageCircle, MessageSquareText } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * "Get code on WhatsApp" and "Get code by SMS". The pressed button's
 * name/value (channel=whatsapp|sms) goes with the form, so one form serves both.
 */
export function OtpChannelButtons({ sms = true, whatsapp = true, size = "lg" }: { sms?: boolean; whatsapp?: boolean; size?: "md" | "lg" }) {
  const { pending, data } = useFormStatus();
  const busy = (channel: string) => pending && data?.get("channel") === channel;
  const base = cn(
    "inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium shadow-sm transition disabled:opacity-60",
    size === "lg" ? "h-11" : "h-10",
  );
  if (!sms && !whatsapp) return null;
  return (
    <div className={cn("grid gap-3", sms && whatsapp && "sm:grid-cols-2")}>
      {whatsapp && (
        <button type="submit" name="channel" value="whatsapp" disabled={pending} aria-busy={busy("whatsapp")} className={cn(base, "bg-[#1f9d55] text-white hover:bg-[#178246]")}>
          <MessageCircle className="size-4" aria-hidden />
          {busy("whatsapp") ? "Sending…" : "Get code on WhatsApp"}
        </button>
      )}
      {sms && (
        <button
          type="submit"
          name="channel"
          value="sms"
          disabled={pending}
          aria-busy={busy("sms")}
          className={cn(base, whatsapp ? "border border-line-strong bg-white text-ink hover:bg-paper" : "bg-brand text-white hover:bg-brand-hover")}
        >
          <MessageSquareText className="size-4" aria-hidden />
          {busy("sms") ? "Sending…" : "Get code by SMS"}
        </button>
      )}
    </div>
  );
}
