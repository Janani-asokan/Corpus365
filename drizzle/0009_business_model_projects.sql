CREATE TYPE "public"."project_stage" AS ENUM('enquiry', 'site_survey', 'quotation', 'advance_paid', 'installation', 'signed_off', 'amc', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."share_role" AS ENUM('technologist', 'b2b_partner', 'corpus365', 'var');--> statement-breakpoint
CREATE TYPE "public"."share_status" AS ENUM('due', 'on_hold', 'paid');--> statement-breakpoint
CREATE SEQUENCE "public"."project_number_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1001 CACHE 1;--> statement-breakpoint
CREATE TABLE "project_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"actor_id" uuid,
	"action" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_shares" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"role" "share_role" NOT NULL,
	"user_id" uuid,
	"rate" integer,
	"amount" bigint NOT NULL,
	"currency" char(3) DEFAULT 'INR' NOT NULL,
	"status" "share_status" DEFAULT 'due' NOT NULL,
	"reference" text,
	"paid_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_shares_project_role_key" UNIQUE("project_id","role"),
	CONSTRAINT "project_shares_amount_nonnegative" CHECK ("project_shares"."amount" >= 0),
	CONSTRAINT "project_shares_rate_range" CHECK ("project_shares"."rate" is null or "project_shares"."rate" between 0 and 10000),
	CONSTRAINT "project_shares_paid_consistency" CHECK (("project_shares"."status" = 'paid') = ("project_shares"."paid_at" is not null and "project_shares"."reference" is not null)),
	CONSTRAINT "project_shares_platform_has_no_user" CHECK (("project_shares"."role" = 'corpus365') = ("project_shares"."user_id" is null))
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"number" text DEFAULT 'PRJ-' || lpad(nextval('project_number_seq')::text, 6, '0') NOT NULL,
	"client_id" uuid,
	"contact_name" text NOT NULL,
	"contact_email" text NOT NULL,
	"contact_phone" text NOT NULL,
	"company_name" text,
	"title" text NOT NULL,
	"area" text NOT NULL,
	"description" text NOT NULL,
	"site_address" text NOT NULL,
	"city" text NOT NULL,
	"product_id" uuid,
	"technologist_id" uuid,
	"seller_id" uuid,
	"installer_id" uuid,
	"created_by" uuid NOT NULL,
	"stage" "project_stage" DEFAULT 'enquiry' NOT NULL,
	"survey_date" date,
	"survey_notes" text,
	"quote_lines" jsonb,
	"quote_amount" bigint,
	"quote_notes" text,
	"warranty_months" integer,
	"quote_sent_at" timestamp with time zone,
	"quote_accepted_at" timestamp with time zone,
	"advance_amount" bigint,
	"advance_reference" text,
	"advance_paid_at" timestamp with time zone,
	"installation_notes" text,
	"installed_at" timestamp with time zone,
	"signed_off_at" timestamp with time zone,
	"sign_off_note" text,
	"balance_reference" text,
	"balance_paid_at" timestamp with time zone,
	"warranty_until" date,
	"amc_amount" bigint,
	"amc_until" date,
	"currency" char(3) DEFAULT 'INR' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_quote_positive" CHECK ("projects"."quote_amount" is null or "projects"."quote_amount" > 0),
	CONSTRAINT "projects_advance_range" CHECK ("projects"."advance_amount" is null or ("projects"."advance_amount" >= 0 and "projects"."advance_amount" <= coalesce("projects"."quote_amount", 0))),
	CONSTRAINT "projects_amc_nonnegative" CHECK ("projects"."amc_amount" is null or "projects"."amc_amount" >= 0),
	CONSTRAINT "projects_warranty_range" CHECK ("projects"."warranty_months" is null or "projects"."warranty_months" between 0 and 120),
	CONSTRAINT "projects_accept_needs_quote" CHECK ("projects"."quote_accepted_at" is null or "projects"."quote_amount" is not null),
	CONSTRAINT "projects_advance_needs_acceptance" CHECK ("projects"."advance_paid_at" is null or "projects"."quote_accepted_at" is not null),
	CONSTRAINT "projects_signoff_needs_install" CHECK ("projects"."signed_off_at" is null or "projects"."installed_at" is not null)
);
--> statement-breakpoint
ALTER TABLE "partner_profiles" ADD COLUMN "partner_types" text[] DEFAULT '{b2b}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "partner_profiles" ADD COLUMN "mou_signed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "partner_profiles" ADD COLUMN "mou_reference" text;--> statement-breakpoint
ALTER TABLE "partner_profiles" ADD COLUMN "licence_valid_until" date;--> statement-breakpoint
ALTER TABLE "project_events" ADD CONSTRAINT "project_events_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_events" ADD CONSTRAINT "project_events_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_shares" ADD CONSTRAINT "project_shares_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_shares" ADD CONSTRAINT "project_shares_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_client_id_users_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_technologist_id_users_id_fk" FOREIGN KEY ("technologist_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_seller_id_users_id_fk" FOREIGN KEY ("seller_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_installer_id_users_id_fk" FOREIGN KEY ("installer_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_events_project_idx" ON "project_events" USING btree ("project_id","created_at");--> statement-breakpoint
CREATE INDEX "project_events_actor_idx" ON "project_events" USING btree ("actor_id");--> statement-breakpoint
CREATE INDEX "project_shares_user_idx" ON "project_shares" USING btree ("user_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "projects_number_key" ON "projects" USING btree ("number");--> statement-breakpoint
CREATE INDEX "projects_client_idx" ON "projects" USING btree ("client_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "projects_contact_email_idx" ON "projects" USING btree (lower("contact_email"));--> statement-breakpoint
CREATE INDEX "projects_seller_idx" ON "projects" USING btree ("seller_id");--> statement-breakpoint
CREATE INDEX "projects_installer_idx" ON "projects" USING btree ("installer_id");--> statement-breakpoint
CREATE INDEX "projects_technologist_idx" ON "projects" USING btree ("technologist_id");--> statement-breakpoint
CREATE INDEX "projects_product_idx" ON "projects" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "projects_created_by_idx" ON "projects" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "projects_stage_idx" ON "projects" USING btree ("stage","created_at" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "partner_profiles" ADD CONSTRAINT "partner_profiles_types_valid" CHECK ("partner_profiles"."partner_types" <@ array['b2b','var']::text[] and cardinality("partner_profiles"."partner_types") > 0);--> statement-breakpoint
CREATE TRIGGER "projects_set_updated_at" BEFORE UPDATE ON "projects" FOR EACH ROW EXECUTE FUNCTION set_updated_at();--> statement-breakpoint
CREATE TRIGGER "project_shares_set_updated_at" BEFORE UPDATE ON "project_shares" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
