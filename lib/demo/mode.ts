// lib/demo/mode.ts
//
// Read-only demo mode.
//
// When NEXT_PUBLIC_DEMO_MODE=true the app runs as a public portfolio demo
// against a separate Supabase project. Every screen renders; every write is
// refused.
//
// This app carries a translation of the meanings of the Qur'an, so read-only
// here is stricter than a convenience: nobody browsing from a public link may
// edit, approve, lock or comment on the text, and no AI generation may run.
// The demo shows the review workflow, not a surface anyone can act on.
//
// Enforcement is layered, deepest first:
//   1. Database  — supabase/demo/read-only.sql revokes write grants on the
//                  demo project.
//   2. Server    — both Supabase clients are wrapped by guardWrites(). This
//                  matters more here than elsewhere: the data layer reads
//                  through the service-role client, which bypasses RLS
//                  entirely, so the wrapper is the only in-process gate.
//   3. Roles     — requireRole() refuses outright in demo mode, so every
//                  mutating server action stops before it touches the client.
//   4. UI        — a banner explains what the visitor is looking at.

export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_WRITE_MESSAGE = "This is a read-only demo — changes are disabled.";

export class DemoReadOnlyError extends Error {
  readonly isDemoReadOnly = true;
  constructor(detail?: string) {
    super(detail ? `${DEMO_WRITE_MESSAGE} (${detail})` : DEMO_WRITE_MESSAGE);
    this.name = "DemoReadOnlyError";
  }
}

/** Refuses a write. Call from anything that changes state. */
export function refuseDemoWrite(what: string): never {
  throw new DemoReadOnlyError(what);
}

/**
 * Guard for work that is not a database write but still must not run on a
 * public demo — AI generation above all, since it costs real money and would
 * be proposing text against the Qur'an.
 */
export function assertNotDemo(what: string): void {
  if (IS_DEMO) throw new DemoReadOnlyError(what);
}

export function isDemoReadOnlyError(err: unknown): boolean {
  return Boolean(err && typeof err === "object" && "isDemoReadOnly" in err);
}
