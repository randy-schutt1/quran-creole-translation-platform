"use client";

import { useState, useTransition } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateSetting } from "@/lib/actions/settings";
import type { EditableSettingKey, SettingRow } from "@/lib/settings/keys";

interface RowProps {
  row: SettingRow;
}

function SettingInput({ row }: RowProps) {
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

  if (row.key === "public_reader_enabled" || row.key === "ai_provider") {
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
          {row.key === "public_reader_enabled" ? (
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
        <Button size="sm" variant="outline" onClick={onSave} disabled={!dirty || pending}>
          <Save className="h-3.5 w-3.5" /> {pending ? "Saving…" : "Save"}
        </Button>
        {message && (
          <span className={"ml-1 text-[11.5px] " + (status === "error" ? "text-haiti-red" : "text-approval")}>
            {message}
          </span>
        )}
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
      <Button size="sm" variant="outline" onClick={onSave} disabled={!dirty || pending}>
        <Save className="h-3.5 w-3.5" /> {pending ? "Saving…" : "Save"}
      </Button>
      {message && (
        <span className={"ml-1 text-[11.5px] " + (status === "error" ? "text-haiti-red" : "text-approval")}>
          {message}
        </span>
      )}
    </div>
  );
}

export function SettingsEditor({ rows }: { rows: SettingRow[] }) {
  return (
    <div className="divide-y divide-line/70">
      {rows.map((row) => (
        <SettingInput key={row.key} row={row} />
      ))}
    </div>
  );
}
