# SECURITY

**Project:** Haitian Creole Qur'an Meanings Translation Review Platform

## Current Access Model

The app currently supports a shared-password gate and optional Supabase Auth magic-link flow. The shared gate is useful for a small internal review group, but broad production use should move to per-user Supabase Auth roles.

Required production variables:

```env
APP_PASSWORD=
AUTH_COOKIE_SECRET=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENROUTER_API_KEY=
```

## Secret Handling

Never expose these to browser code:

```env
SUPABASE_SERVICE_ROLE_KEY
OPENROUTER_API_KEY
OPENAI_API_KEY
ANTHROPIC_API_KEY
AI_GATEWAY_API_KEY
EXPORT_SIGNING_SECRET
AUTH_COOKIE_SECRET
```

Only `NEXT_PUBLIC_*` values may be read client-side.

## Sacred Text Controls

- Arabic source text is locked by default.
- AI may generate drafts and suggestions only.
- Human reviewer/admin actions are required for approval and final lock.
- Translation history is append-only.
- Current-version promotion uses the `quran_ht.set_current_translation_version(...)` RPC.
- Audit logs are written server-side with the service-role client.

## Before Broad Production Use

- Replace shared-password-only access with per-user Supabase roles.
- Verify RLS policies with real admin, reviewer, translator, and viewer accounts.
- Confirm viewers cannot access drafts, internal notes, or unapproved exports.
- Confirm `AUTH_COOKIE_SECRET` is unique and strong in production.
- Confirm all migrations through `0006_current_version_rpc.sql` have been applied.

## Destructive Maintenance

Destructive maintenance controls are intentionally not shown on the main Admin page or in sidebar navigation.

- The protected route is `/admin/system/maintenance`.
- Resetting reviewer-generated data requires a backup/export acknowledgment and the exact phrase `RESET REVIEWER DATA`.
- Full project deletion is not exposed in the UI.
- The server-side hard delete action is disabled unless `ENABLE_HARD_PROJECT_DELETE=true` is set, and still requires backup acknowledgment plus exact typed confirmation.
- All blocked and completed destructive attempts are audit-logged.
