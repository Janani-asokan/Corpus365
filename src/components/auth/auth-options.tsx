"use client";

import { useState, type ReactNode } from "react";
import { Mail, Smartphone } from "lucide-react";
import { cn } from "@/lib/cn";
import { PhoneOtpForm } from "./phone-otp-form";

type Method = "email" | "mobile";

/** Three ways in: Google (one click), email, or mobile OTP. */
export function AuthOptions({
  emailForm,
  next,
  mode,
  initial = "email",
  google = true,
  mobile = true,
  sms = true,
  whatsapp = true,
}: {
  emailForm: ReactNode;
  next?: string;
  mode: "signin" | "signup";
  initial?: Method;
  /** Hidden until Google sign-in is set up in Admin → Integrations. */
  google?: boolean;
  /** Hidden until an SMS provider is set up in Admin → Integrations. */
  mobile?: boolean;
  /** Which mobile channels are set up. */
  sms?: boolean;
  whatsapp?: boolean;
}) {
  const [picked, setMethod] = useState<Method>(initial);
  const method: Method = mobile ? picked : "email";
  const googleHref = next
    ? `/auth/google?next=${encodeURIComponent(next)}`
    : "/auth/google";
  return (
    <div>
      {google && (
        <a
          href={googleHref}
          className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-line-strong bg-white text-sm font-medium text-ink shadow-sm transition hover:bg-paper"
        >
          <GoogleMark />
          {mode === "signin" ? "Sign in with Google" : "Sign up with Google"}
        </a>
      )}

      {google && (
        <div className="my-5 flex items-center gap-3 text-xs font-medium tracking-wide text-ink-muted uppercase">
          <span className="h-px flex-1 bg-line" /> or continue with{" "}
          <span className="h-px flex-1 bg-line" />
        </div>
      )}

      {mobile && (
        <div
          role="tablist"
          aria-label="Sign-in method"
          className="mb-5 grid grid-cols-2 rounded-lg bg-paper p-1"
        >
          <Tab
            active={method === "email"}
            onClick={() => setMethod("email")}
            icon={<Mail className="size-4" aria-hidden />}
          >
            Email
          </Tab>
          <Tab
            active={method === "mobile"}
            onClick={() => setMethod("mobile")}
            icon={<Smartphone className="size-4" aria-hidden />}
          >
            {whatsapp && !sms ? "WhatsApp OTP" : whatsapp ? "Mobile / WhatsApp" : "Mobile OTP"}
          </Tab>
        </div>
      )}

      <div role="tabpanel">
        {method === "email" ? emailForm : <PhoneOtpForm next={next} sms={sms} whatsapp={whatsapp} />}
      </div>
    </div>
  );
}

function Tab({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "flex h-9 items-center justify-center gap-2 rounded-md text-sm font-medium transition",
        active
          ? "bg-white text-ink shadow-sm"
          : "text-ink-muted hover:text-ink",
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** Google's "G" mark, as required on Sign in with Google buttons. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}
