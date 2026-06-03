"use client";

import { useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, Send, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { bulkImportTranslations, importTranslation } from "@/lib/actions/import";
import type { BulkImportParseMode } from "@/lib/import-parser";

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
  const [approveImport, setApproveImport] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bulkMode, setBulkMode] = useState<BulkImportParseMode | "ai_document">("explicit");
  const [bulkText, setBulkText] = useState("");
  const [bulkResult, setBulkResult] = useState<string | null>(null);
  const [bulkErrors, setBulkErrors] = useState<string[]>([]);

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

  function onBulkSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setBulkResult(null);
    setBulkErrors([]);
    startTransition(async () => {
      const result = await bulkImportTranslations({
        rawText: bulkText,
        defaultSurahNumber: surah,
        mode: bulkMode,
        startAyahNumber: ayah,
        markCurrent,
        approve: approveImport,
      });
      if (!result.ok) {
        setErrorMsg(result.message);
        setBulkErrors(result.errors);
        return;
      }
      setBulkResult(`${result.message} Progress bars will update from the approved ayah count.`);
      setBulkErrors(result.errors);
      router.refresh();
    });
  }

  async function onFileChange(file: File | undefined) {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".xlsx") || lower.endsWith(".docx")) {
      setErrorMsg("For now, export Excel/Word files as CSV, TSV, TXT, or paste the document text for AI mapping.");
      return;
    }
    setBulkText(await file.text());
    setErrorMsg(null);
  }

  return (
    <div className="space-y-6">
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
    <form onSubmit={onBulkSubmit} className="space-y-4 rounded-xl border border-line bg-slate-50/70 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[12px] uppercase tracking-wider text-muted font-semibold inline-flex items-center gap-2">
            <FileText className="h-3.5 w-3.5" /> Bulk Import
          </div>
          <p className="mt-1 text-[12.5px] text-muted">
            Paste CSV/TSV, one ayah per line, or a document excerpt for AI-assisted ayah mapping.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-[12.5px] font-medium text-ink cursor-pointer hover:bg-slate-50">
          <Upload className="h-3.5 w-3.5" />
          Upload text/CSV
          <input
            type="file"
            accept=".csv,.tsv,.txt,.md,text/csv,text/plain"
            className="sr-only"
            onChange={(event) => onFileChange(event.target.files?.[0])}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
            Mapping mode
          </label>
          <select
            value={bulkMode}
            onChange={(event) => setBulkMode(event.target.value as typeof bulkMode)}
            className="h-9 w-full rounded-md border border-line bg-white px-3 text-[12.5px] text-ink focus:outline-none focus:ring-2 focus:ring-ring/40"
          >
            <option value="explicit">CSV/TSV with surah + ayah</option>
            <option value="sequential">One ayah per line from selected ayah</option>
            <option value="ai_document">AI-assisted document mapping</option>
          </select>
        </div>
        <div className="md:col-span-2 flex items-end gap-4 pb-2">
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
            <input
              type="checkbox"
              checked={approveImport}
              onChange={(e) => setApproveImport(e.target.checked)}
              className="h-4 w-4 rounded border-line accent-haiti-blue"
            />
            Mark as imam-approved completed work
          </label>
        </div>
      </div>

      <Textarea
        value={bulkText}
        onChange={(e) => setBulkText(e.target.value)}
        rows={8}
        placeholder={"surah,ayah,translation,notes\n2,1,Alif Lam Mim,\n2,2,Sa se Liv la..."}
        className="text-[13.5px] leading-relaxed font-mono"
      />

      {bulkResult && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12.5px] text-emerald-900">
          {bulkResult}
        </div>
      )}
      {bulkErrors.length > 0 && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900">
          <div className="font-semibold">Rows needing attention</div>
          <ul className="mt-1 list-disc pl-4 space-y-0.5">
            {bulkErrors.map((err) => <li key={err}>{err}</li>)}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending || bulkText.trim().length === 0}>
          <Upload className="h-4 w-4" />
          {pending ? "Importing…" : "Import Mapped Ayahs"}
        </Button>
        <span className="text-[12px] text-muted">
          Approved imports immediately advance completed-ayah progress.
        </span>
      </div>
    </form>
    </div>
  );
}
