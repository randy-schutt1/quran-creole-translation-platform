"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  RefreshCw,
  Check,
  Pencil,
  Save,
  AlertCircle,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { requestAIDraft, promoteAIDraftToReview } from "@/lib/actions/ai";
import { saveTranslationDraft } from "@/lib/actions/import";
import {
  ReferenceToggles,
  useReference,
} from "@/components/shared/reference-provider";

interface Props {
  surahNumber: number;
  ayahNumber: number;
  arabic: string;
  /** French reference (Hamidullah) for this ayah, or null if absent. */
  frenchReference?: string | null;
  /** English reference (Saheeh International) for this ayah, or null if absent. */
  englishReference?: string | null;
  status: string;
  latestAIText: string | null;
  currentText: string | null;
  /** source_type of the current version (human_edit, ai_generated, …), or null if none. */
  currentSourceType: string | null;
  currentNotes: string | null;
  aiEnabled: boolean;
  defaultModel: string;
  /** When false (read-only viewers), all edit/AI/approve controls are hidden. */
  canWrite?: boolean;
}

/**
 * Single-ayah workbench. The flow is intentionally linear so the imam
 * never has to choose between competing controls:
 *
 *   1) Generate (or Retry if a draft already exists)
 *   2) Once a draft is on screen: Accept (sets as current, in_review) or Edit
 *   3) Edit pre-fills the textarea; Save creates a new human_edit version
 *   4) Translator notes are saved with the draft (no separate button)
 */
