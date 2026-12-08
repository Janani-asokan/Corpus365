import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDb, db } from "@/server/db/client";
import { single } from "@/server/db/query";
import * as t from "@/server/db/schema";
import { storeUpload } from "@/server/services/media.service";
import { createSupportRequest, supportAttachmentFor } from "@/server/services/engagement.service";
import { searchHelp } from "@/content/help";

afterAll(async () => closeDb());

const webm = () => new File([new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81, 1, 2, 3, 4])], "clip.webm", { type: "video/webm" });
const user = (email: string, role: "client" | "admin" | "developer" = "client") =>
  single(db.insert(t.users).values({ email, name: email, role, passwordHash: "x" }).returning());

describe("support hub", () => {
  it("stores screen recordings privately and shows them only to the author and admins", async () => {
    const author = await user("rec-author@example.com");
    const stranger = await user("rec-stranger@example.com");
    const admin = await user("rec-admin@example.com", "admin");

    const assetId = await storeUpload(author.id, webm(), "video", db, { isPrivate: true });
    const asset = await single(db.select().from(t.mediaAssets).where(eq(t.mediaAssets.id, assetId)));
    expect(asset).toMatchObject({ contentType: "video/webm", isPrivate: true });

    const requestId = await createSupportRequest({ userId: author.id, productId: null, subject: "Bug", message: "See clip", channel: "recording", attachmentAssetId: assetId });
    expect(await supportAttachmentFor(author, requestId)).toBe(assetId);
    expect(await supportAttachmentFor(admin, requestId)).toBe(assetId);
    expect(await supportAttachmentFor(stranger, requestId)).toBeNull();
    expect(await supportAttachmentFor(author, "not-a-uuid")).toBeNull();
  });

  it("rejects a file that only claims to be a video", async () => {
    const author = await user("rec-fake@example.com");
    const fake = new File([new TextEncoder().encode("<html>")], "clip.webm", { type: "video/webm" });
    await expect(storeUpload(author.id, fake, "video", db, { isPrivate: true })).rejects.toThrow();
  });

  it("help search ranks relevant articles", () => {
    expect(searchHelp("invoice gst", 3)[0]?.slug).toBeDefined();
    expect(searchHelp("", 3)).toHaveLength(0);
  });
});
