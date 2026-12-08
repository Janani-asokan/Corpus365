import { getMedia } from "@/server/services/media.service";

/**
 * Serves uploaded media. Assets are immutable (a new upload gets a new id), so
 * they are cached for a year. The stored, sniffed type is used; nosniff and a
 * restrictive CSP stop the browser from interpreting files as anything else.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const asset = await getMedia((await params).id);
  if (!asset || asset.isPrivate) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(asset.data), {
    headers: {
      "Content-Type": asset.contentType,
      "Content-Length": String(asset.byteSize),
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: `"${asset.sha256}"`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      ...(asset.contentType === "application/pdf" ? { "Content-Disposition": "inline" } : {}),
    },
  });
}
