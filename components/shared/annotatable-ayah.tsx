"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SquarePen, MessageSquarePlus, Check, RotateCcw, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatusBadge, type Status } from "@/components/shared/status-badge";
import { useT } from "@/components/i18n/i18n-provider";
import { segmentText, type HighlightRange } from "@/lib/annotations/highlight";
import {
  createAnnotation,
  resolveAnnotation,
  deleteAnnotation,
} from "@/lib/actions/annotations";
import type {
  AyahAnnotation,
  AnnotationColor,
  AnnotationTarget,
} from "@/lib/db/annotations";

const COLORS: AnnotationColor[] = ["yellow", "pink", "blue", "green", "red"];

// Full literal class strings (Tailwind can't see interpolated names).
const HL_CLASS: Record<AnnotationColor, string> = {
  yellow: "bg-yellow-200/80",
  pink: "bg-pink-200/80",
  blue: "bg-sky-200/80",
  green: "bg-green-200/80",
  red: "bg-red-200/80",
};
const DOT_CLASS: Record<AnnotationColor, string> = {
  yellow: "bg-yellow-400",
  pink: "bg-pink-400",
  blue: "bg-sky-400",
  green: "bg-green-500",
  red: "bg-red-500",
};
const RING_CLASS: Record<AnnotationColor, string> = {
  yellow: "ring-yellow-500",
  pink: "ring-pink-500",
  blue: "ring-sky-500",
  green: "ring-green-600",
  red: "ring-red-600",
};

/** Character offset of (node, offset) within `container`, walking text nodes. */
function offsetWithin(container: Node, node: Node, offset: number): number | null {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  let total = 0;
  let n: Node | null = walker.nextNode();
  while (n) {
    if (n === node) return total + offset;
    total += n.textContent?.length ?? 0;
    n = walker.nextNode();
  }
  // Selection endpoint may be an element node (e.g. end of a <mark>); fall back
  // to counting all text before it.
  if (node.nodeType !== Node.TEXT_NODE) {
    const range = document.createRange();
    range.selectNodeContents(container);
    try {
      range.setEnd(node, offset);
      return range.toString().length;
    } catch {
      return null;
    }
  }
  return null;
}

interface PendingSelection {
  target: AnnotationTarget;
  start: number;
  end: number;
  text: string;
  x: number;
  y: number;
}

interface ComposerState {
  target: AnnotationTarget;
  start: number | null;
  end: number | null;
  text: string | null;
  color: AnnotationColor | null;
}

function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  if (!Number.isFinite(diff)) return "";
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

/** Ranges for one target whose stored quote still matches the live text. */
function rangesFor(
  text: string,
  annotations: AyahAnnotation[],
  target: AnnotationTarget,
): HighlightRange[] {
  const out: HighlightRange[] = [];
  for (const a of annotations) {
    if (a.target !== target) continue;
    if (a.startOffset == null || a.endOffset == null || !a.color) continue;
    if (a.endOffset > text.length || a.startOffset < 0) continue;
    // Guard against drift: only render inline if the quote still matches.
    if (a.selectedText && text.slice(a.startOffset, a.endOffset) !== a.selectedText) continue;
    out.push({ id: a.id, start: a.startOffset, end: a.endOffset, color: a.color });
  }
  return out;
}

