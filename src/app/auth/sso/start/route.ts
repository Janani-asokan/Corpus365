import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/server/auth/guards";
import { issueSsoTicket, safeHrPath } from "@/server/auth/sso";
import { config, hrUrl } from "@/lib/config";

export const dynamic = "force-dynamic";

/** On corpus365.com: hand the signed-in user over to Corpus365 HR. */
export async function GET(request: NextRequest) {
  const target = safeHrPath(request.nextUrl.searchParams.get("return"));
  const user = await getCurrentUser();
  if (!user) {
    const back = `/auth/sso/start?return=${encodeURIComponent(target)}`;
    return NextResponse.redirect(`${config.appUrl}/login?next=${encodeURIComponent(back)}`, 303);
  }
  const ticket = await issueSsoTicket(user.id);
  const url = new URL(`${hrUrl}/auth/sso/finish`);
  url.searchParams.set("ticket", ticket);
  url.searchParams.set("return", target);
  const response = NextResponse.redirect(url, 303);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
