/**
 * Normalises a phone number to E.164. Numbers without a country code are
 * treated as Indian: 10 digits starting 6-9, optionally with a leading 0.
 */
export function normalizePhone(input: string): string | null {
  const raw = input.trim();
  const digits = raw.replace(/[^\d]/g, "");
  let e164: string;
  if (raw.startsWith("+")) e164 = `+${digits}`;
  else if (/^0?[6-9]\d{9}$/.test(digits)) e164 = `+91${digits.slice(-10)}`;
  else if (/^91[6-9]\d{9}$/.test(digits)) e164 = `+${digits}`;
  else return null;
  if (!/^\+[1-9]\d{7,14}$/.test(e164)) return null;
  if (e164.startsWith("+91") && !/^\+91[6-9]\d{9}$/.test(e164)) return null;
  return e164;
}

/** +919847012345 → +91 98470 12345 (other countries unchanged). */
export function formatPhone(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

/** Shows only the last digits, for "we sent a code to …". */
export function maskPhone(e164: string): string {
  return `${e164.slice(0, 3)} ••••• ${e164.slice(-4)}`;
}
