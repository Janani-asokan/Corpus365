import { currentHrUser } from "@/server/hr/context";
import { fileAsset } from "@/server/hr/people.service";
import { getMedia } from "@/server/services/media.service";

const EXT: Record<string, string> = { "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

/** Streams an HR file to the employee it belongs to, HR admins, or everyone for shared files. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await currentHrUser();
  if (!ctx) return new Response("Not found", { status: 404 });
  const file = await fileAsset(ctx, (await params).id);
  const asset = file ? await getMedia(file.assetId) : null;
  if (!file || !asset) return new Response("Not found", { status: 404 });
  const filename = `${file.name.replace(/[^\w .-]+/g, "").slice(0, 80) || "document"}.${EXT[asset.contentType] ?? "bin"}`;
  return new Response(new Uint8Array(asset.data), {
    headers: {
      "Content-Type": asset.contentType,
      "Content-Length": String(asset.byteSize),
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
