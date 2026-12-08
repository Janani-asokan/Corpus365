ALTER TABLE "media_assets" DROP CONSTRAINT "media_assets_content_type";--> statement-breakpoint
ALTER TABLE "media_assets" DROP CONSTRAINT "media_assets_size";--> statement-breakpoint
ALTER TABLE "media_assets" ADD COLUMN "is_private" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "support_requests" ADD COLUMN "channel" text DEFAULT 'form' NOT NULL;--> statement-breakpoint
ALTER TABLE "support_requests" ADD COLUMN "attachment_asset_id" uuid;--> statement-breakpoint
ALTER TABLE "support_requests" ADD CONSTRAINT "support_requests_attachment_asset_id_media_assets_id_fk" FOREIGN KEY ("attachment_asset_id") REFERENCES "public"."media_assets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "support_requests_attachment_idx" ON "support_requests" USING btree ("attachment_asset_id");--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_content_type" CHECK ("media_assets"."content_type" in ('image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'video/webm', 'video/mp4'));--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_size" CHECK ("media_assets"."byte_size" > 0 and "media_assets"."byte_size" <= 10485760);--> statement-breakpoint
ALTER TABLE "support_requests" ADD CONSTRAINT "support_requests_channel" CHECK ("support_requests"."channel" in ('form', 'chat', 'recording'));