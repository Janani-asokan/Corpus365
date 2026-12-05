import { describe, expect, it } from "vitest";
import { canTransition, isEditableByDeveloper, slugify, submissionProblems, videoEmbedUrl } from "@/domain/marketplace";
import { sniffContentType } from "@/server/services/media.service";

describe("listing workflow", () => {
  it("lets developers submit, withdraw, publish and unpublish, but never approve", () => {
    expect(canTransition("developer", "draft", "in_review")).toBe(true);
    expect(canTransition("developer", "rejected", "in_review")).toBe(true);
    expect(canTransition("developer", "in_review", "draft")).toBe(true);
    expect(canTransition("developer", "approved", "published")).toBe(true);
    expect(canTransition("developer", "published", "approved")).toBe(true);
    expect(canTransition("developer", "in_review", "approved")).toBe(false);
    expect(canTransition("developer", "draft", "published")).toBe(false);
    expect(canTransition("developer", "suspended", "published")).toBe(false);
  });

  it("reserves approval, rejection and suspension for admins", () => {
    expect(canTransition("admin", "in_review", "approved")).toBe(true);
    expect(canTransition("admin", "in_review", "rejected")).toBe(true);
    expect(canTransition("admin", "published", "suspended")).toBe(true);
    expect(canTransition("admin", "draft", "approved")).toBe(false); // must be submitted first
  });

  it("blocks edits while under review or suspended", () => {
    expect(isEditableByDeveloper("in_review")).toBe(false);
    expect(isEditableByDeveloper("suspended")).toBe(false);
    expect(isEditableByDeveloper("published")).toBe(true);
  });

  it("lists everything missing from a submission", () => {
    const problems = submissionProblems({
      name: "X", tagline: "short", description: "too short", category: "nope", features: [],
      logoAssetId: null, screenshotCount: 0, hasPricing: false, websiteUrl: null, supportEmail: null,
    });
    expect(problems).toHaveLength(9);
  });
});

describe("helpers", () => {
  it("makes URL-safe slugs", () => {
    expect(slugify("  Café POS — Pro! ")).toBe("cafe-pos-pro");
  });

  it("embeds only YouTube and Vimeo videos", () => {
    expect(videoEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(videoEmbedUrl("https://youtu.be/dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(videoEmbedUrl("https://vimeo.com/76979871")).toBe("https://player.vimeo.com/video/76979871");
    expect(videoEmbedUrl("https://evil.example/watch?v=x")).toBeNull();
    expect(videoEmbedUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("upload type sniffing", () => {
  const bytes = (...b: number[]) => new Uint8Array(b);
  it("recognises real images and PDFs by content", () => {
    expect(sniffContentType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniffContentType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffContentType(new TextEncoder().encode("%PDF-1.7"))).toBe("application/pdf");
  });
  it("rejects SVG, HTML and anything else", () => {
    expect(sniffContentType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffContentType(new TextEncoder().encode("<html><script>"))).toBeNull();
  });
});
