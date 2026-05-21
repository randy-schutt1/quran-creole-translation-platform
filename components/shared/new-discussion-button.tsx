"use client";

import { useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createDiscussion,
  type DiscussionStatusKey,
  type DiscussionTypeKey,
} from "@/lib/actions/discussions";

const TYPES: { value: DiscussionTypeKey; label: string }[] = [
  { value: "terminology_standard", label: "Terminology Standard" },
  { value: "translation_review", label: "Translation Review" },
  { value: "editorial_note", label: "Editorial / Style" },
  { value: "language_preference", label: "Language Preference" },
  { value: "clarification", label: "Clarification" },
  { value: "methodology", label: "Methodology / Theology" },
  { value: "general", label: "General" },
];

const STATUSES: { value: DiscussionStatusKey; label: string }[] = [
  { value: "informational", label: "Open / Informational" },
  { value: "pending_decision", label: "Pending Decision" },
  { value: "decision_made", label: "Decision Made" },
  { value: "superseded", label: "Closed / Superseded" },
];

export function NewDiscussionButton() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [decision, setDecision] = useState("");
  const [type, setType] = useState<DiscussionTypeKey>("terminology_standard");
  const [status, setStatus] = useState<DiscussionStatusKey>("informational");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    startTransition(async () => {
      const r = await createDiscussion({
        title,
        summary: summary || undefined,
        decision: decision || undefined,
        type,
        status,
      });
      if (!r.ok) {
        setErrorMsg(r.message);
        return;
      }
      setOpen(false);
      setTitle("");
      setSummary("");
      setDecision("");
      setType("terminology_standard");
      setStatus("informational");
    });
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)} type="button">
        <Plus className="h-3.5 w-3.5" /> New Discussion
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
              <div className="text-[15px] font-semibold text-ink">New Discussion</div>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-ink" aria-label="Close" type="button">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={onSubmit} className="px-5 py-4 space-y-3">
              <div>
                <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                  Title <span className="text-haiti-red">*</span>
                </label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">Type</label>
                  <select
                    className="w-full h-9 rounded-md border border-line bg-white px-2 text-[13px]"
                    value={type}
                    onChange={(e) => setType(e.target.value as DiscussionTypeKey)}
                  >
                    {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">Status</label>
                  <select
                    className="w-full h-9 rounded-md border border-line bg-white px-2 text-[13px]"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as DiscussionStatusKey)}
                  >
                    {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                  Summary
                </label>
                <Textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} />
              </div>
              <div>
                <label className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5">
                  Decision (if any)
                </label>
                <Textarea value={decision} onChange={(e) => setDecision(e.target.value)} rows={2} />
              </div>
              {errorMsg && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-haiti-red">
                  {errorMsg}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={pending}>{pending ? "Creating…" : "Create Discussion"}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
