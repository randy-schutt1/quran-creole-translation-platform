// lib/db/exports.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import {
  recentExports as mockExports,
  exportTotals as mockTotals,
  type ExportRecord,
} from "@/lib/mock/exports";

export type { ExportRecord };
export type ExportTotals = typeof mockTotals;

const formatMap: Record<string, ExportRecord["format"]> = {
  pdf: "PDF",
  docx: "DOCX",
  json: "JSON",
  csv: "CSV",
};

export async function getRecentExports(): Promise<ExportRecord[]> {
  if (!SUPABASE_ENABLED) return mockExports;
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("exports")
    .select("id, export_type, export_format, file_path, file_size_bytes, status, created_at, completed_at")
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) {
    console.warn("[db.getRecentExports] supabase error — falling back to mock", error.message);
    return mockExports;
  }
  if (!data || data.length === 0) return [];
  type ExportRow = {
    export_type: string;
    export_format: string;
    file_path: string | null;
    file_size_bytes: number | null;
    created_at: string | null;
    completed_at: string | null;
  };
  return (data as unknown as ExportRow[]).map((e, i) => ({
    id: i + 1,
    name: `${e.export_type.replaceAll("_", " ")} (${formatMap[e.export_format] ?? e.export_format.toUpperCase()})`,
    format: formatMap[e.export_format] ?? "JSON",
    size: e.file_size_bytes
      ? e.file_size_bytes > 1024 * 1024
        ? `${(e.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`
        : `${(e.file_size_bytes / 1024).toFixed(1)} KB`
      : "—",
    date: (e.completed_at ?? e.created_at)?.slice(0, 10) ?? "—",
    url: e.file_path && /^https?:\/\//.test(e.file_path) ? e.file_path : undefined,
  }));
}

export async function getExportTotalsLive(): Promise<ExportTotals> {
  if (!SUPABASE_ENABLED) return mockTotals;
  const svc = createServiceRoleClient();
  const head = { count: "exact" as const, head: true };
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const [{ count: total }, { count: ok }, { count: month }] = await Promise.all([
    svc.from("exports").select("*", head),
    svc.from("exports").select("*", head).eq("status", "completed"),
    svc.from("exports").select("*", head).gte("created_at", monthStart.toISOString()),
  ]);
  return {
    totalExports: total ?? 0,
    successful: ok ?? 0,
    thisMonth: month ?? 0,
    storageUsed: mockTotals.storageUsed,
  };
}

export async function getExportTotals(): Promise<ExportTotals> {
  return getExportTotalsLive();
}
