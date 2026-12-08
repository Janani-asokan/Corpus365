import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { closeDb, db } from "@/server/db/client";
import { single } from "@/server/db/query";
import * as t from "@/server/db/schema";
import { setMailer, type Email } from "@/server/mail/mailer";
import { normalizePhone } from "@/lib/phone";
import { decryptJson, encryptJson } from "@/server/integrations/crypto";
import { consumeCode, issueCode } from "@/server/services/verification.service";
import * as users from "@/server/services/user.service";
import { issuePhoneTicket } from "@/server/services/verification.service";

const sent: Email[] = [];
const lastCode = () => /(\d{6})/.exec(sent.at(-1)?.subject ?? "")?.[1] ?? "";

beforeAll(() => setMailer({ send: async (email) => void sent.push(email) }));
afterAll(async () => {
  setMailer(null);
  await closeDb();
});

describe("phone numbers", () => {
  it("normalises Indian numbers to E.164 and rejects junk", () => {
    expect(normalizePhone("98470 12345")).toBe("+919847012345");
    expect(normalizePhone("098470-12345")).toBe("+919847012345");
    expect(normalizePhone("+91 98470 12345")).toBe("+919847012345");
    expect(normalizePhone("919847012345")).toBe("+919847012345");
    expect(normalizePhone("+1 415 555 0100")).toBe("+14155550100");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("+91 12345 67890")).toBeNull(); // Indian mobiles start 6-9
  });
});

describe("integration secrets", () => {
  it("round-trips through AES-GCM and detects tampering", () => {
    const sealed = encryptJson({ apiKey: "secret-123" });
    expect(sealed).not.toContain("secret-123");
    expect(decryptJson(sealed)).toEqual({ apiKey: "secret-123" });
    const tampered = sealed.slice(0, -2) + (sealed.endsWith("A") ? "BB" : "AA");
    expect(() => decryptJson(tampered)).toThrow();
  });
});

describe("one-time codes", () => {
  it("accepts the right code once and burns a code after five wrong guesses", async () => {
    const code = await issueCode("phone_login", "+919800000001");
    await expect(consumeCode("phone_login", "+919800000001", code === "000000" ? "111111" : "000000")).rejects.toThrow(/4 attempts left/);
    await consumeCode("phone_login", "+919800000001", code);
    await expect(consumeCode("phone_login", "+919800000001", code)).rejects.toThrow(/expired/);

    await db.insert(t.verificationCodes).values({ purpose: "phone_login", target: "+919800000002", codeHash: "x", attempts: 5, expiresAt: new Date(Date.now() + 60_000) });
    await expect(consumeCode("phone_login", "+919800000002", "123456")).rejects.toThrow(/expired/);
  });

  it("refuses rapid resends", async () => {
    await issueCode("phone_login", "+919800000003");
    await expect(issueCode("phone_login", "+919800000003")).rejects.toThrow(/wait 30 seconds/);
  });
});

describe("sign-in methods", () => {
  it("verifies an email with the emailed code", async () => {
    const user = await users.registerClient({ name: "Anu", email: "anu@example.com", password: "Strong1234", companyName: "Anu Stores", phone: "98470 11111", city: "Kochi", referredByPartnerId: null });
    expect(user.emailVerifiedAt).toBeNull();
    await users.sendEmailVerification(user.id);
    expect(sent.at(-1)?.to).toBe("anu@example.com");
    await expect(users.verifyEmail(user.id, "999999" === lastCode() ? "888888" : "999999")).rejects.toThrow();
    await users.verifyEmail(user.id, lastCode());
    expect((await users.getUser(user.id))?.emailVerifiedAt).toBeInstanceOf(Date);
  });

  it("signs up with a mobile number, then signs in with an OTP", async () => {
    const phone = "+919811122233";
    const ticket = await issuePhoneTicket(phone);
    const user = await users.registerWithPhone(ticket, { name: "Ravi", email: "ravi@example.com", companyName: "Ravi Gym", city: "Thrissur", referredByPartnerId: null });
    expect(user.phone).toBe(phone);
    expect(user.passwordHash).toBeNull();
    await expect(users.registerWithPhone(ticket, { name: "X", email: "x@example.com", companyName: "X", city: "X", referredByPartnerId: null })).rejects.toThrow(/expired/);

    const code = await issueCode("phone_login", phone);
    const result = await users.verifyPhoneLogin(phone, code);
    expect(result.kind === "signed_in" && result.user.id).toBe(user.id);
    // No password set, so email+password sign-in cannot succeed.
    expect(await users.authenticate("ravi@example.com", "")).toBeNull();
  });

  it("Google links a verified account and takes over an unproven one", async () => {
    const verified = await users.registerClient({ name: "Meera", email: "meera@example.com", password: "Strong1234", companyName: "M", phone: "98470 22222", city: "Kochi", referredByPartnerId: null });
    await db.update(t.users).set({ emailVerifiedAt: new Date() }).where(eq(t.users.id, verified.id));
    const linked = await users.signInWithGoogle({ sub: "g-meera", email: "Meera@example.com", name: "Meera", picture: null }, null);
    expect(linked.created).toBe(false);
    expect(linked.user.id).toBe(verified.id);
    expect(linked.user.passwordHash).not.toBeNull();

    // Someone registered this email without proving it; Google proves the real owner.
    const squatter = await users.registerClient({ name: "Not Joe", email: "joe@example.com", password: "Strong1234", companyName: "J", phone: "98470 33333", city: "Kochi", referredByPartnerId: null });
    await db.insert(t.sessions).values({ id: "squatter-session", userId: squatter.id, expiresAt: new Date(Date.now() + 86_400_000) });
    const joe = await users.signInWithGoogle({ sub: "g-joe", email: "joe@example.com", name: "Joe", picture: null }, null);
    expect(joe.user.passwordHash).toBeNull();
    expect(await db.select().from(t.sessions).where(eq(t.sessions.userId, squatter.id))).toHaveLength(0);

    const fresh = await users.signInWithGoogle({ sub: "g-new", email: "new@example.com", name: "New Person", picture: null }, null);
    expect(fresh.created).toBe(true);
    expect(fresh.user.emailVerifiedAt).toBeInstanceOf(Date);
    const again = await users.signInWithGoogle({ sub: "g-new", email: "new@example.com", name: "New Person", picture: null }, null);
    expect(again.user.id).toBe(fresh.user.id);
  });

  it("keeps a verified mobile number on one account only", async () => {
    const a = await single(db.insert(t.users).values({ email: "a1@example.com", name: "A", role: "client" }).returning());
    const b = await single(db.insert(t.users).values({ email: "b1@example.com", name: "B", role: "client" }).returning());
    const phone = "+919822233344";
    await users.verifyPhoneLink(a.id, phone, await issueCode("phone_link", phone, a.id));
    await expect(users.sendPhoneLinkCode(b.id, phone)).rejects.toThrow(/another account/);
    const rows = await db.select().from(t.users).where(and(eq(t.users.phone, phone)));
    expect(rows).toHaveLength(1);
  });
});
