// lib/auth/books.ts
//
// The book translation platform: a separate app with one shared sign-in.
// How it works: docs/books-platform-sign-in.md. Both addresses are public;
// no secret is shared between the two.

import { gateEnabled } from "@/lib/auth/gate";
import { IS_DEMO } from "@/lib/demo/mode";

export const BOOKS_URL = process.env.BOOKS_URL ?? "https://islamic-books-platform.vercel.app";
export const BOOKS_SSO_URL =
  process.env.BOOKS_SSO_URL ?? "https://oiffnqbawnyvpdowrfwi.supabase.co/functions/v1/sso";

/** Live site only (or a test that names the address): never on previews, locally, or on the public demo. */
export function booksSignInEnabled(): boolean {
  return (
    !IS_DEMO &&
    gateEnabled() &&
    (Boolean(process.env.BOOKS_URL) || process.env.VERCEL_ENV === "production")
  );
}
