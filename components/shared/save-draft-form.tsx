"use client";

import { useState, useTransition } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveTranslationDraft } from "@/lib/actions/import";

interface Props {
  surahNumber: number;
  ayahNumber: number;
  defaultText: string;
  defaultNotes?: string;
  versionLabel?: string;
}

/**
 * The "Reviewer Final Translation" + "Translator Notes" textareas plus
 * the Save Draft button. Saving creates a new translation_versions row
 * with source_type="human_edit".
 */
export function SaveDraftForm({
  surahNumber,
  ayahNumber,
  defaultText,
  defaultNotes = "",
  versionLabel,
}: Props) {
  const [text, setText] = useState(defaultText);
  const [notes, setNotes] = useState(defaultNotes);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<null | "ok" | "error">(null);
  const [message, setMessage] = useState<string>("");

  function onSave() {
    setStatus(null);
    setMessage("");
    startTransition(async () => {
      const result = await saveTranslationDraft({
        surahNumber,
        ayahNumber,
        haitianCreoleText: text,
        translatorNotes: notes || undefined,
        markCurrent: true,
      });
      if (!result.ok) {
        setStatus("error");
        setMessage(result.message);
        return;
      }
      setStatus("ok");
      setMessage(result.message);
    });
  }

  const dirty = text.trim() !== (defaultText ?? "").trim() || notes !== (defaultNotes ?? "");

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-xl border border-line shadow-card">
        <div className="px-4 py-3 border-b border-line">
          <div className="text-[14px] font-semibold text-ink">
            Reviewer Final Translation (Haitian Creole)
          </div>
          <div className="text-[12px] text-muted">
            Your authoritative translation. Saving creates a new version.
          </div>
        </div>
        <div className="p-4">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="min-h-[110px] text-[14px]"
            placeholder="Tape tradiksyon final ou la..."
          />
          <div className="mt-2 flex items-center justify-between text-[11.5px] text-muted">
            <span>
              {dirty
                ? "Unsaved changes — click Save Draft to create a new version."
                : "No changes since the current version."}
            </span>
            {versionLabel && <span>{versionLabel}</span>}
          </div>
        </div>
      </div>

      <div className="bg-card rounded-xl border border-line shadow-card">
        <div className="px-4 py-3 border-b border-line">
          <div className="text-[14px] font-semibold text-ink">Translator Notes</div>
          <div className="text-[12px] text-muted">
            Internal context for reviewers — not exported.
          </div>
        </div>
        <div className="p-4">
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[80px] text-[14px]"
            placeholder="Add any notes for the imam or other reviewers..."
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 bg-card rounded-xl border border-line shadow-card p-3">
        <Button
          variant="outline"
          size="sm"
          disabled={pending || !dirty || text.trim().length === 0}
          onClick={onSave}
        >
          <Save className="h-4 w-4" />
          {pending ? "Saving…" : "Save Draft"}
        </Button>
        <span className="text-[12px] text-muted">
          Surah {surahNumber}:{ayahNumber} · creates a new version (append-only).
        </span>
        {message && (
          <span
            className={
              "ml-auto text-[12px] " +
              (status === "error" ? "text-haiti-red" : "text-approval")
            }
            role="status"
          >
            {message}
          </span>
        )}
      </div>
    </div>
  );
}
