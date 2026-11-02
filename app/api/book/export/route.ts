import { NextRequest, NextResponse } from "next/server";
import { recordAudit } from "@/lib/audit";
import { checkRateLimit, rateLimitKey } from "@/lib/rate-limit";
import { hasRole } from "@/lib/auth/roles";
import { getBookConfig } from "@/lib/book/config";
import { getBookContent } from "@/lib/book/content";
import { compileBook } from "@/lib/book/types";
import { renderBookPdf, renderBookDocx } from "@/lib/book/render";
import { bookScopeFilename, bookScopeKey, parseBookScope } from "@/lib/book/scope";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MIME = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const;

// Vercel refuses a plain response over 4.5 MB, and the whole-book PDF is past
// that; a streamed response has no such limit.
function streamed(buf: Buffer): ReadableStream<Uint8Array> {
  const CHUNK = 256 * 1024;
  let offset = 0;
  return new ReadableStream({
    pull(controller) {
      if (offset >= buf.length) return controller.close();
      controller.enqueue(new Uint8Array(buf.subarray(offset, offset + CHUNK)));
      offset += CHUNK;
    },
  });
}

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

  const params = new URL(req.url).searchParams;
  const format = params.get("format");
  if (format !== "pdf" && format !== "docx") {
    return NextResponse.json({ error: "Invalid 'format' — use pdf or docx." }, { status: 400 });
  }

  // ?scope=surah-36 | juz-2 prints just that part; absent/"full" is the whole book.
  const scope = parseBookScope(params.get("scope"));

  let buf: Buffer;
  try {
    const [config, content] = await Promise.all([getBookConfig(), getBookContent()]);
    const book = compileBook(content, config, { forExport: true, scope });
    if (scope.kind !== "full" && book.stats.ayahsIncluded === 0) {
      return NextResponse.json(
        { error: "Nothing to print yet — no translated verses in this selection for the current content source." },
        { status: 404 },
      );
    }
    buf = format === "pdf" ? await renderBookPdf(book, config) : await renderBookDocx(book, config);
  } catch (e) {
    console.error("[book.export] render failed", { format, scope: bookScopeKey(scope) }, e);
    return NextResponse.json(
      { error: `Book render failed: ${e instanceof Error ? e.message : String(e)}` },
      { status: 500 },
    );
  }

  const filename = bookScopeFilename(scope, new Date().toISOString().slice(0, 10), format);

  await recordAudit({
    actorId: null,
    action: "book_exported",
    objectType: "export",
    metadata: { format, filename, scope: bookScopeKey(scope) },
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
