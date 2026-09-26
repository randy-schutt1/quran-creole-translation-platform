import { NextRequest, NextResponse } from "next/server";
import { recordAudit } from "@/lib/audit";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { hasRole } from "@/lib/auth/roles";
import { getBookConfig } from "@/lib/book/config";
import { getBookContent } from "@/lib/book/content";
import { compileBook } from "@/lib/book/types";
import { renderBookPdf, renderBookDocx } from "@/lib/book/render";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MIME = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const;

export async function GET(req: NextRequest) {
  // Book exports are a reviewer/admin capability — comment-only volunteers excluded.
  if (!(await hasRole("admin", "reviewer"))) {
    return NextResponse.json(
      { error: "Forbidden: book exports aren't available for your role." },
      { status: 403 },
    );
  }
  // Book exports are heavier than the generic exports — keep them rate limited.
  const rl = checkRateLimit(rateLimitKey(req, "book-export"), 10, 600);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rl.retryAfterSec}s.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  const format = new URL(req.url).searchParams.get("format");
  if (format !== "pdf" && format !== "docx") {
    return NextResponse.json({ error: "Invalid 'format' — use pdf or docx." }, { status: 400 });
  }

  let buf: Buffer;
  try {
    const [config, content] = await Promise.all([getBookConfig(), getBookContent()]);
    const book = compileBook(content, config, { forExport: true });
    buf = format === "pdf" ? await renderBookPdf(book, config) : await renderBookDocx(book, config);
  } catch (e) {
    return NextResponse.json(
      { error: `Book render failed: ${e instanceof Error ? e.message : String(e)}` },
      { status: 500 },
    );
  }

  const filename = `koran-book-${new Date().toISOString().slice(0, 10)}.${format}`;

  await recordAudit({
    actorId: null,
    action: "book_exported",
    objectType: "export",
    metadata: { format, filename },
  });

  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": MIME[format],
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
