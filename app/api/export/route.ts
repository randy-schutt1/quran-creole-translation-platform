import { NextRequest, NextResponse } from "next/server";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { recordAudit } from "@/lib/audit";
import { buildExportBundle, type ExportType } from "@/lib/exports/data";
import {
  renderCsv,
  renderDocx,
  renderJson,
  renderMarkdown,
  renderPdf,
} from "@/lib/exports/renderers";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { hasRole } from "@/lib/auth/roles";
import { streamed } from "@/lib/server/streamed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_TYPES: ExportType[] = [
  "approved_content",
  "glossary",
  "surah_summary",
  "review_report",
  "all_project_data",
];

const VALID_FORMATS = ["pdf", "docx", "csv", "json", "markdown", "html"] as const;
type Format = (typeof VALID_FORMATS)[number];

const MIME: Record<Format, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  csv: "text/csv; charset=utf-8",
  json: "application/json",
  markdown: "text/markdown; charset=utf-8",
  html: "text/html; charset=utf-8",
};

const EXT: Record<Format, string> = {
  pdf: "pdf",
  docx: "docx",
  csv: "csv",
  json: "json",
  markdown: "md",
  html: "html",
};

export async function GET(req: NextRequest) {
  // Exports are a reviewer/admin capability (mirrors the requestExport action).
  // Comment-only volunteers are excluded.
  if (!(await hasRole("admin", "reviewer"))) {
    return NextResponse.json(
      { error: "Forbidden: exports aren't available for your role." },
      { status: 403 },
    );
  }
  // 20 exports per IP per 10 minutes — generous for human use, cheap protection
  // against accidental loops.
  const rl = checkRateLimit(rateLimitKey(req, "export"), 20, 600);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  const url = new URL(req.url);
  const type = url.searchParams.get("type") as ExportType | null;
  const format = url.searchParams.get("format") as Format | null;
  if (!type || !VALID_TYPES.includes(type)) {
    return NextResponse.json({ error: "Invalid or missing 'type'." }, { status: 400 });
  }
  if (!format || !VALID_FORMATS.includes(format)) {
    return NextResponse.json({ error: "Invalid or missing 'format'." }, { status: 400 });
  }

  let bundle;
  try {
    bundle = await buildExportBundle(type);
  } catch (e) {
    return NextResponse.json(
      { error: `Bundle build failed: ${e instanceof Error ? e.message : String(e)}` },
      { status: 500 },
    );
  }

  let body: Buffer | string;
  try {
    if (format === "pdf") body = await renderPdf(bundle);
    else if (format === "docx") body = await renderDocx(bundle);
    else if (format === "csv") body = renderCsv(bundle);
    else if (format === "json") body = renderJson(bundle);
    else body = renderMarkdown(bundle); // markdown or html
  } catch (e) {
    return NextResponse.json(
      { error: `Render failed: ${e instanceof Error ? e.message : String(e)}` },
      { status: 500 },
    );
  }

  const filename = `${type}-${new Date().toISOString().slice(0, 10)}.${EXT[format]}`;
  const buf = typeof body === "string" ? Buffer.from(body, "utf8") : body;

  // Optional: persist to Vercel Blob so re-download doesn't regenerate.
  let blobUrl: string | null = null;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { put } = await import("@vercel/blob");
      const blob = await put(`exports/${Date.now()}-${filename}`, buf, {
        access: "public",
        contentType: MIME[format],
        token: process.env.BLOB_READ_WRITE_TOKEN,
      });
      blobUrl = blob.url;
    } catch (e) {
      console.warn("[api/export] Blob persist failed (continuing without)", e);
    }
  }

  // Record an exports row + audit.
  if (SUPABASE_ENABLED) {
    try {
      const svc = createServiceRoleClient();
      await svc.from("exports").insert({
        export_type: type,
        export_format: format === "markdown" ? "markdown" : format,
        scope_type: "all",
        scope_payload: null,
        file_path: blobUrl ?? filename,
        file_size_bytes: buf.length,
        status: "completed",
        completed_at: new Date().toISOString(),
      });
    } catch (e) {
      console.warn("[api/export] exports insert failed", e);
    }
  }
  await recordAudit({
    actorId: null,
    action: "export_generated",
    objectType: "export",
    metadata: { type, format, filename },
  });

  return new NextResponse(streamed(buf), {
    status: 200,
    headers: {
      "Content-Type": MIME[format],
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
