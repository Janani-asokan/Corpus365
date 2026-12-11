/** Runtime configuration, read once. Keep secrets out of this file. */
export const config = {
  appUrl: (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  isProduction: process.env.NODE_ENV === "production",
  /** Public contact address. Set SUPPORT_EMAIL to a mailbox you read. */
  supportEmail: process.env.SUPPORT_EMAIL ?? "support@corpus365.com",
} as const;

/**
 * Corpus365 HR runs on its own host, served by this same app: HR_URL when set
 * (for example its own domain), otherwise hr.<main domain>.
 */
export const hrUrl = (process.env.HR_URL || config.appUrl.replace(/:\/\/(www\.)?/, "://hr.")).replace(/\/$/, "");

const hrHostname = new URL(hrUrl).host.toLowerCase().replace(/^www\./, "");

/** True for the HR site's host (with or without www.) and for any hr.* host. */
export function isHrHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const h = host.toLowerCase().replace(/^www\./, "");
  return h === hrHostname || h.startsWith("hr.");
}

export const COOKIE = {
  session: "c365_session",
  referral: "c365_ref",
  cart: "c365_cart",
  oauth: "c365_oauth",
  phoneTicket: "c365_phone_ticket",
  hrOrg: "c365_hr_org",
} as const;
