"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { importTranslation } from "@/lib/actions/import";

interface Props {
  defaultSurah: number;
  defaultAyah: number;
  maxAyah: number;
}

export function ImportForm({ defaultSurah, defaultAyah, maxAyah }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [surah, setSurah] = useState<number>(defaultSurah);
  const [ayah, setAyah] = useState<number>(defaultAyah);
  const [text, setText] = useState("");
  const [notes, setNotes] = useState("");
  const [markCurrent, setMarkCurrent] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function navigateToSelection(nextSurah: number, nextAyah: number) {
    const sp = new URLSearchParams(params?.toString() ?? "");
    sp.set("surah", String(nextSurah));
    sp.set("ayah", String(nextAyah));
    sp.delete("ok");
    sp.delete("v");
    router.replace(`/import?${sp.toString()}`);
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    startTransition(async () => {
      const result = await importTranslation({
        surahNumber: surah,
        ayahNumber: ayah,
        haitianCreoleText: text,
        translatorNotes: notes || undefined,
        markCurrent,
      });
      if (!result.ok) {
        setErrorMsg(result.message);
        return;
      }
      const sp = new URLSearchParams();
      sp.set("surah", String(surah));
      sp.set("ayah", String(ayah));
      sp.set("ok", "1");
      sp.set("v", String(result.versionNumber ?? ""));
      router.replace(`/import?${sp.toString()}`);
      setText("");
      setNotes("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
            Surah (1–114)
          </label>
          <Input
            type="number"
            min={1}
            max={114}
            value={surah}
            onChange={(e) => {
              const n = Math.max(1, Math.min(114, Number(e.target.value) || 1));
              setSurah(n);
            }}
            onBlur={() => navigateToSelection(surah, ayah)}
            required
          />
        </div>
        <div>
          <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
            Ayah (1–{maxAyah})
          </label>
          <Input
            type="number"
            min={1}
            max={maxAyah}
            value={ayah}
            onChange={(e) => {
              const n = Math.max(1, Number(e.target.value) || 1);
              setAyah(n);
            }}
            onBlur={() => navigateToSelection(surah, ayah)}
            required
          />
        </div>
        <div className="md:col-span-2 flex items-end pb-1">
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              checked={markCurrent}
              onChange={(e) => setMarkCurrent(e.target.checked)}
              className="h-4 w-4 rounded border-line accent-haiti-blue"
            />
            Make this the current translation
          </label>
        </div>
      </div>

      <div>
        <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
          Haitian Creole translation
        </label>
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          placeholder="Ekri tradiksyon kreyòl la la a..."
          className="text-[14.5px] leading-relaxed"
          required
        />
        <div className="text-[11.5px] text-muted mt-1">
          {text.length} characters
        </div>
      </div>

      <div>
        <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
          Translator notes (optional)
        </label>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Tafsir reference, word choice rationale, alternative renderings..."
          className="text-[13px]"
        />
      </div>

      {errorMsg && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-haiti-red">
          {errorMsg}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending || text.trim().length === 0}>
          <Send className="h-4 w-4" />
          {pending ? "Saving…" : "Save Import"}
        </Button>
        <span className="text-[12px] text-muted">
          A new version row will be created — nothing is overwritten.
        </span>
      </div>
    </form>
  );
}
