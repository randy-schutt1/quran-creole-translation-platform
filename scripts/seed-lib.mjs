/**
 * Shared plumbing for a demo seed script.
 *
 * Deliberately reads `DEMO_SUPABASE_URL` / `DEMO_SUPABASE_SERVICE_ROLE_KEY`
 * rather than the app's own `NEXT_PUBLIC_SUPABASE_URL` /
 * `SUPABASE_SERVICE_ROLE_KEY`. This script deletes rows before inserting them,
 * and a developer with `.env.local` loaded would otherwise be one stray
 * command away from wiping the real project. Different names mean the
 * production credentials simply are not present in this process.
 */
import { createClient } from '@supabase/supabase-js';

/**
 * `--dry-run` executes the whole script against an in-memory stand-in instead
 * of a database, and reports what each insert would have written.
 *
 * It exists because the failure mode of a seed script is not a syntax error —
 * it is a lookup that silently resolves to undefined, or a column that doesn't
 * exist. A dry run surfaces the first class immediately and can be run by
 * anyone without credentials.
 */
export const DRY_RUN = process.argv.includes('--dry-run');

export function readEnv({ requireDemoUser = true } = {}) {
  if (DRY_RUN) {
    return {
      url: 'https://dry-run.example.supabase.co',
      serviceKey: 'dry-run',
      email: 'demo@example.com',
      password: 'dry-run',
    };
  }
  const url = process.env.DEMO_SUPABASE_URL;
  const serviceKey = process.env.DEMO_SUPABASE_SERVICE_ROLE_KEY;
  const missing = [];
  if (!url) missing.push('DEMO_SUPABASE_URL');
  if (!serviceKey) missing.push('DEMO_SUPABASE_SERVICE_ROLE_KEY');
  if (requireDemoUser) {
    if (!process.env.DEMO_USER_EMAIL) missing.push('DEMO_USER_EMAIL');
    if (!process.env.DEMO_USER_PASSWORD) missing.push('DEMO_USER_PASSWORD');
  }
  if (missing.length) {
    console.error(`Missing required env: ${missing.join(', ')}`);
    console.error(
      '\nThese are intentionally NOT the app\'s own Supabase variables. Point them\n' +
        'at the DEMO project only — this script deletes before it inserts.',
    );
    process.exit(1);
  }
  return {
    url,
    serviceKey,
    email: process.env.DEMO_USER_EMAIL,
    password: process.env.DEMO_USER_PASSWORD,
  };
}

/**
 * A raw service-role client.
 *
 * Note it is built here rather than imported from the app: the app's clients
 * are wrapped by the read-only guard, which would refuse every insert this
 * script needs to make.
 */
export function serviceClient(url, serviceKey, options = {}) {
  if (DRY_RUN) return dryRunClient();
  return createClient(url, serviceKey, {
    ...options,
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function confirmOrExit(targetUrl) {
  const host = new URL(targetUrl).host;
  if (DRY_RUN) {
    console.log('DRY RUN — nothing will be written.\n');
    return;
  }
  if (!process.argv.includes('--yes')) {
    console.error(`About to DELETE and re-seed demo data in: ${host}`);
    console.error('Re-run with --yes to proceed.');
    process.exit(1);
  }
  console.log(`Seeding demo data into ${host}`);
}

/**
 * Creates the demo auth user, or returns the existing one.
 *
 * The password is set on every run so a rotated `DEMO_USER_PASSWORD` takes
 * effect without anyone having to delete the user by hand first.
 */
export async function ensureDemoUser(admin, { id, email, password, metadata = {} }) {
  if (DRY_RUN) {
    console.log(`  would ensure auth user ${email}`);
    // A stand-in id when the caller doesn't pin one, so downstream rows that
    // stamp user_id don't come out undefined and trip the guard in insert().
    // Derived from the email so a script creating several users gets several
    // distinct ids, the way it would against a real project.
    return { id: id ?? dryRunId(email) };
  }
  const { data: created, error } = await admin.auth.admin.createUser({
    ...(id ? { id } : {}),
    email,
    // Omitted when the demo has no login path and the row exists only to own
    // data — a passwordless user can't be signed into, which is the point.
    ...(password ? { password } : {}),
    email_confirm: true,
    user_metadata: metadata,
  });

  if (!error) {
    console.log(`  created auth user ${email}`);
    return created.user;
  }

  const alreadyExists =
    error.status === 422 || /already (been )?registered|already exists/i.test(error.message);
  if (!alreadyExists) throw error;

  const { data: list, error: listError } = await admin.auth.admin.listUsers({ perPage: 200 });
  if (listError) throw listError;
  const existing = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (!existing) {
    throw new Error(`${email} reported as existing but was not found in the user list.`);
  }

  await admin.auth.admin.updateUserById(existing.id, {
    ...(password ? { password } : {}),
    email_confirm: true,
    user_metadata: metadata,
  });
  console.log(`  reused auth user ${email}`);
  return existing;
}

/** Deletes the demo user's rows, children first, so a re-run is a clean reset. */
export async function wipe(db, tables, userId) {
  for (const table of tables) {
    const { error } = await db.from(table).delete().eq('user_id', userId);
    // A table that doesn't exist yet in this project shouldn't stop a reseed.
    if (error && !/does not exist/i.test(error.message)) {
      throw new Error(`wipe ${table}: ${error.message}`);
    }
  }
  console.log(`  cleared ${tables.length} tables`);
}

export async function insert(db, table, rows) {
  if (!rows.length) return;
  assertNoUndefined(table, rows);
  const { error } = await db.from(table).insert(rows);
  if (error) throw new Error(`insert ${table}: ${error.message}`);
  console.log(`  ${table}: ${rows.length}`);
}

/**
 * Catches the seed script's characteristic bug: a lookup like `company[name]`
 * that misses and yields `undefined`. Postgres would reject it as a null
 * violation on a good day and accept it as a null on a bad one, so it's worth
 * failing loudly here, with the row index and column named.
 */
function assertNoUndefined(table, rows) {
  rows.forEach((row, i) => {
    for (const [key, value] of Object.entries(row)) {
      if (value === undefined) {
        throw new Error(
          `insert ${table}: row ${i} has undefined "${key}" — a lookup probably missed.`,
        );
      }
    }
  });
}

/** A stable, unique-per-email uuid for dry runs. */
function dryRunId(email) {
  let hash = 0;
  for (const ch of email) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `00000000-0000-4000-8000-${hash.toString(16).padStart(12, '0').slice(-12)}`;
}

/** Records what would have been written, and answers like PostgREST. */
function dryRunClient() {
  const ok = { data: [], error: null };
  const builder = () => ({
    insert: async () => ok,
    delete: () => ({ eq: async () => ok }),
    upsert: async () => ok,
    select: () => ({ eq: async () => ok }),
  });
  return {
    from: builder,
    schema: () => ({ from: builder }),
    auth: { admin: {} },
  };
}

// ── Dates ────────────────────────────────────────────────────────────────────
// Everything is relative to the run date so a demo seeded months ago still
// reads as a live job search rather than an abandoned one.

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysFromNow(n) {
  return new Date(Date.now() + n * DAY_MS);
}
export function isoDate(n) {
  return daysFromNow(n).toISOString().slice(0, 10);
}
export function isoStamp(n) {
  return daysFromNow(n).toISOString();
}
