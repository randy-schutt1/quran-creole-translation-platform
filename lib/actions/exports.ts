"use server";

// lib/actions/exports.ts
//
// Server action that records an export request. Actual file generation
// (PDF/DOCX/XLSX/etc.) is deferred to a Phase 3 worker that picks up
// `status = 'pending'` rows.

import { revalidatePath } from "next/cache";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/roles";
import { recordAudit } from "@/lib/audit";
import type { ExportFormat, ExportType } from "@/types/database";

interface RequestExportInput {
  exportType: ExportType;
  exportFormat: ExportFormat;
  scopeType: "all" | "surah" | "ayah" | "glossary" | "review_window";
  scopePayload?: Record<string, unknown>;
}

export async function requestExport(input: RequestExportInput) {
  const session = await requireRole("admin", "reviewer");

  let exportId: string | null = null;

  if (SUPABASE_ENABLED) {
    const supabase = createServiceRoleClient();
    const { data, error } = await supabase
      .from("exports")
      .insert({
        export_type: input.exportType,
        export_format: input.exportFormat,
        scope_type: input.scopeType,
        scope_payload: input.scopePayload ?? null,
        status: "pending",
        created_by: session.userId,
      })
      .select("id")
      .single();
    if (error || !data) throw new Error(`exports insert failed: ${error?.message}`);
    exportId = (data as { id: string }).id;
  }

  await recordAudit({
    actorId: session.userId,
    action: "exported_content",
    objectType: "export",
    objectId: exportId,
    metadata: {
      exportType: input.exportType,
      exportFormat: input.exportFormat,
      scopeType: input.scopeType,
    },
  });

  revalidatePath("/exports");
}
