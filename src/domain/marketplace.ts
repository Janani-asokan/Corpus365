import type { ListingStatus, ProductType } from "./constants";

/* ------------------------------------------------------------ taxonomy */

export interface Category {
  slug: string;
  name: string;
  type: ProductType;
  description: string;
}

/** Application categories (the public category pages). */
export const APP_CATEGORIES: readonly Category[] = [
  { slug: "business-erp", name: "Business & ERP", type: "app", description: "Run billing, stock, purchasing and operations in one system." },
  { slug: "accounting-finance", name: "Accounting & Finance", type: "app", description: "Invoicing, expenses, GST and financial reporting." },
  { slug: "education", name: "Education", type: "app", description: "Tools for schools, colleges and training institutes." },
  { slug: "healthcare", name: "Healthcare", type: "app", description: "Clinic, pharmacy and patient management." },
  { slug: "fitness-wellness", name: "Fitness & Wellness", type: "app", description: "Gyms, studios and wellness centres." },
  { slug: "retail-pos", name: "Retail & POS", type: "app", description: "Point of sale, inventory and store operations." },
  { slug: "human-resources", name: "Human Resources", type: "app", description: "Attendance, payroll and people management." },
  { slug: "productivity", name: "Productivity", type: "app", description: "Work smarter: tasks, documents and collaboration." },
  { slug: "marketing", name: "Marketing", type: "app", description: "Reach and keep customers: campaigns, CRM and loyalty." },
  { slug: "developer-tools", name: "Developer Tools", type: "app", description: "APIs, integrations and tools for builders." },
];

export const HARDWARE_CATEGORIES: readonly Category[] = [
  { slug: "printers", name: "Printers", type: "hardware", description: "Receipt and label printers." },
  { slug: "scanners", name: "Scanners", type: "hardware", description: "Barcode scanners for billing and stock." },
  { slug: "attendance", name: "Attendance & Access", type: "hardware", description: "Biometric attendance and access control." },
  { slug: "pos", name: "POS Terminals", type: "hardware", description: "All-in-one billing counters." },
  { slug: "computers", name: "Computers", type: "hardware", description: "Laptops, tablets, networking and power backup." },
];

export const ALL_CATEGORIES: readonly Category[] = [...APP_CATEGORIES, ...HARDWARE_CATEGORIES];
export const APP_CATEGORY_SLUGS = APP_CATEGORIES.map((c) => c.slug) as [string, ...string[]];

export function categoryBySlug(slug: string): Category | undefined {
  return ALL_CATEGORIES.find((c) => c.slug === slug);
}

export function categoryName(slug: string): string {
  return categoryBySlug(slug)?.name ?? slug;
}

export const INDUSTRIES = [
  { slug: "retail", name: "Retail" },
  { slug: "hospitality", name: "Hospitality & Restaurants" },
  { slug: "healthcare", name: "Healthcare" },
  { slug: "education", name: "Education" },
  { slug: "fitness", name: "Fitness" },
  { slug: "manufacturing", name: "Manufacturing" },
  { slug: "professional-services", name: "Professional Services" },
  { slug: "finance", name: "Finance" },
  { slug: "logistics", name: "Logistics" },
  { slug: "non-profit", name: "Non-profit" },
] as const;
export const INDUSTRY_SLUGS = INDUSTRIES.map((i) => i.slug) as unknown as [string, ...string[]];

export function industryName(slug: string): string {
  return INDUSTRIES.find((i) => i.slug === slug)?.name ?? slug;
}

/* ------------------------------------------------------ listing workflow */

export type ListingActor = "developer" | "admin";

/**
 * Allowed listing transitions. Developers prepare and submit; only Corpus365
 * admins approve, reject, suspend or reinstate. Publishing an approved listing
 * is the developer's choice, so they control their launch moment.
 */
const TRANSITIONS: Record<ListingActor, Partial<Record<ListingStatus, readonly ListingStatus[]>>> = {
  developer: {
    draft: ["in_review"],
    rejected: ["in_review"],
    approved: ["published", "draft"],
    published: ["approved"], // unpublish: hide from the marketplace without losing approval
    in_review: ["draft"], // withdraw a submission
  },
  admin: {
    in_review: ["approved", "rejected"],
    approved: ["suspended"],
    published: ["suspended"],
    suspended: ["approved", "rejected"],
  },
};

export function canTransition(actor: ListingActor, from: ListingStatus, to: ListingStatus): boolean {
  return TRANSITIONS[actor][from]?.includes(to) ?? false;
}

/** Only published listings are visible to the public. */
export function isPubliclyVisible(status: ListingStatus): boolean {
  return status === "published";
}

/** Developers may edit content while a listing is not under review or suspended. */
export function isEditableByDeveloper(status: ListingStatus): boolean {
  return status !== "in_review" && status !== "suspended";
}

export const LISTING_STATUS_LABEL: Record<ListingStatus, string> = {
  draft: "Draft",
  in_review: "Under review",
  approved: "Approved",
  published: "Published",
  rejected: "Rejected",
  suspended: "Suspended",
};

/** What a submission must contain before it can go to review. */
export function submissionProblems(listing: {
  name: string;
  tagline: string;
  description: string;
  category: string;
  features: readonly string[];
  logoAssetId: string | null;
  screenshotCount: number;
  hasPricing: boolean;
  websiteUrl: string | null;
  supportEmail: string | null;
}): string[] {
  const problems: string[] = [];
  if (listing.name.trim().length < 2) problems.push("Add an application name.");
  if (listing.tagline.trim().length < 10) problems.push("Add a short description (at least 10 characters).");
  if (listing.description.trim().length < 80) problems.push("Write an overview of at least 80 characters.");
  if (!APP_CATEGORY_SLUGS.includes(listing.category)) problems.push("Choose a category.");
  if (listing.features.length < 3) problems.push("List at least 3 key features.");
  if (!listing.logoAssetId) problems.push("Upload a logo.");
  if (listing.screenshotCount < 1) problems.push("Upload at least one screenshot.");
  if (!listing.hasPricing && !listing.websiteUrl) problems.push("Add pricing plans or a website link where customers can get it.");
  if (!listing.supportEmail) problems.push("Add a support email so customers can reach you.");
  return problems;
}

/* --------------------------------------------------------------- helpers */

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Accepts YouTube or Vimeo links and returns a privacy-friendly embed URL. */
export function videoEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = u.searchParams.get("v");
      return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === "youtu.be") {
      const id = u.pathname.slice(1);
      return /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === "vimeo.com") {
      const id = u.pathname.slice(1);
      return /^\d{5,12}$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}

/** Average rating rounded to one decimal, or null with no reviews. */
export function averageRating(ratings: readonly number[]): number | null {
  if (ratings.length === 0) return null;
  return Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10;
}
