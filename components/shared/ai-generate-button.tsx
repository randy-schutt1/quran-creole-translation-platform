"use client";

import { useState, useTransition } from "react";
import { Sparkles, Check, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestAIDraft } from "@/lib/actions/ai";

export function AIGenerateButton({
  defaultSurah = 1,
  defaultAyah = 1,
}: {
  defaultSurah?: number;
  defaultAyah?: number;
}) {
  const [pending, startTransition] = useTransition();
  const [surah, setSurah] = useState(defaultSurah);
  const [ayah, setAyah] = useState(defaultAyah);
  const [result, setResult] = useState<
    | { ok: true; message: string; suggestedText: string }
    | { ok: false; message: string }
    | null
  >(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    startTransition(async () => {
      const r = await requestAIDraft({ surahNumber: surah, ayahNumber: ayah });
      if (r.ok) {
        setResult({ ok: true, message: r.message, suggestedText: r.suggestedText ?? "" });
      } else {
        setResult({ ok: false, message: r.message });
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
            Surah
          </label>
          <Input
            type="number"
            min={1}
            max={114}
            value={surah}
            onChange={(e) => setSurah(Math.max(1, Math.min(114, Number(e.target.value) || 1)))}
            required
          />
        </div>
        <div>
          <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
            Ayah
          </label>
          <Input
            type="number"
            min={1}
            value={ayah}
            onChange={(e) => setAyah(Math.max(1, Number(e.target.value) || 1))}
            required
          />
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Generating…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Generate
              </>
            )}
          </Button>
        </div>
      </div>

      {result?.ok && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-[13px]">
          <div className="flex items-center gap-2 text-emerald-900 font-semibold text-[12px] mb-1">
            <Check className="h-3.5 w-3.5" /> {result.message}
          </div>
          <div className="text-ink leading-relaxed whitespace-pre-wrap">{result.suggestedText}</div>
        </div>
      )}
      {result && !result.ok && (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-[12.5px] text-haiti-red flex items-start gap-2">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{result.message}</span>
        </div>
      )}
    </form>
  );
}
