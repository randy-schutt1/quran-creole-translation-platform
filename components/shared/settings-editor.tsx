"use client";

import { useState, useTransition } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updateSetting } from "@/lib/actions/settings";
import type { EditableSettingKey, SettingRow } from "@/lib/settings/keys";

interface RowProps {
  row: SettingRow;
  candidateModels: string[];
}

function SettingInput({ row, candidateModels }: RowProps) {
  const [value, setValue] = useState(row.value);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<null | "ok" | "error">(null);
  const [message, setMessage] = useState<string>("");

  function onSave() {
    setStatus(null);
    setMessage("");
    startTransition(async () => {
      const r = await updateSetting(row.key as EditableSettingKey, value);
      setStatus(r.ok ? "ok" : "error");
      setMessage(r.message);
    });
  }

  const dirty = value !== row.value;
  const saveBtn = (
    <Button size="sm" variant="outline" onClick={onSave} disabled={!dirty || pending}>
      <Save className="h-3.5 w-3.5" /> {pending ? "Saving…" : "Save"}
    </Button>
  );
  const statusEl = message && (
    <span className={"ml-1 text-[11.5px] " + (status === "error" ? "text-haiti-red" : "text-approval")}>
      {message}
    </span>
  );

  // Boolean / provider dropdowns
  if (
    row.key === "public_reader_enabled" ||
    row.key === "french_reference_enabled" ||
    row.key === "english_reference_enabled" ||
    row.key === "ai_provider"
  ) {
    return (
      <div className="flex items-start gap-3 py-2">
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-medium text-ink">{row.key}</div>
          <div className="text-[11.5px] text-muted">{row.description}</div>
        </div>
        <select
          className="h-9 rounded-md border border-line bg-white px-2 text-[13px]"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        >
          {row.key === "public_reader_enabled" ||
          row.key === "french_reference_enabled" ||
          row.key === "english_reference_enabled" ? (
            <>
              <option value="false">false</option>
              <option value="true">true</option>
            </>
          ) : (
            <>
              <option value="openrouter">openrouter</option>
              <option value="vercel_ai_gateway">vercel_ai_gateway</option>
            </>
          )}
        </select>
        {saveBtn}
        {statusEl}
      </div>
    );
  }

  // AI model — dropdown populated from ai_model_candidates so non-technical
  // users can swap models without typing.
  if (row.key === "ai_model") {
    return (
      <div className="flex items-start gap-3 py-2">
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-medium text-ink">{row.key}</div>
          <div className="text-[11.5px] text-muted">{row.description}</div>
        </div>
        <select
          className="h-9 rounded-md border border-line bg-white px-2 text-[13px] min-w-[260px]"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        >
          {candidateModels.length === 0 && (
            <option value={value}>{value}</option>
          )}
          {candidateModels.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
          {/* If the current value isn't in candidates, surface it anyway so
              we never silently switch the active model. */}
          {value && !candidateModels.includes(value) && (
            <option value={value}>{value} (custom)</option>
          )}
        </select>
        {saveBtn}
        {statusEl}
      </div>
    );
  }

  // Bismillah translation — multiline because the imam may include an
  // honorific or footnote in his locked translation.
  if (row.key === "bismillah_translation_ht") {
    return (
      <div className="py-2">
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-medium text-ink">{row.key}</div>
            <div className="text-[11.5px] text-muted">{row.description}</div>
          </div>
          {saveBtn}
          {statusEl}
        </div>
        <Textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="min-h-[80px] text-[14px]"
          placeholder="Nan non Allah, Mizerikòd la nèt, Mizerikòd la patikilye…"
        />
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 py-2">
      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-medium text-ink">{row.key}</div>
        <div className="text-[11.5px] text-muted">{row.description}</div>
      </div>
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-9 w-[280px] text-[13px]"
      />
      {saveBtn}
      {statusEl}
    </div>
  );
}

export function SettingsEditor({ rows }: { rows: SettingRow[] }) {
  const candidatesRow = rows.find((r) => r.key === "ai_model_candidates");
  const candidateModels = (candidatesRow?.value ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return (
    <div className="divide-y divide-line/70">
      {rows.map((row) => (
        <SettingInput key={row.key} row={row} candidateModels={candidateModels} />
      ))}
    </div>
  );
}
