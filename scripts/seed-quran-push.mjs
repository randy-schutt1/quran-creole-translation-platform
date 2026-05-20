#!/usr/bin/env node
// scripts/seed-quran-push.mjs
//
// Pushes 0005_quran_data.sql to Supabase in batches. Uses the Postgres
// connection string directly (no MCP), so it works from CI or local.
//
// Requires SUPABASE_DB_URL in the environment (the direct DB connection
// string from Supabase Dashboard → Settings → Database → Connection string).
// Format: postgres://postgres.<ref>:<password>@aws-0-us-east-1.pooler.supabase.com:6543/postgres
//
// This script is provided for reference. The current deployment uses the
// MCP-driven chunked approach in seed-quran.mjs + the apply_migration tool.

console.error("This script is a placeholder. Use seed-quran.mjs + MCP chunked push.");
process.exit(1);
