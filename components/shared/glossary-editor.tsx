"use client";

import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  addGlossaryTerm,
  updateGlossaryTerm,
  type GlossaryCategoryKey,
  type GlossaryStatusKey,
  type GlossaryTermInput,
} from "@/lib/actions/glossary";

const CATEGORIES: { value: GlossaryCategoryKey; label: string }[] = [
  { value: "names_of_allah", label: "Names of Allah" },
  { value: "core_beliefs", label: "Theology / Core Beliefs" },
  { value: "key_concepts", label: "Key Concepts" },
  { value: "worship", label: "Worship" },
  { value: "people_and_prophets", label: "People & Prophets" },
  { value: "afterlife", label: "Eschatology" },
  { value: "legal_terms", label: "Ethics / Legal" },
  { value: "other", label: "Other" },
];

const STATUSES: { value: GlossaryStatusKey; label: string }[] = [
  { value: "pending_review", label: "Pending Review" },
  { value: "approved", label: "Approved" },
  { value: "needs_update", label: "Needs Discussion" },
  { value: "deprecated", label: "Deprecated" },
  { value: "hidden", label: "Hidden" },
];

interface Props {
  /** If provided, this becomes an Edit form for the given term id. */
  termId?: string;
  initial?: Partial<GlossaryTermInput>;
  buttonLabel?: string;
  buttonVariant?: "primary" | "outline";
  buttonSize?: "sm" | "default";
}

export function GlossaryEditor({
  termId,
  initial,
  buttonLabel,
  buttonVariant = "primary",
  buttonSize = "sm",
}: Props) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [arabic, setArabic] = useState(initial?.arabicTerm ?? "");
  const [translit, setTranslit] = useState(initial?.transliteration ?? "");
  const [creole, setCreole] = useState(initial?.haitianCreoleStandard ?? "");
  const [category, setCategory] = useState<GlossaryCategoryKey>(initial?.category ?? "other");
  const [status, setStatus] = useState<GlossaryStatusKey>(initial?.status ?? "pending_review");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function reset() {
    if (termId) return; // keep edit values
    setArabic("");
    setTranslit("");
    setCreole("");
    setCategory("other");
    setStatus("pending_review");
    setNotes("");
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const payload: GlossaryTermInput = {
      arabicTerm: arabic,
      transliteration: translit || undefined,
      haitianCreoleStandard: creole,
      category,
      status,
      notes: notes || undefined,
    };
    startTransition(async () => {
      const result = termId
        ? await updateGlossaryTerm(termId, payload)
        : await addGlossaryTerm(payload);
      if (!result.ok) {
        setErrorMsg(result.message);
        return;
      }
      setOpen(false);
      reset();
    });
  }

  const triggerLabel = buttonLabel ?? (termId ? "Edit" : "Add Term");

  return (
    <>
      <Button
        size={buttonSize}
        variant={buttonVariant === "outline" ? "outline" : undefined}
        onClick={() => setOpen(true)}
        type="button"
      >
        {!termId && <Plus className="h-3.5 w-3.5" />}
        {triggerLabel}
      </Button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-xl border border-line"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-line">
              <div className="text-[15px] font-semibold text-ink">
                {termId ? "Edit Glossary Term" : "Add Glossary Term"}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-muted hover:text-ink"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={onSubmit} className="px-5 py-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                    Arabic Term <span className="text-haiti-red">*</span>
                  </label>
                  <Input
                    value={arabic}
                    onChange={(e) => setArabic(e.target.value)}
                    className="arabic text-[18px]"
                    lang="ar"
                    dir="rtl"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                    Transliteration
                  </label>
                  <Input
                    value={translit}
                    onChange={(e) => setTranslit(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                  Haitian Creole standard <span className="text-haiti-red">*</span>
                </label>
                <Input
                  value={creole}
                  onChange={(e) => setCreole(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                    Category
                  </label>
                  <select
                    className="w-full h-9 rounded-md border border-line bg-white px-2 text-[13px]"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as GlossaryCategoryKey)}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                    Status
                  </label>
                  <select
                    className="w-full h-9 rounded-md border border-line bg-white px-2 text-[13px]"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as GlossaryStatusKey)}
                  >
                    {STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                  Notes
                </label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Optional context, tafsir reference, alternative wordings…"
                />
              </div>

              {errorMsg && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-haiti-red">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? "Saving…" : termId ? "Update Term" : "Add Term"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
