// scripts/manage-viewers.mjs
//
// Provision / list / deactivate read-only VIEWER volunteers.
//
// Viewers are real Supabase Auth users assigned the `viewer` role. They sign
// in with a magic link at /login, can READ approved/locked content and CREATE
// discussion-note comments, but every translation / approval / glossary /
// settings write path rejects them (see lib/auth/roles.ts + the action guards).
//
// This script uses the service-role client (bypasses RLS) and the Supabase
// Auth admin API. Dry-run by default; pass --commit to apply.
//
// Usage:
//   node scripts/manage-viewers.mjs --list
//   node scripts/manage-viewers.mjs --add --email jane@example.com --name "Jane Doe"            (dry run)
//   node scripts/manage-viewers.mjs --add --email jane@example.com --name "Jane Doe" --commit
//   node scripts/manage-viewers.mjs --add --email jane@example.com --name "Jane Doe" --invite --commit   (also emails an invite)
//   node scripts/manage-viewers.mjs --remove --email jane@example.com --commit                  (deactivate + drop viewer role)
//
// Prereqs: SUPABASE_AUTH_ENABLED=1 in the app env, Email provider enabled in
// Supabase (Authentication → Providers → Email), and the /auth/callback URL
// allow-listed (Authentication → URL Configuration).

import { serviceClient } from "./_supabase.mjs";

const argv = process.argv.slice(2);
function flag(name) {
  return argv.includes(`--${name}`);
}
function opt(name) {
  const i = argv.indexOf(`--${name}`);
  return i !== -1 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : null;
}

const COMMIT = flag("commit");
const svc = serviceClient();

function log(...a) {
  console.log(...a);
}
function die(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

// ---- resolve the viewer role id (seeded in 0003_seed.sql) -------------------
async function viewerRoleId() {
  const { data, error } = await svc.from("roles").select("id, name").eq("name", "viewer").maybeSingle();
  if (error) die(`Could not read roles: ${error.message}`);
  if (!data) die("The 'viewer' role is not seeded. Run supabase/migrations/0003_seed.sql first.");
  return data.id;
}

// ---- find an auth user by email --------------------------------------------
async function findAuthUserByEmail(email) {
  // The admin API has no getByEmail; page through listUsers.
  const target = email.toLowerCase();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await svc.auth.admin.listUsers({ page, perPage: 200 });
    if (error) die(`listUsers failed: ${error.message}`);
    const found = (data?.users ?? []).find((u) => (u.email ?? "").toLowerCase() === target);
    if (found) return found;
    if (!data || data.users.length < 200) break;
  }
  return null;
}

async function auditProvision(action, actorId, metadata) {
  const { error } = await svc.from("audit_logs").insert({
    actor_id: actorId ?? null,
    action,
    object_type: "user",
    metadata,
  });
  if (error) console.warn(`[audit] insert failed: ${error.message}`);
}

// ---------------------------------------------------------------------------
async function listViewers() {
  const roleId = await viewerRoleId();
  const { data: urs, error } = await svc
    .from("user_roles")
    .select("user_id, created_at")
    .eq("role_id", roleId);
  if (error) die(`user_roles read failed: ${error.message}`);
  if (!urs?.length) {
    log("No viewers assigned yet.");
    return;
  }
  const ids = urs.map((r) => r.user_id);
  const { data: profs } = await svc
    .from("profiles")
    .select("id, display_name, email, is_active")
    .in("id", ids);
  const byId = new Map((profs ?? []).map((p) => [p.id, p]));
  log(`\nViewers (${urs.length}):\n`);
  for (const ur of urs) {
    const p = byId.get(ur.user_id);
    const status = p?.is_active === false ? "  (INACTIVE)" : "";
    log(`  • ${p?.display_name ?? "?"} <${p?.email ?? "?"}>${status}`);
  }
  log("");
}

async function addViewer(email, name) {
  if (!email) die("--add requires --email");
  if (!name) die("--add requires --name (used as display name + audit attribution)");
  const roleId = await viewerRoleId();

  log(`\n${COMMIT ? "ADD" : "DRY-RUN ADD"} viewer:`);
  log(`  email : ${email}`);
  log(`  name  : ${name}`);
  log(`  role  : viewer (${roleId})`);
  if (flag("invite")) log(`  invite: will send a Supabase invite email`);

  if (!COMMIT) {
    log(`\n(dry run) re-run with --commit to create this account.\n`);
    return;
  }

  // 1) auth user (idempotent)
  let user = await findAuthUserByEmail(email);
  if (user) {
    log(`  → auth user already exists (${user.id}); ensuring profile + role.`);
  } else if (flag("invite")) {
    const { data, error } = await svc.auth.admin.inviteUserByEmail(email, {
      data: { display_name: name },
    });
    if (error) die(`inviteUserByEmail failed: ${error.message}`);
    user = data.user;
    log(`  → invited (${user.id}) — invite email sent.`);
  } else {
    const { data, error } = await svc.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { display_name: name },
    });
    if (error) die(`createUser failed: ${error.message}`);
    user = data.user;
    log(`  → created auth user (${user.id}). They sign in via magic link at /login.`);
  }

  // 2) profile (id === auth user id)
  const { error: profErr } = await svc.from("profiles").upsert(
    {
      id: user.id,
      display_name: name,
      email,
      default_role: "viewer",
      is_active: true,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (profErr) die(`profiles upsert failed: ${profErr.message}`);

  // 3) role assignment (idempotent via unique(user_id, role_id))
  const { error: roleErr } = await svc
    .from("user_roles")
    .upsert({ user_id: user.id, role_id: roleId }, { onConflict: "user_id,role_id" });
  if (roleErr) die(`user_roles upsert failed: ${roleErr.message}`);

  await auditProvision("viewer_provisioned", user.id, { email, name, invited: flag("invite") });
  log(`\n✔ ${name} <${email}> is now a read-only viewer. Tell them to open /login and sign in with their email.\n`);
}

async function removeViewer(email) {
  if (!email) die("--remove requires --email");
  const roleId = await viewerRoleId();
  const user = await findAuthUserByEmail(email);
  if (!user) die(`No auth user found for ${email}.`);

  log(`\n${COMMIT ? "REMOVE" : "DRY-RUN REMOVE"} viewer: ${email} (${user.id})`);
  log(`  → drop viewer role + set profile inactive (auth account is NOT deleted).`);
  if (!COMMIT) {
    log(`\n(dry run) re-run with --commit to apply.\n`);
    return;
  }

  const { error: delErr } = await svc
    .from("user_roles")
    .delete()
    .eq("user_id", user.id)
    .eq("role_id", roleId);
  if (delErr) die(`user_roles delete failed: ${delErr.message}`);

  const { error: profErr } = await svc
    .from("profiles")
    .update({ is_active: false, updated_at: new Date().toISOString() })
    .eq("id", user.id);
  if (profErr) die(`profiles update failed: ${profErr.message}`);

  await auditProvision("viewer_deactivated", user.id, { email });
  log(`\n✔ ${email} deactivated and viewer role removed.\n`);
}

// ---- dispatch --------------------------------------------------------------
if (flag("list")) {
  await listViewers();
} else if (flag("add")) {
  await addViewer(opt("email"), opt("name"));
} else if (flag("remove")) {
  await removeViewer(opt("email"));
} else {
  log(
    [
      "Manage read-only viewer volunteers.",
      "",
      "  --list",
      '  --add --email <e> --name "<Full Name>" [--invite] [--commit]',
      "  --remove --email <e> [--commit]",
      "",
      "Dry-run by default; pass --commit to apply.",
    ].join("\n"),
  );
}
