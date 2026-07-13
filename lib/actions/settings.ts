"use server";

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import { isCurrentUserAdmin } from "@/lib/auth/actor";
import { denyIfNoWriteAccess } from "@/lib/auth/roles";
import {
  EDITABLE_SETTING_KEYS,
  SETTING_DEFAULTS,
  SETTING_DESCRIPTIONS,
  type EditableSettingKey,
  type SettingRow,
} from "@/lib/settings/keys";

export async function getEditableSettings(): Promise<SettingRow[]> {
  if (!SUPABASE_ENABLED) {
    return EDITABLE_SETTING_KEYS.map((k) => ({
      key: k,
      value: SETTING_DEFAULTS[k],
      description: SETTING_DESCRIPTIONS[k],
    }));
  }
  const svc = createServiceRoleClient();
  const { data } = await svc
    .from("settings")
    .select("key, value")
    .in("key", EDITABLE_SETTING_KEYS as unknown as string[]);
  const byKey = new Map<string, unknown>();
  for (const row of (data ?? []) as unknown as { key: string; value: unknown }[]) {
    byKey.set(row.key, row.value);
  }
  return EDITABLE_SETTING_KEYS.map((k) => {
    const v = byKey.get(k);
    let str: string;
    if (v === undefined || v === null) str = SETTING_DEFAULTS[k];
    else if (typeof v === "string") str = v;
    else str = JSON.stringify(v);
    return { key: k, value: str, description: SETTING_DESCRIPTIONS[k] };
  });
}

export interface SettingResult {
  ok: boolean;
  message: string;
}

/**
 * Persist a "show reference translation" preference (French or English). These
 * are frequently-flipped view toggles, so unlike updateSetting they skip the
 * audit log and path revalidation — the UI shows/hides instantly client-side;
 * this call only makes the choice stick across reloads and devices.
 */
export async function setReferenceEnabled(
  source: "fr" | "en",
  value: boolean,
): Promise<SettingResult> {
  const denied = await denyIfNoWriteAccess("reference_toggle");
  if (denied) return denied;
  const key =
    source === "fr" ? "french_reference_enabled" : "english_reference_enabled";
  if (!SUPABASE_ENABLED) return { ok: true, message: "Saved (mock mode)." };
  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Supabase unavailable." };
  }
  const { error } = await svc.from("settings").upsert(
    {
      key,
      value,
      description: SETTING_DESCRIPTIONS[key],
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: "Saved." };
}

export async function updateSetting(
  key: EditableSettingKey,
  value: string,
): Promise<SettingResult> {
  // The settings editor lives on /admin (middleware-gated page), but the
  // server action itself is invokable from anywhere — re-check the signed
  // admin cookie here.
  if (!(await isCurrentUserAdmin())) {
    await recordAudit({
      actorId: null,
      action: "setting_update_denied",
      objectType: "setting",
      metadata: { key, reason: "not_admin" },
    });
    return { ok: false, message: "Forbidden: only the project admin can change settings." };
  }
  if (!EDITABLE_SETTING_KEYS.includes(key)) {
    return { ok: false, message: "Setting not editable." };
  }

  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: null,
      action: "setting_update_mock",
      objectType: "setting",
      metadata: { key, value, note: "mock-mode" },
    });
    return { ok: true, message: "Saved (mock mode)." };
  }

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (e) {
    return {
      ok: false,
      message: `SUPABASE_SERVICE_ROLE_KEY missing. ${e instanceof Error ? e.message : ""}`.trim(),
    };
  }

  let stored: unknown = value.trim();
  if (
    key === "public_reader_enabled" ||
    key === "french_reference_enabled" ||
    key === "english_reference_enabled"
  ) {
    stored = value === "true";
  }
  if (key === "ai_temperature") {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || n > 2) {
      return { ok: false, message: "AI temperature must be a number from 0 to 2." };
    }
    stored = String(n);
  }
  if (key === "ai_provider" && !["openrouter", "vercel_ai_gateway"].includes(value.trim())) {
    return { ok: false, message: "AI provider must be openrouter or vercel_ai_gateway." };
  }

  const { error } = await svc
    .from("settings")
    .upsert(
      {
        key,
        value: stored,
        description: SETTING_DESCRIPTIONS[key],
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" },
    );
  if (error) return { ok: false, message: `Update failed: ${error.message}` };

  await recordAudit({
    actorId: null,
    action: "setting_updated",
    objectType: "setting",
    metadata: { key, value },
  });

  revalidatePath("/admin");
  return { ok: true, message: "Saved." };
}
