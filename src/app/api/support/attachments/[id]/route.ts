import { getCurrentUser } from "@/server/auth/guards";
import { supportAttachmentFor } from "@/server/services/engagement.service";
import { getMedia } from "@/server/services/media.service";

/** Streams a support request's private attachment to the people allowed to see it. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Not found", { status: 404 });
  const assetId = await supportAttachmentFor(user, (await params).id);
  const asset = assetId ? await getMedia(assetId) : null;
  if (!asset) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(asset.data), {
    headers: {
      "Content-Type": asset.contentType,
      "Content-Length": String(asset.byteSize),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; media-src 'self'; sandbox",
    },
  });
}
