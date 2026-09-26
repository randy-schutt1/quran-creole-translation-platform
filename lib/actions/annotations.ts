"use server";

// lib/actions/annotations.ts
//
// Reader annotations — per-ayah comments + colored highlights left on /read.
// createAnnotation is the one write surface comment-only volunteers get here:
// it allows role "commenter" (alongside translator/reviewer/admin). Moderation
// (resolve/delete) is reviewer/admin only. Nothing here touches the sacred
// translation text.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import { hasRole } from "@/lib/auth/roles";
import { getActorLabel } from "@/lib/auth/actor";
import type { AnnotationColor, AnnotationTarget } from "@/lib/db/annotations";

const COLORS: AnnotationColor[] = ["yellow", "pink", "blue", "green", "red"];
const MAX_COMMENT = 4000;
const MAX_SELECTED = 2000;

export interface CreateAnnotationInput {
  surahNumber: number;
  ayahNumber: number;
  target?: AnnotationTarget;
  startOffset?: number | null;
  endOffset?: number | null;
  selectedText?: string | null;
  color?: AnnotationColor | null;
  comment?: string | null;
}

export interface AnnotationResult {
  ok: boolean;
  message: string;
  id?: string;
}

function revalidateReader(surahNumber: number) {
  revalidatePath(`/read/surah/${surahNumber}`);
  revalidatePath("/read");
  revalidatePath("/feedback");
}

export async function createAnnotation(
  input: CreateAnnotationInput,
): Promise<AnnotationResult> {
  // Volunteers (commenter) are allowed here — this is their annotation surface.
  if (!(await hasRole("admin", "reviewer", "translator", "commenter"))) {
    return { ok: false, message: "Forbidden: sign in to add a comment." };
  }

  const surahNumber = Number(input.surahNumber);
  const ayahNumber = Number(input.ayahNumber);
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    return { ok: false, message: "Invalid surah." };
  }
  if (!Number.isInteger(ayahNumber) || ayahNumber < 1) {
    return { ok: false, message: "Invalid ayah." };
  }

  const target: AnnotationTarget = input.target === "arabic" ? "arabic" : "creole";

  const hasRange =
    input.startOffset != null &&
    input.endOffset != null &&
    Number.isInteger(input.startOffset) &&
    Number.isInteger(input.endOffset) &&
    input.endOffset > input.startOffset &&
    input.startOffset >= 0;

  const comment = (input.comment ?? "").trim().slice(0, MAX_COMMENT) || null;
  const selectedText = hasRange
    ? (input.selectedText ?? "").slice(0, MAX_SELECTED) || null
    : null;
  const color =
    hasRange && input.color && COLORS.includes(input.color) ? input.color : null;

  // A row must carry a comment, a highlight, or both.
  if (!comment && !hasRange) {
    return { ok: false, message: "Add a comment or highlight a word first." };
  }
  // A highlight with no color defaults to yellow so it's always visible.
  const finalColor = hasRange ? (color ?? "yellow") : null;

  const authorLabel = (await getActorLabel()) ?? null;

  if (!SUPABASE_ENABLED) {
    await recordAudit({
      actorId: null,
      action: "annotation_created_mock",
      objectType: "annotation",
      metadata: { surahNumber, ayahNumber, note: "mock-mode" },
    });
    return { ok: true, message: "Comment added (mock mode)." };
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

  const { data, error } = await svc
    .from("ayah_annotations")
    .insert({
      surah_number: surahNumber,
      ayah_number: ayahNumber,
      target,
      start_offset: hasRange ? input.startOffset : null,
      end_offset: hasRange ? input.endOffset : null,
      selected_text: selectedText,
      color: finalColor,
      comment,
      author_label: authorLabel,
    })
    .select("id")
    .single();

  if (error || !data) {
    const msg = error?.message ?? "unknown error";
    // Friendlier message when the migration hasn't been applied yet. Postgres
    // says "relation ... does not exist"; PostgREST says "Could not find the
    // table ... in the schema cache".
    if (
      /ayah_annotations/i.test(msg) &&
      /(does not exist|could not find the table|schema cache)/i.test(msg)
    ) {
      return {
        ok: false,
        message:
          "Comments aren't set up yet — the ayah_annotations table is missing (run migration 0009).",
      };
    }
    return { ok: false, message: `Could not save comment: ${msg}` };
  }

  const id = (data as { id: string }).id;
  await recordAudit({
    actorId: null,
    action: "annotation_created",
    objectType: "annotation",
    objectId: id,
    metadata: {
      surahNumber,
      ayahNumber,
      target,
      color: finalColor,
      highlight: hasRange,
      author_label: authorLabel,
    },
  });

  revalidateReader(surahNumber);
  return { ok: true, message: "Comment added.", id };
}

export async function resolveAnnotation(
  id: string,
  resolved: boolean,
): Promise<AnnotationResult> {
  if (!(await hasRole("admin", "reviewer"))) {
    return { ok: false, message: "Forbidden: only reviewers can resolve comments." };
  }
  if (!id) return { ok: false, message: "Missing id." };

  if (!SUPABASE_ENABLED) {
    return { ok: true, message: "Updated (mock mode)." };
  }

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Supabase unavailable." };
  }

  const actor = (await getActorLabel()) ?? null;
  const { data, error } = await svc
    .from("ayah_annotations")
    .update({
      status: resolved ? "resolved" : "open",
      resolved_by: resolved ? actor : null,
      resolved_at: resolved ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .select("surah_number")
    .single();
  if (error || !data) return { ok: false, message: `Update failed: ${error?.message ?? "not found"}` };

  await recordAudit({
    actorId: null,
    action: resolved ? "annotation_resolved" : "annotation_reopened",
    objectType: "annotation",
    objectId: id,
    metadata: { actor_label: actor },
  });

  revalidateReader((data as { surah_number: number }).surah_number);
  return { ok: true, message: resolved ? "Marked resolved." : "Reopened." };
}

export async function deleteAnnotation(id: string): Promise<AnnotationResult> {
  if (!(await hasRole("admin", "reviewer"))) {
    return { ok: false, message: "Forbidden: only reviewers can delete comments." };
  }
  if (!id) return { ok: false, message: "Missing id." };

  if (!SUPABASE_ENABLED) {
    return { ok: true, message: "Deleted (mock mode)." };
  }

  let svc;
  try {
    svc = createServiceRoleClient();
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Supabase unavailable." };
  }

  const { data, error } = await svc
    .from("ayah_annotations")
    .delete()
    .eq("id", id)
    .select("surah_number")
    .single();
  if (error || !data) return { ok: false, message: `Delete failed: ${error?.message ?? "not found"}` };

  await recordAudit({
    actorId: null,
    action: "annotation_deleted",
    objectType: "annotation",
    objectId: id,
  });

  revalidateReader((data as { surah_number: number }).surah_number);
  return { ok: true, message: "Deleted." };
}
