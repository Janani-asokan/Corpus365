/**
 * Knowledge Base articles. Plain text with light structure: blank lines split
 * paragraphs, lines starting "- " become bullets, "## " starts a sub-heading.
 */
export interface HelpArticle {
  slug: string;
  title: string;
  category: HelpCategory;
  summary: string;
  keywords: string[];
  body: string;
}

export const HELP_CATEGORIES = [
  { slug: "getting-started", name: "Getting started" },
  { slug: "account", name: "Account and sign-in" },
  { slug: "billing", name: "Billing and subscriptions" },
  { slug: "partners", name: "Channel partners" },
  { slug: "publishers", name: "Publishing applications" },
  { slug: "hr", name: "Corpus365 HR" },
] as const;
export type HelpCategory = (typeof HELP_CATEGORIES)[number]["slug"];

export const HELP_ARTICLES: HelpArticle[] = [
  {
    slug: "what-is-corpus365",
    title: "What is Corpus365?",
    category: "getting-started",
    summary: "A marketplace where businesses discover, try and subscribe to applications, and buy the hardware that works with them.",
    keywords: ["about", "marketplace", "overview", "what", "apps"],
    body: `Corpus365 is an application marketplace. Businesses discover, compare, try and subscribe to software. Developers publish their applications, and channel partners help local businesses choose and set them up.

## What you can do
- Browse applications by category and industry, and compare up to three side by side.
- Start a free trial where the publisher offers one.
- Subscribe monthly or yearly and receive a GST invoice and your licence instantly.
- Buy hardware (printers, scanners, attendance devices) that works with the apps.`,
  },
  {
    slug: "start-free-trial",
    title: "Start a free trial",
    category: "getting-started",
    summary: "Try an application before you pay. No card needed.",
    keywords: ["trial", "free", "try", "demo"],
    body: `Open the application in the marketplace and choose "Start free trial". You need a Corpus365 account, which takes a minute to create with Google, email or your mobile number.

Your trials are listed under My applications → Trial applications, with the date each trial ends. Subscribe before then to keep using the application without a break.`,
  },
  {
    slug: "buy-and-activate",
    title: "Buy an application and get your licence",
    category: "getting-started",
    summary: "Add a plan to your cart, pay online, and your licence key arrives straight away.",
    keywords: ["buy", "purchase", "licence", "license", "key", "activate", "checkout", "payment"],
    body: `Pick a monthly or yearly plan on the application's page and add it to your cart. At checkout you pay securely online.

As soon as the payment is confirmed:
- Your subscription appears under Active subscriptions.
- The licence key and sign-in details are shown on the order and emailed to you.
- A GST invoice is available under Billing history.`,
  },
  {
    slug: "sign-in-options",
    title: "Ways to sign in: Google, email or mobile OTP",
    category: "account",
    summary: "Use whichever is easiest. All three reach the same account.",
    keywords: ["login", "sign in", "google", "otp", "mobile", "phone", "password"],
    body: `You can sign in to Corpus365 in three ways:
- Sign in with Google: one click, no password to remember.
- Email and password.
- Mobile OTP: we text a 6-digit code to your verified mobile number.

To use mobile OTP on an existing account, add your number in Settings → Sign-in methods. If you signed up with Google or your mobile, you can also set a password there.`,
  },
  {
    slug: "verify-email",
    title: "Verify your email address",
    category: "account",
    summary: "Enter the 6-digit code we email you. Codes last 10 minutes.",
    keywords: ["verify", "verification", "code", "email", "confirm"],
    body: `After you create an account we email a 6-digit code. Enter it on the verification screen to unlock your account. Verification makes sure invoices, licence keys and password resets reach you.

Didn't get it? Check your spam folder, then use "Send me a new code". You can ask for a new code every 30 seconds, up to five times an hour.`,
  },
  {
    slug: "reset-password",
    title: "Reset your password",
    category: "account",
    summary: "Use “Forgot your password?” on the sign-in page.",
    keywords: ["forgot", "reset", "password", "locked"],
    body: `On the sign-in page choose "Forgot your password?" and enter your email. We send a link that works for 30 minutes. After you choose a new password, you are signed out everywhere else for safety.

You can also sign in with Google or mobile OTP instead, if you set those up.`,
  },
  {
    slug: "add-mobile-number",
    title: "Add a mobile number for OTP sign-in",
    category: "account",
    summary: "Verify your number once in Settings, then sign in with a text message code.",
    keywords: ["mobile", "phone", "otp", "sms", "number"],
    body: `Go to Settings → Sign-in methods → Mobile OTP, enter your number and the code we text you. A mobile number can be used by one account only.`,
  },
  {
    slug: "invoices-gst",
    title: "Invoices and GST",
    category: "billing",
    summary: "Every payment gets a GST invoice you can print or save as PDF.",
    keywords: ["invoice", "gst", "tax", "bill", "receipt", "billing"],
    body: `Prices on Corpus365 are shown before GST; 18% GST is added at checkout. Each paid order has an invoice under Billing history, which you can print or save as a PDF from your browser.`,
  },
  {
    slug: "renewals",
    title: "Renewals and payment links",
    category: "billing",
    summary: "Before a subscription renews we email a secure payment link.",
    keywords: ["renew", "renewal", "expire", "payment link", "subscription"],
    body: `Subscriptions renew at the end of each month or year. Before a renewal is due we email a payment link. Pay it to continue without interruption. You can see renewal dates under Active subscriptions.`,
  },
  {
    slug: "partner-commission",
    title: "How partner commission works",
    category: "partners",
    summary: "Partners earn on software and hardware they sell and on renewals of the customers they bring.",
    keywords: ["partner", "commission", "earn", "tier", "payout"],
    body: `Joining the Channel Partner programme is free. You earn commission on sales you make and on renewals from customers who signed up through your link. Your current tier and rate are shown in the partner portal, along with every commission and its status.

Payouts are made monthly to the UPI ID in your Settings. There is no income from recruiting other partners.`,
  },
  {
    slug: "referral-links",
    title: "Share your referral link",
    category: "partners",
    summary: "Customers who sign up through your link are linked to you.",
    keywords: ["referral", "link", "share", "attribution"],
    body: `Copy your link from the partner portal and share it with businesses. When a business creates an account after opening your link, they are linked to you, and their purchases and renewals count towards your commission.`,
  },
  {
    slug: "publish-an-app",
    title: "Publish your application",
    category: "publishers",
    summary: "Create a publisher account, describe your app, add screenshots and pricing, then submit for review.",
    keywords: ["publish", "developer", "submit", "listing", "app", "publisher"],
    body: `Choose "Publish Your App" and create a publisher account. In the publisher console:
- Add your application's name, description, features, category and industries.
- Upload a logo, up to eight screenshots and optional documentation.
- Set monthly and yearly prices and a free-trial length.
- Submit for review. You can see views, enquiries, trials and subscriptions once it is live.`,
  },
  {
    slug: "listing-review",
    title: "How listing review works",
    category: "publishers",
    summary: "Our team checks each listing before it goes live, usually within a few working days.",
    keywords: ["review", "approved", "rejected", "status", "listing"],
    body: `After you submit, your listing is "In review". If it is approved you can publish it whenever you are ready. If changes are needed we explain why, and you can edit and resubmit.`,
  },
  {
    slug: "hr-getting-started",
    title: "Set up Corpus365 HR for your company",
    category: "hr",
    summary: "Create your organisation, add departments and employees, then invite your team.",
    keywords: ["hr", "hrms", "employees", "setup", "organisation", "people", "onboarding"],
    body: `Open Corpus365 HR from the marketplace or at hr.corpus365.com and choose "Start free trial". Then:
- Name your organisation and set your working hours and weekly offs.
- Add departments, designations and leave types (sensible defaults are created for you).
- Add employees and send each an invite. They sign in with Google, email or mobile OTP.

Each employee gets their own space for check-in, leave, timesheets, tasks and documents. Managers approve requests from their team.`,
  },
  {
    slug: "hr-attendance-leave",
    title: "Attendance, leave and timesheets",
    category: "hr",
    summary: "Check in from your space, apply for leave, and log time against projects.",
    keywords: ["attendance", "check in", "leave", "timesheet", "time log", "shift"],
    body: `## Attendance
Use Check-in on your home page when you start work and Check-out when you finish. Your week is shown against your shift. Missed a check-in? Ask for a regularisation and your manager approves it.

## Leave
Apply under Leave Tracker. Your balance for each leave type is shown before you submit, and your manager approves or rejects the request.

## Time tracker
Start a timer or add a time log against a project and job. Submit the week's timesheet for approval.`,
  },
  {
    slug: "contact-support",
    title: "Get help: chat, screen recording or a request",
    category: "getting-started",
    summary: "Use Support Hub at the top of every page after you sign in.",
    keywords: ["support", "help", "contact", "chat", "record", "screen", "ticket"],
    body: `Support Hub is at the top of every page once you are signed in:
- Knowledge Base: answers to common questions.
- Chat with us: our help bot suggests articles first; if they don't solve it, send your question to our team in one click.
- Record Screen: show us the problem in a recording of up to 2 minutes. It is attached to your request and only our support team can watch it.

Replies appear under Support in your account, and we email you when we answer.`,
  },
];

export function helpArticle(slug: string): HelpArticle | undefined {
  return HELP_ARTICLES.find((a) => a.slug === slug);
}

const tokens = (text: string) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** Simple, predictable ranking: title and keyword matches weigh most. */
export function searchHelp(query: string, limit = 5): HelpArticle[] {
  const words = tokens(query).filter((w) => w.length > 1 && !STOP.has(w));
  if (words.length === 0) return [];
  return HELP_ARTICLES.map((article) => {
    const title = tokens(article.title);
    const keys = article.keywords.flatMap(tokens);
    const body = tokens(`${article.summary} ${article.body}`);
    let score = 0;
    for (const w of words) {
      if (title.some((t) => t.startsWith(w))) score += 5;
      if (keys.some((k) => k.startsWith(w))) score += 4;
      if (body.some((b) => b.startsWith(w))) score += 1;
    }
    return { article, score };
  })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.article);
}

const STOP = new Set(["the", "a", "an", "to", "my", "how", "do", "i", "is", "it", "of", "for", "and", "can", "in", "on", "what", "why", "me", "with", "not", "you", "your", "we", "be", "are"]);