export function AyahWorkbench({
  surahNumber,
  ayahNumber,
  arabic,
  frenchReference,
  englishReference,
  status,
  latestAIText,
  currentText,
  currentSourceType,
  currentNotes,
  aiEnabled,
  defaultModel,
  canWrite = true,
}: Props) {
  const router = useRouter();
  const { shown } = useReference();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"generate" | "retry" | "accept" | "save" | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const [editing, setEditing] = useState(false);
  const initialText = currentText || latestAIText || "";
  const [editText, setEditText] = useState(initialText);
  const [notes, setNotes] = useState(currentNotes ?? "");

  const hasDraft = Boolean(latestAIText) || Boolean(currentText);
  const displayText = currentText || latestAIText || "";

  function clearMessage() {
    setMessage(null);
  }

  function runGenerate(kind: "generate" | "retry") {
    clearMessage();
    setBusy(kind);
    startTransition(async () => {
      const r = await requestAIDraft({
        surahNumber,
        ayahNumber,
        model: defaultModel || undefined,
      });
      setBusy(null);
      if (!r.ok) {
        setMessage({ tone: "err", text: r.message });
        return;
      }
      // Success: let the UI state (new draft appearing, status badge,
      // progress bar) speak for itself. No verbose system message.
      router.refresh();
    });
  }

  function runAccept() {
    clearMessage();
    setBusy("accept");
    startTransition(async () => {
      // `approve: true` makes the workspace's Accept button a single-click
      // approval — promotes the AI draft to current AND moves the segment
      // to status `approved`, which is what advances the surah progress
      // bar. The qualified reviewer (the imam) IS the approval authority,
      // so the extra round-trip through /review-queue is bureaucratic.
      const r = await promoteAIDraftToReview({
        surahNumber,
        ayahNumber,
        approve: true,
      });
      setBusy(null);
      if (!r.ok) {
        setMessage({ tone: "err", text: r.message });
        return;
      }
      // Success: let the UI state (new draft appearing, status badge,
      // progress bar) speak for itself. No verbose system message.
      router.refresh();
    });
  }

  function openEdit() {
    clearMessage();
    setEditText(initialText);
    setNotes(currentNotes ?? "");
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setEditText(initialText);
    setNotes(currentNotes ?? "");
  }

  function runSaveEdit() {
    clearMessage();
    const trimmed = editText.trim();
    if (!trimmed) {
      setMessage({ tone: "err", text: "Translation cannot be empty." });
      return;
    }
    setBusy("save");
    startTransition(async () => {
      const r = await saveTranslationDraft({
        surahNumber,
        ayahNumber,
        haitianCreoleText: trimmed,
        translatorNotes: notes.trim() || undefined,
        markCurrent: true,
        // Workspace edits also count as the imam's approval — same logic
        // as the Accept & Approve button.
        approve: true,
      });
      setBusy(null);
      if (!r.ok) {
        setMessage({ tone: "err", text: r.message });
        return;
      }
      setEditing(false);
      // Success — let the UI reflect the new state silently.
      router.refresh();
    });
  }

  function openBlankEdit() {
    // "Write manually" path — open the editor with a clean slate so the
    // imam can type a translation without going through AI first.
    clearMessage();
    setEditText("");
    setNotes(currentNotes ?? "");
    setEditing(true);
  }

  return (
    <div className="space-y-5">
      {!canWrite && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-[12.5px] text-amber-800 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Read-only access — you can review and add discussion-note comments, but
          not change translations.
        </div>
      )}
      {/* Arabic source */}
      <div className="rounded-xl border border-line bg-white shadow-card">
        <div className="bg-haiti-navy rounded-t-xl px-5 py-3 text-white flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-white/65">Arabic Source</div>
            <h2 className="text-[16px] font-semibold mt-0.5">
              Ayah {surahNumber}:{ayahNumber} · {status.replace(/_/g, " ")}
            </h2>
          </div>
          {frenchReference || englishReference ? <ReferenceToggles /> : null}
        </div>
        <div className="py-9 px-6 text-center">
          <div className="arabic text-[34px] leading-[2.15] text-ink" lang="ar">
            {arabic}
          </div>
        </div>
        {shown.en && englishReference ? (
          <div className="border-t border-line bg-emerald-50/50 px-6 py-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700/70">
              English reference · Saheeh International
            </div>
            <p lang="en" className="mt-1 text-[15px] italic leading-relaxed text-ink/80">
              {englishReference}
            </p>
          </div>
        ) : null}
        {shown.fr && frenchReference ? (
          <div className="border-t border-line bg-blue-50/40 px-6 py-4">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-haiti-blue/70">
              Référence française · Hamidullah
            </div>
            <p lang="fr" className="mt-1 text-[15px] italic leading-relaxed text-ink/80">
              {frenchReference}
            </p>
          </div>
        ) : null}
      </div>

      {/* Translation panel */}
      <div className="rounded-xl border border-line bg-white shadow-card">
        <div className="px-5 py-3 border-b border-line flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold inline-flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-purple-accent" />
            Haitian Creole Translation
          </h3>
          {hasDraft && !editing && (
            <span className="text-[11px] text-muted">
              {currentText ? "Current translation" : "Latest AI draft"}
            </span>
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* No-draft, read-only: nothing to act on. */}
          {!hasDraft && !editing && !canWrite && (
            <div className="rounded-lg border border-dashed border-line bg-slate-50/60 p-6 text-center">
              <p className="text-[13.5px] text-muted">No translation yet for this ayah.</p>
            </div>
          )}

          {/* No-draft state: two paths — let AI start it, or write it yourself. */}
          {!hasDraft && !editing && canWrite && (
            <div className="rounded-lg border border-dashed border-line bg-slate-50/60 p-6 text-center">
              <p className="text-[13.5px] text-muted mb-4">
                No translation yet. Start with an AI draft, or write your own.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  size="default"
                  onClick={() => runGenerate("generate")}
                  disabled={pending || !aiEnabled}
                  title={aiEnabled ? undefined : "No AI provider key configured"}
                >
                  {busy === "generate" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Generating…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" /> Generate with AI
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="default"
                  onClick={openBlankEdit}
                  disabled={pending}
                >
                  <Pencil className="h-4 w-4" /> Write manually
                </Button>
              </div>
              {!aiEnabled && (
                <div className="mt-3 text-[11.5px] text-muted inline-flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5" />
                  AI provider key not configured — write manually or ask admin.
                </div>
              )}
            </div>
          )}

          {/* Read mode: draft visible */}
          {hasDraft && !editing && (
            <>
              <div className="rounded-lg border border-line bg-slate-50/60 px-4 py-3">
                <p className="text-[15px] leading-relaxed text-ink whitespace-pre-wrap">
                  {displayText}
                </p>
              </div>

              {canWrite && (
              <div className="flex flex-wrap items-center gap-2">
                {/* Accept — only when an AI draft exists, it isn't already
                    current, AND the current version (if any) is itself an AI
                    draft. Once the imam's edit (human_edit / import / restore)
                    is current, this button must NOT render: it promotes the
                    LATEST AI DRAFT, not the text on screen — showing it here
                    is what made "Accept & Approve" revert the imam's change
                    back to the original AI verse. The server action has the
                    same guard. */}
                {latestAIText &&
                  currentText !== latestAIText &&
                  (!currentSourceType || currentSourceType === "ai_generated") && (
                  <Button onClick={runAccept} disabled={pending}>
                    {busy === "accept" ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Approving…
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4" /> Accept &amp; Approve
                      </>
                    )}
                  </Button>
                )}
                <Button variant="outline" onClick={openEdit} disabled={pending}>
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
                <Button
                  variant="outline"
                  onClick={() => runGenerate("retry")}
                  disabled={pending || !aiEnabled}
                  title={aiEnabled ? undefined : "No AI provider key configured"}
                >
                  {busy === "retry" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Retrying…
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" /> Retry
                    </>
                  )}
                </Button>
              </div>
              )}
            </>
          )}

          {/* Edit mode */}
          {editing && (
            <>
              <div>
                <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                  Haitian Creole translation
                </label>
                <Textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="min-h-[140px] text-[14px]"
                  autoFocus
                />
                <div className="text-[11.5px] text-muted mt-1">
                  Saving creates a new version. Earlier versions stay in history.
                </div>
              </div>
              <div>
                <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                  Translator notes <span className="text-muted/60 normal-case font-normal">(optional)</span>
                </label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="min-h-[80px] text-[13.5px]"
                  placeholder="Tafsir reference, word-choice rationale, etc."
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={runSaveEdit} disabled={pending}>
                  {busy === "save" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Saving…
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" /> Save &amp; Approve
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={cancelEdit} disabled={pending}>
                  <X className="h-4 w-4" /> Cancel
                </Button>
              </div>
            </>
          )}

          {/* Errors only — success state is reflected by the UI itself. */}
          {message && message.tone === "err" && (
            <div className="rounded-md px-3 py-2 text-[12.5px] flex items-start gap-2 bg-red-50 border border-red-200 text-haiti-red">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{message.text}</span>
            </div>
          )}
        </div>
      </div>

      {/* Notes in read mode (visible when there are saved notes) */}
      {!editing && currentNotes && currentNotes.trim().length > 0 && (
        <div className="rounded-xl border border-line bg-slate-50/40 px-5 py-4">
          <div className="text-[11px] uppercase tracking-wider text-muted font-medium">
            Translator Notes
          </div>
          <p className="mt-1.5 text-[13px] text-ink/85 leading-relaxed whitespace-pre-wrap">
            {currentNotes}
          </p>
        </div>
      )}
    </div>
  );
}
