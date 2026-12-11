import { afterEach, describe, expect, it, vi } from "vitest";

async function load(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v as string);
  return import("@/lib/config");
}

afterEach(() => vi.unstubAllEnvs());

describe("HR host", () => {
  it("defaults to hr.<main domain>", async () => {
    const c = await load({ APP_URL: "https://corpus365.com", HR_URL: "" });
    expect(c.hrUrl).toBe("https://hr.corpus365.com");
    expect(c.isHrHost("hr.corpus365.com")).toBe(true);
    expect(c.isHrHost("corpus365.com")).toBe(false);
  });

  it("runs on its own domain when HR_URL is set", async () => {
    const c = await load({ APP_URL: "https://corpus365.com", HR_URL: "https://corpus360lite.com/" });
    expect(c.hrUrl).toBe("https://corpus360lite.com");
    expect(c.isHrHost("corpus360lite.com")).toBe(true);
    expect(c.isHrHost("WWW.corpus360lite.com")).toBe(true);
    expect(c.isHrHost("corpus365.com")).toBe(false);
    expect(c.isHrHost(null)).toBe(false);
  });
});
