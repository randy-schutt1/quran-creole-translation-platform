"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, RefreshCw, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveTranslationDraft } from "@/lib/actions/import";
import { requestAIDraft } from "@/lib/actions/ai";

interface Props {
  surahNumber: number;
  ayahNumber: number;
  latestAIText: string;
  latestAIVersionNumber: number | null;
  currentText: string | null;
}

export function AIInspector({
  surahNumber,
  ayahNumber,
  latestAIText,
  latestAIVersionNumber,
  currentText,
}: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState(latestAIText || currentText || "");
  const [savePending, startSave] = useTransition();
  const [regenPending, startRegen] = useTransition();
  const [status, setStatus] = useState<null | "ok" | "error">(null);
  const [message, setMessage] = useState<string>("");

  function saveAsHumanEdit() {
    setStatus(null);
    setMessage("");
    startSave(async () => {
      const r = await saveTranslationDraft({
        surahNumber,
        ayahNumber,
        haitianCreoleText: draft,
        markCurrent: true,
      });
      if (!r.ok) {
        setStatus("error");
        setMessage(r.message);
        return;
      }
      setStatus("ok");
      setMessage(r.message);
      router.refresh();
    });
  }

  function regenerate() {
    setStatus(null);
    setMessage("");
    startRegen(async () => {
      const r = await requestAIDraft({ surahNumber, ayahNumber });
      if (!r.ok) {
        setStatus("error");
        setMessage(r.message);
        return;
      }
      setStatus("ok");
      setMessage(r.message);
      if (r.suggestedText) setDraft(r.suggestedText);
      router.refresh();
    });
  }

  const pending = savePending || regenPending;

  return (
    <>
      <div>
        <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
          AI Draft (Haitian Creole) — editable
        </label>
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="text-[14px] min-h-[120px]"
          placeholder={latestAIText ? "" : "No AI draft yet — click Regenerate to create one."}
        />
        <div className="mt-1.5 text-[11.5px] text-muted">
          Latest AI version: {latestAIVersionNumber ? `v${latestAIVersionNumber}` : "—"} ·
          Current text: {currentText ? "set" : "none"}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 flex-wrap">
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={saveAsHumanEdit}
          disabled={pending || draft.trim().length === 0}
        >
          <Save className="h-3.5 w-3.5" />
          {savePending ? "Saving…" : "Save Edited Draft"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          type="button"
          onClick={regenerate}
          disabled={pending}
        >
          {regenPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          {regenPending ? "Regenerating…" : "Regenerate this Ayah"}
        </Button>
        {latestAIVersionNumber && (
          <span className="ml-auto inline-flex items-center gap-1 text-[11.5px] text-muted">
            <Sparkles className="h-3 w-3 text-purple-accent" /> draft v{latestAIVersionNumber}
          </span>
        )}
      </div>

      {message && (
        <div
          className={
            "mt-3 rounded-md border px-3 py-2 text-[12.5px] " +
            (status === "error"
              ? "border-red-200 bg-red-50 text-haiti-red"
              : "border-emerald-200 bg-emerald-50 text-approval-ink")
          }
          role="status"
        >
          {message}
        </div>
      )}
    </>
  );
}
