ALTER TABLE "subscriptions" ADD COLUMN "trial_started_at" timestamp with time zone;--> statement-breakpoint
-- Backfill: subscriptions currently on trial started as trials.
UPDATE "subscriptions" SET "trial_started_at" = "created_at" WHERE "status" = 'trialing';
