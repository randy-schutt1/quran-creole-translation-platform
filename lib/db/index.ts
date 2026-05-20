// lib/db/index.ts
//
// Data-access layer. Pages and server actions import from here, NOT directly
// from `lib/mock/*` or from a Supabase client.
//
// Each function:
//   - Returns the UI shape the pages already use (kept identical to the mock
//     shape so Pass 2.4 page refactors are minimal).
//   - In mock mode (no Supabase env), returns mock data unchanged.
//   - In Supabase mode, queries the database and maps to the UI shape.
//
// The Supabase mapping is stubbed for surfaces that depend on data not yet
// loaded into the DB (no production Qur'an source has been imported). Those
// stubs fall through to mock data with a console warning so the UI still
// works against an empty Supabase project.

export * from "./surahs";
export * from "./glossary";
export * from "./discussions";
export * from "./milestones";
export * from "./activity";
export * from "./versions";
export * from "./exports";
export * from "./review";
