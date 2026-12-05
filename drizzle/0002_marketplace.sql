CREATE TYPE "public"."enquiry_status" AS ENUM('new', 'responded', 'closed');--> statement-breakpoint
CREATE TYPE "public"."listing_status" AS ENUM('draft', 'in_review', 'approved', 'published', 'rejected', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."support_status" AS ENUM('open', 'answered', 'closed');--> statement-breakpoint
ALTER TYPE "public"."user_role" ADD VALUE 'developer';--> statement-breakpoint
CREATE TABLE "app_releases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"version" text NOT NULL,
	"notes" text NOT NULL,
	"released_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_releases_product_version_key" UNIQUE("product_id","version"),
	CONSTRAINT "app_releases_version_format" CHECK ("app_releases"."version" ~ '^[0-9A-Za-z][0-9A-Za-z.+-]{0,31}$')
);
--> statement-breakpoint
CREATE TABLE "developer_profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"display_name" text NOT NULL,
	"website" text,
	"bio" text,
	"country" text DEFAULT 'India' NOT NULL,
	"support_email" text NOT NULL,
	"agreement_accepted_at" timestamp with time zone NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "developer_profiles_slug_format" CHECK ("developer_profiles"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "developer_profiles_website_http" CHECK ("developer_profiles"."website" is null or "developer_profiles"."website" ~ '^https?://')
);
--> statement-breakpoint
CREATE TABLE "enquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"user_id" uuid,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"company" text,
	"phone" text,
	"message" text NOT NULL,
	"status" "enquiry_status" DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid,
	"content_type" text NOT NULL,
	"byte_size" integer NOT NULL,
	"sha256" char(64) NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_assets_content_type" CHECK ("media_assets"."content_type" in ('image/png', 'image/jpeg', 'image/webp', 'application/pdf')),
	CONSTRAINT "media_assets_size" CHECK ("media_assets"."byte_size" > 0 and "media_assets"."byte_size" <= 5242880)
);
--> statement-breakpoint
CREATE TABLE "product_screenshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"asset_id" uuid NOT NULL,
	"caption" text,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_views_daily" (
	"product_id" uuid NOT NULL,
	"day" date NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "product_views_daily_product_id_day_pk" PRIMARY KEY("product_id","day"),
	CONSTRAINT "product_views_nonnegative" CHECK ("product_views_daily"."views" >= 0)
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"rating" integer NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"hidden_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reviews_product_user_key" UNIQUE("product_id","user_id"),
	CONSTRAINT "reviews_rating_range" CHECK ("reviews"."rating" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "saved_apps" (
	"user_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "saved_apps_user_id_product_id_pk" PRIMARY KEY("user_id","product_id")
);
--> statement-breakpoint
CREATE TABLE "support_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"product_id" uuid,
	"subject" text NOT NULL,
	"message" text NOT NULL,
	"status" "support_status" DEFAULT 'open' NOT NULL,
	"response" text,
	"responded_by" uuid,
	"responded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_requests_answer_consistent" CHECK (("support_requests"."response" is null) = ("support_requests"."responded_at" is null))
);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "developer_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "listing_status" "listing_status" DEFAULT 'published' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "industries" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "featured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "logo_asset_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "documentation_asset_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "website_url" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "documentation_url" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "demo_video_url" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "support_email" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "support_url" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "system_requirements" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "review_note" text;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "submitted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
-- Data migration (runs before the new CHECKs): categories become slugs from the
-- shared taxonomy; existing first-party products are published by Corpus365.
UPDATE "products" SET "category" = CASE "category"
  WHEN 'Fitness' THEN 'fitness-wellness'
  WHEN 'Education' THEN 'education'
  WHEN 'Accounting' THEN 'accounting-finance'
  WHEN 'ERP' THEN 'business-erp'
  WHEN 'Printers' THEN 'printers'
  WHEN 'Scanners' THEN 'scanners'
  WHEN 'Attendance' THEN 'attendance'
  WHEN 'POS' THEN 'pos'
  WHEN 'Computers' THEN 'computers'
  ELSE trim(both '-' from regexp_replace(lower("category"), '[^a-z0-9]+', '-', 'g'))
END;--> statement-breakpoint
UPDATE "products" SET "industries" = CASE "slug"
  WHEN 'fitness-center-management' THEN ARRAY['fitness']
  WHEN 'school-erp-management' THEN ARRAY['education']
  WHEN 'corpus360-lite' THEN ARRAY['retail', 'professional-services']
  WHEN 'corpus360-erp' THEN ARRAY['retail', 'manufacturing']
  ELSE "industries"
END;--> statement-breakpoint
UPDATE "products" SET "published_at" = "created_at", "featured" = ("type" = 'app' AND "status" = 'live');--> statement-breakpoint
ALTER TABLE "app_releases" ADD CONSTRAINT "app_releases_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "developer_profiles" ADD CONSTRAINT "developer_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_screenshots" ADD CONSTRAINT "product_screenshots_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_screenshots" ADD CONSTRAINT "product_screenshots_asset_id_media_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."media_assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_views_daily" ADD CONSTRAINT "product_views_daily_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_apps" ADD CONSTRAINT "saved_apps_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_apps" ADD CONSTRAINT "saved_apps_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_requests" ADD CONSTRAINT "support_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_requests" ADD CONSTRAINT "support_requests_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_requests" ADD CONSTRAINT "support_requests_responded_by_users_id_fk" FOREIGN KEY ("responded_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "developer_profiles_slug_key" ON "developer_profiles" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "enquiries_product_created_idx" ON "enquiries" USING btree ("product_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "media_assets_owner_idx" ON "media_assets" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "product_screenshots_product_idx" ON "product_screenshots" USING btree ("product_id","position");--> statement-breakpoint
CREATE INDEX "reviews_product_idx" ON "reviews" USING btree ("product_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "support_requests_user_idx" ON "support_requests" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "support_requests_product_idx" ON "support_requests" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "support_requests_status_idx" ON "support_requests" USING btree ("status","created_at");--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_developer_id_users_id_fk" FOREIGN KEY ("developer_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_logo_asset_id_media_assets_id_fk" FOREIGN KEY ("logo_asset_id") REFERENCES "public"."media_assets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_documentation_asset_id_media_assets_id_fk" FOREIGN KEY ("documentation_asset_id") REFERENCES "public"."media_assets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "products_public_idx" ON "products" USING btree ("listing_status","type","category");--> statement-breakpoint
CREATE INDEX "products_developer_idx" ON "products" USING btree ("developer_id");--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_urls_http" CHECK (coalesce("products"."website_url", 'https://') ~ '^https?://' and coalesce("products"."documentation_url", 'https://') ~ '^https?://' and coalesce("products"."demo_video_url", 'https://') ~ '^https://' and coalesce("products"."support_url", 'https://') ~ '^https?://');--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_format" CHECK ("products"."category" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_published_has_date" CHECK ("products"."listing_status" <> 'published' or "products"."published_at" is not null or "products"."developer_id" is null);--> statement-breakpoint
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['developer_profiles', 'enquiries', 'reviews', 'support_requests'] LOOP
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t || '_set_updated_at', t);
  END LOOP;
END;
$$;