export function AnnotatableAyah({
  surahNumber,
  ayahNumber,
  arabic,
  creole,
  showArabic,
  showCreole,
  size,
  status,
  english,
  french,
  showEnglish,
  showFrench,
  annotations,
  canModerate,
}: {
  surahNumber: number;
  ayahNumber: number;
  arabic: string;
  creole: string;
  showArabic: boolean;
  showCreole: boolean;
  size: "normal" | "large";
  status: Status;
  english: string;
  french: string;
  showEnglish: boolean;
  showFrench: boolean;
  annotations: AyahAnnotation[];
  canModerate: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const arabicRef = useRef<HTMLParagraphElement>(null);
  const creoleRef = useRef<HTMLParagraphElement>(null);
  const [sel, setSel] = useState<PendingSelection | null>(null);
  const [composer, setComposer] = useState<ComposerState | null>(null);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const pendingCreole = !creole || !creole.trim();

  const captureSelection = useCallback(
    (target: AnnotationTarget, container: HTMLElement | null, source: string) => {
      if (!container) return;
      const s = window.getSelection();
      if (!s || s.rangeCount === 0 || s.isCollapsed) {
        setSel(null);
        return;
      }
      const range = s.getRangeAt(0);
      if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) {
        return;
      }
      const a = offsetWithin(container, range.startContainer, range.startOffset);
      const b = offsetWithin(container, range.endContainer, range.endOffset);
      if (a == null || b == null || a === b) {
        setSel(null);
        return;
      }
      const start = Math.min(a, b);
      const end = Math.max(a, b);
      const text = source.slice(start, end).trim();
      if (!text) {
        setSel(null);
        return;
      }
      const rect = range.getBoundingClientRect();
      setSel({
        target,
        start,
        end,
        text: source.slice(start, end),
        x: rect.left + rect.width / 2,
        y: rect.top,
      });
    },
    [],
  );

  // Dismiss the floating toolbar when clicking away (but not on it).
  useEffect(() => {
    if (!sel) return;
    function onDown(e: MouseEvent) {
      const el = e.target as HTMLElement;
      if (el.closest("[data-annot-toolbar]")) return;
      setSel(null);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [sel]);

  function openHighlightComposer(color: AnnotationColor) {
    if (!sel) return;
    setComposer({ target: sel.target, start: sel.start, end: sel.end, text: sel.text, color });
    setComment("");
    setError(null);
    setSel(null);
    window.getSelection()?.removeAllRanges();
  }

  function openAyahComposer() {
    setComposer({ target: "creole", start: null, end: null, text: null, color: null });
    setComment("");
    setError(null);
  }

  function submit() {
    if (!composer) return;
    const hasRange = composer.start != null && composer.end != null;
    if (!hasRange && !comment.trim()) {
      setError("Type a comment first.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const r = await createAnnotation({
        surahNumber,
        ayahNumber,
        target: composer.target,
        startOffset: composer.start,
        endOffset: composer.end,
        selectedText: composer.text,
        color: composer.color,
        comment: comment.trim() || null,
      });
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setComposer(null);
      setComment("");
      router.refresh();
    });
  }

  function onResolve(id: string, resolved: boolean) {
    startTransition(async () => {
      const r = await resolveAnnotation(id, resolved);
      if (r.ok) router.refresh();
      else setError(r.message);
    });
  }

  function onDelete(id: string) {
    if (typeof window !== "undefined" && !window.confirm("Delete this comment?")) return;
    startTransition(async () => {
      const r = await deleteAnnotation(id);
      if (r.ok) router.refresh();
      else setError(r.message);
    });
  }

  function renderText(
    text: string,
    target: AnnotationTarget,
    className: string,
    dir?: "rtl",
    lang?: string,
  ) {
    const ranges = rangesFor(text, annotations, target);
    const segs = segmentText(text, ranges);
    const ref = target === "arabic" ? arabicRef : creoleRef;
    return (
      <p
        ref={ref}
        dir={dir}
        lang={lang}
        className={cn(className, "cursor-text selection:bg-haiti-blue/20")}
        onMouseUp={() => captureSelection(target, ref.current, text)}
      >
        {segs.length === 0
          ? text
          : segs.map((seg, i) =>
              seg.color ? (
                <mark
                  key={i}
                  className={cn(
                    HL_CLASS[seg.color as AnnotationColor],
                    "rounded-[2px] px-[1px] text-ink cursor-pointer",
                    seg.ids.includes(highlightedId ?? "") && "ring-2 ring-offset-1",
                    seg.ids.includes(highlightedId ?? "") &&
                      RING_CLASS[seg.color as AnnotationColor],
                  )}
                  onClick={() => setHighlightedId(seg.ids[seg.ids.length - 1] ?? null)}
                >
                  {seg.text}
                </mark>
              ) : (
                <span key={i}>{seg.text}</span>
              ),
            )}
      </p>
    );
  }

  const openCount = annotations.filter((a) => a.status === "open").length;

  return (
    <div className="group scroll-mt-20 px-5 py-4 sm:px-6" id={`ayah-${surahNumber}-${ayahNumber}`}>
      {/* Header row */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="inline-grid h-7 min-w-7 place-items-center rounded-full bg-gold-soft px-2 text-[12px] font-semibold text-gold-ink ring-1 ring-amber-200">
          {surahNumber}:{ayahNumber}
        </span>
        <span className="flex items-center gap-2">
          {openCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-haiti-blue/10 px-2 py-0.5 text-[11px] font-medium text-haiti-blue">
              <MessageSquarePlus className="h-3.5 w-3.5" /> {openCount}
            </span>
          ) : null}
          {canModerate ? (
            <Link
              href={`/surahs/${surahNumber}?ayah=${ayahNumber}&from=read`}
              className="hidden items-center gap-1 text-[11px] font-medium text-muted hover:text-haiti-blue group-hover:inline-flex"
              title={`Review ${surahNumber}:${ayahNumber}`}
            >
              <SquarePen className="h-3.5 w-3.5" /> {t("reader.review")}
            </Link>
          ) : null}
          <StatusBadge status={status} />
        </span>
      </div>

      {/* Arabic */}
      {showArabic
        ? renderText(
            arabic,
            "arabic",
            cn("arabic text-right leading-[2.1] text-ink", size === "large" ? "text-[32px]" : "text-[26px]"),
            "rtl",
            "ar",
          )
        : null}

      {/* Creole translation */}
      {showCreole ? (
        pendingCreole ? (
          <p className={cn("italic text-muted", showArabic && "mt-2")}>{t("reader.pending")}</p>
        ) : (
          renderText(
            creole,
            "creole",
            cn("text-ink leading-relaxed", showArabic && "mt-2", size === "large" ? "text-[18px]" : "text-[15.5px]"),
          )
        )
      ) : null}

      {/* Reference translations (read-only) */}
      {showEnglish && english ? (
        <div className="mt-2.5 border-l-2 border-emerald-500/30 pl-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700/70">
            English · réf. (Saheeh Int’l)
          </div>
          <p lang="en" className={cn("mt-0.5 italic text-muted leading-relaxed", size === "large" ? "text-[16px]" : "text-[14px]")}>
            {english}
          </p>
        </div>
      ) : null}
      {showFrench && french ? (
        <div className="mt-2.5 border-l-2 border-haiti-blue/30 pl-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-haiti-blue/70">
            Français · réf. (Hamidullah)
          </div>
          <p lang="fr" className={cn("mt-0.5 italic text-muted leading-relaxed", size === "large" ? "text-[16px]" : "text-[14px]")}>
            {french}
          </p>
        </div>
      ) : null}

      {/* Add-comment affordance */}
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={openAyahComposer}
          className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-2.5 py-1 text-[12px] font-medium text-haiti-blue hover:bg-blue-50 hover:border-blue-200 transition-colors"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" /> {t("annot.comment")}
        </button>
        <span className="text-[11px] text-muted">{t("annot.selectHint")}</span>
      </div>

      {/* Composer */}
      {composer ? (
        <div className="mt-3 rounded-lg border border-line bg-slate-50/70 p-3">
          {composer.text ? (
            <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px]">
              <span className="text-muted">{t("annot.highlighting")}:</span>
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-ink",
                  composer.color ? HL_CLASS[composer.color] : "bg-yellow-200/80",
                )}
              >
                “{composer.text.length > 80 ? composer.text.slice(0, 80) + "…" : composer.text}”
              </span>
              <span className="inline-flex items-center gap-1">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={c}
                    onClick={() => setComposer((s) => (s ? { ...s, color: c } : s))}
                    className={cn(
                      "h-4 w-4 rounded-full ring-1 ring-black/10 transition-transform hover:scale-110",
                      DOT_CLASS[c],
                      composer.color === c && "ring-2 ring-offset-1",
                      composer.color === c && RING_CLASS[c],
                    )}
                  />
                ))}
              </span>
            </div>
          ) : null}
          <textarea
            autoFocus
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder={composer.text ? t("annot.commentOnPhrase") : t("annot.commentOnAyah")}
            className="w-full rounded-md border border-line bg-white px-3 py-2 text-[13px] focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
          {error ? <p className="mt-1 text-[12px] text-haiti-red">{error}</p> : null}
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => { setComposer(null); setError(null); }}
              className="rounded-md px-3 py-1.5 text-[12.5px] font-medium text-muted hover:text-ink"
            >
              {t("common.cancel") || "Cancel"}
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={pending}
              className="rounded-md bg-haiti-blue px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-haiti-navy disabled:opacity-60"
            >
              {pending ? "…" : t("annot.save")}
            </button>
          </div>
        </div>
      ) : null}

      {/* Existing comments */}
      {annotations.length > 0 ? (
        <ul className="mt-3 space-y-2 border-t border-line/60 pt-3">
          {annotations.map((a) => (
            <li
              key={a.id}
              className={cn(
                "rounded-lg border p-2.5 text-[13px]",
                a.status === "resolved" ? "border-line/60 bg-slate-50/50 opacity-70" : "border-line bg-white",
                highlightedId === a.id && "ring-2 ring-haiti-blue/40",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  {a.selectedText ? (
                    <button
                      type="button"
                      onClick={() => setHighlightedId(a.id)}
                      className={cn(
                        "mb-1 inline-block rounded px-1 py-0.5 text-left text-[12px] italic text-ink/90",
                        a.color ? HL_CLASS[a.color] : "bg-yellow-200/80",
                      )}
                    >
                      “{a.selectedText}”
                    </button>
                  ) : null}
                  {a.comment ? <p className="text-ink/90 whitespace-pre-wrap">{a.comment}</p> : null}
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                    {a.color ? <span className={cn("h-2.5 w-2.5 rounded-full", DOT_CLASS[a.color])} /> : null}
                    <span className="font-medium text-ink/70">{a.authorLabel || "Anonymous"}</span>
                    <span>· {timeAgo(a.createdAt)}</span>
                    {a.status === "resolved" ? (
                      <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 font-medium text-emerald-700">
                        {t("annot.resolved")}
                      </span>
                    ) : null}
                  </div>
                </div>
                {canModerate ? (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      title={a.status === "resolved" ? t("annot.reopen") : t("annot.resolve")}
                      onClick={() => onResolve(a.id, a.status !== "resolved")}
                      disabled={pending}
                      className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-slate-100 hover:text-emerald-700"
                    >
                      {a.status === "resolved" ? <RotateCcw className="h-3.5 w-3.5" /> : <Check className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      title="Delete"
                      onClick={() => onDelete(a.id)}
                      disabled={pending}
                      className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-red-50 hover:text-haiti-red"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {/* Floating selection toolbar */}
      {sel ? (
        <div
          data-annot-toolbar
          style={{ position: "fixed", left: sel.x, top: sel.y - 46, transform: "translateX(-50%)", zIndex: 50 }}
          className="flex items-center gap-1.5 rounded-full border border-line bg-white px-2 py-1.5 shadow-lg"
        >
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`${t("annot.highlight")} ${c}`}
              onClick={() => openHighlightComposer(c)}
              className={cn("h-5 w-5 rounded-full ring-1 ring-black/10 transition-transform hover:scale-110", DOT_CLASS[c])}
            />
          ))}
          <span className="mx-0.5 h-4 w-px bg-line" />
          <button
            type="button"
            onClick={() => sel && openHighlightComposer("yellow")}
            className="inline-flex items-center gap-1 rounded-full px-1.5 text-[11px] font-medium text-haiti-blue hover:bg-blue-50"
            title={t("annot.comment")}
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
