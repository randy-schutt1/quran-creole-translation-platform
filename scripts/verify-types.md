# Verifying types/database.ts against the live schema

The Supabase MCP `generate_typescript_types` tool only emits the `public`
schema (where other personal-project tables live). The app's tables live in
`quran_ht`, so the official CLI is required for a clean re-gen:

```bash
# Requires a Supabase personal access token (https://supabase.com/dashboard/account/tokens)
export SUPABASE_ACCESS_TOKEN=...
npx --yes supabase@latest gen types typescript \
  --project-id brriajiqqbzyqjkxtotq \
  --schema quran_ht \
  > types/database.ts
```

Until that token is available, `types/database.ts` is hand-authored to match
the live schema. The hand-authored shape was verified against
`information_schema.columns` on 2026-05-21 via the Supabase MCP — every
table and column is present with matching nullability and Postgres types.

When the CLI runs, re-add the `<Database>` generic to the three
`createClient(...)` calls in `lib/supabase/server.ts` and
`lib/supabase/browser.ts` and tighten the `as unknown as` casts in
`lib/db/*` to use `Database["public"]["Tables"][T]["Row"]`.
