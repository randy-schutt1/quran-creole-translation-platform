// The book platform's server asks who a ticket belongs to. The ticket is signed
// here and lives one minute; that platform makes sure it is used only once.
import { type NextRequest, NextResponse } from "next/server";
import { booksSignInEnabled } from "@/lib/auth/books";
import { openBooksTicket } from "@/lib/auth/gate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { ticket?: unknown } | null;
  const ticket =
    booksSignInEnabled() && typeof body?.ticket === "string" && body.ticket.length < 2000
      ? await openBooksTicket(body.ticket)
      : null;
  if (!ticket) return NextResponse.json({ error: "bad_ticket" }, { status: 400 });
  const { name, role, person, nonce } = ticket;
  return NextResponse.json({ name, role, person, nonce }, { headers: { "Cache-Control": "no-store" } });
}
