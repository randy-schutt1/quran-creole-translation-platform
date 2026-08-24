# Read-only demo mode

A public, recruiter-facing demo of this platform runs from a **separate
deployment against a separate Supabase project**, seeded with sample surahs. It
renders every screen of the review workflow and refuses every write.

This app carries a translation of the meanings of the Qur'an, so read-only here
is stricter than a convenience. Nobody arriving from a public link may edit,
approve, lock or comment on the text, and no AI draft generation may run. The
demo shows the workflow; it is not a surface anyone can act on.

With `NEXT_PUBLIC_DEMO_MODE` unset, all of the code below is inert.

## Turning it on

On the demo deployment only:

```
NEXT_PUBLIC_DEMO_MODE=true
```

and point the Supabase env at the **demo** project.

**Never put the real project's `SUPABASE_SERVICE_ROLE_KEY` on that deployment.**
See the warning under layer 1 for why that matters more here than elsewhere.

## Getting in

There is nothing to log into. The shared-password gate exists to keep strangers
away from an editable text — on a demo where every write is already refused, it
would only be a password to hand out. So in demo mode the middleware lets
visitors through without a cookie.

`/admin` stays closed. It is a wall of destructive controls that would read as
broken once every button was refused, and nothing there demonstrates the
workflow.

## How writes are refused

Four layers, deepest first.

1. **Database.** Run `supabase/demo/read-only.sql` against the demo project. It
   revokes `INSERT`/`UPDATE`/`DELETE` and function `EXECUTE` from `anon` and
   `authenticated` on the `quran_ht` schema.

   **This layer is weaker here than in the other apps**, and it is important to
   know why: the data layer reads through `createServiceRoleClient()`, which
   bypasses RLS and every grant in that file. The SQL protects the REST API
   against the anon key visible in the page source; it cannot restrain the app
   itself. That is what layers 2 and 3 are for.

   It is **not** in `supabase/migrations/` on purpose — it must never be picked
   up by a `db push` against the real project.

2. **Supabase clients.** Both `createServerClient()` and
   `createServiceRoleClient()` are wrapped at construction by `guardWrites()`.
   Reads pass through; `insert`, `update`, `upsert`, `delete`, `rpc`, storage
   uploads and the auth admin API throw a `DemoReadOnlyError` before a request
   leaves the process. Given the service-role bypass above, this wrapper is the
   real gate.

3. **Roles.** `requireRole()` refuses outright in demo mode, so every mutating
   server action stops before it reaches a client at all — and the caller gets a
   message about the demo rather than about permissions. `getSession()` returns a
   `DEMO_SESSION` with no roles, and `hasRole()` returns false, so the UI hides
   edit affordances instead of offering buttons that cannot work.

   Note the demo check sits *before* the mock-mode branch in `getSession()`:
   `MOCK_SESSION` hands out admin + reviewer + translator so a first-boot
   developer can click around, which is the opposite of what a public demo needs.

4. **UI.** A banner states what the visitor is looking at, and a refused write
   surfaces as a notice rather than a silent failure.

`recordAudit()` is the one deliberate exception: it returns quietly instead of
throwing. An audit row is a side effect of an action that has already been
refused, and raising again would only produce a second, more confusing error.

## AI generation

`generateTranslationDraft()` calls `assertNotDemo` first. Refusing costs the
visitor nothing — the seeded drafts already show what the model produces — and
it keeps a public URL from both spending money and generating fresh proposed
renderings of the Qur'an on an anonymous click.

## Checking it

```bash
npm test
```

`tests/demo-read-only.test.ts` covers the wrapper directly: reads pass, every
write verb throws without reaching the client, RPCs are refused unless
allow-listed, storage uploads are refused while downloads are not, and ordinary
auth calls still work.

The wrapper lives in `lib/demo/read-only-client.ts` and imports nothing —
including the demo flag — so the node test runner can load it directly. The
binding to this app's flag is in `lib/demo/read-only.ts`.
