ALTER TABLE "plans" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
-- The HR listing now sends buyers to Corpus360 (corpus360lite.com), where HR is the "HR & people" add-on.
-- Its own plans are retired (kept for existing subscriptions and history, no longer sold) and its trial is off.
UPDATE "plans" SET "archived_at" = now() WHERE "archived_at" IS NULL AND "product_id" IN (SELECT "id" FROM "products" WHERE "slug" = 'corpus365-hr');--> statement-breakpoint
UPDATE "products" SET
  "website_url" = 'https://corpus360lite.com',
  "trial_days" = NULL,
  "tagline" = 'Zoho-style HR inside Corpus360: people records, time tracking, approvals and more.',
  "description" = 'HR is part of Corpus360 at corpus360lite.com, as the "HR & people" add-on. Sign up or sign in on corpus360lite.com and switch it on in Settings → Features. Employees see their own space, log time with a timer and send weekly timesheets, raise travel requests and expense claims; managers approve everything from one inbox; HR keeps employee records and career history, departments, onboarding and exit checklists, objectives and reviews, HR letters, files and pay, with reports. Leave and attendance come from Corpus360''s staff attendance add-on. Pricing and sign-up are on corpus360lite.com.',
  "features" = ARRAY[
    'My space: overview, dashboard, calendar and delegation',
    'Employee directory, profiles, career history and departments',
    'Onboarding and offboarding checklists',
    'Time logs, timer, weekly timesheets, jobs, projects and job schedule',
    'Objectives with key results, and reviews',
    'Tasks, announcements, praise, files and HR letters',
    'Travel requests, expense claims, pay and one approvals inbox',
    'Reports with CSV export'
  ]::text[]
WHERE "slug" = 'corpus365-hr';
