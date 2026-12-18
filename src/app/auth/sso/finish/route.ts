import { NextResponse, type NextRequest } from "next/server";
import { createSession } from "@/server/auth/session";
import { redeemSsoTicket, safeHrPath } from "@/server/auth/sso";

export const dynamic = "force-dynamic";

/** On hr.corpus365.com: exchange the one-time ticket for a session on this host. */
export async function GET(request: NextRequest) {
  const target = safeHrPath(request.nextUrl.searchParams.get("return"));
  const userId = await redeemSsoTicket(request.nextUrl.searchParams.get("ticket") ?? "");
  // Relative redirect keeps the visitor on the HR host.
  const to = (path: string) => {
    const response = new NextResponse(null, { status: 303, headers: { Location: path, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
    return response;
  };
  if (!userId) return to("/hr?signin=expired");
  await createSession(userId, "sso");
  return to(target);
}
