/** Runtime configuration, read once. Keep secrets out of this file. */
export const config = {
  appUrl: (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  isProduction: process.env.NODE_ENV === "production",
  /** Public contact address. Set SUPPORT_EMAIL to a mailbox you read. */
  supportEmail: process.env.SUPPORT_EMAIL ?? "support@corpus365.com",
} as const;

export const COOKIE = {
  session: "c365_session",
  referral: "c365_ref",
  cart: "c365_cart",
  oauth: "c365_oauth",
  phoneTicket: "c365_phone_ticket",
} as const;
