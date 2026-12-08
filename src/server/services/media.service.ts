import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, type Executor } from "@/server/db/client";
import { first, single } from "@/server/db/query";
import { mediaAssets } from "@/server/db/schema";
import { UserFacingError } from "@/lib/errors";
import { isUuid } from "./catalog.service";

export type MediaKind = "image" | "document" | "video";

const LIMITS: Record<MediaKind, number> = { image: 2 * 1024 * 1024, document: 5 * 1024 * 1024, video: 10 * 1024 * 1024 };
const KIND_HELP: Record<MediaKind, string> = { image: "Upload a PNG, JPEG or WebP image.", document: "Upload a PDF document.", video: "Upload a WebM or MP4 video." };

/**
 * Detects the real file type from its first bytes. The browser-supplied type
 * and filename are ignored, so a renamed script can never be served as an image.
 * SVG is deliberately not accepted (it can carry scripts).
 */
export type MediaType = "image/png" | "image/jpeg" | "image/webp" | "application/pdf" | "video/webm" | "video/mp4";

export function sniffContentType(bytes: Uint8Array): MediaType | null {
  const b = bytes;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  if (b.length >= 5 && String.fromCharCode(...b.slice(0, 5)) === "%PDF-") return "application/pdf";
  // WebM/Matroska EBML header, and the ISO base media "ftyp" box for MP4.
  if (b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "video/webm";
  if (b.length >= 12 && String.fromCharCode(...b.slice(4, 8)) === "ftyp") return "video/mp4";
  return null;
}

/** Validates and stores an uploaded file; returns its id. */
export async function storeUpload(ownerId: string, file: File, kind: MediaKind, executor: Executor = db, options: { isPrivate?: boolean } = {}): Promise<string> {
  if (!file || file.size === 0) throw new UserFacingError("Choose a file to upload.");
  if (file.size > LIMITS[kind]) {
    throw new UserFacingError(`That file is too large. The limit is ${LIMITS[kind] / 1024 / 1024} MB.`);
  }
  const data = Buffer.from(await file.arrayBuffer());
  const contentType = sniffContentType(data);
  const allowed = kind === "image" ? contentType?.startsWith("image/") : kind === "video" ? contentType?.startsWith("video/") : contentType === "application/pdf";
  if (!contentType || !allowed) throw new UserFacingError(KIND_HELP[kind]);
  const row = await single(
    executor
      .insert(mediaAssets)
      .values({ ownerId, contentType, byteSize: data.length, sha256: createHash("sha256").update(data).digest("hex"), data, isPrivate: options.isPrivate ?? false })
      .returning({ id: mediaAssets.id }),
  );
  return row.id;
}

export async function getMedia(id: string) {
  if (!isUuid(id)) return null;
  return (await first(db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1))) ?? null;
}

export function mediaUrl(id: string | null | undefined): string | null {
  return id ? `/media/${id}` : null;
}
