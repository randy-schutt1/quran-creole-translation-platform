// Opens the book platform with this sign-in.
// "?silent=1": that platform is only asking whether there is one.
import { type NextRequest, NextResponse } from "next/server";
import { getActorLabel } from "@/lib/auth/actor";
import { BOOKS_URL, booksSignInEnabled } from "@/lib/auth/books";
import {
  AUTH_COOKIE_NAME,
  BOOKS_PERSON_COOKIE_NAME,
  openBooksPerson,
  signBooksTicket,
  verifyCookieDetailed,
} from "@/lib/auth/gate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const go = (to: string) =>
    NextResponse.redirect(new URL(to, req.url), { headers: { "Cache-Control": "no-store" } });
  if (!booksSignInEnabled()) return go(BOOKS_URL);

  const { ok, role } = await verifyCookieDetailed(req.cookies.get(AUTH_COOKIE_NAME)?.value);
  if (!ok || !role) {
    return go(req.nextUrl.searchParams.has("silent") ? `${BOOKS_URL}/login?checked=1` : "/login?checked=1&to=books");
  }
  const ticket = await signBooksTicket({
    name: (await getActorLabel()) ?? "",
    role,
    person: await openBooksPerson(req.cookies.get(BOOKS_PERSON_COOKIE_NAME)?.value),
  });
  // After "#", so it never reaches a server log.
  return go(`${BOOKS_URL}/sso#${ticket}`);
}
