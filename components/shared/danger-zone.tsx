"use client";

import { useState, useTransition } from "react";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  clearCacheAction,
  resetSystemAction,
  type AdminResult,
} from "@/lib/actions/admin";

const RESET_CONFIRMATION = "RESET REVIEWER DATA";

function ActionResult({ status, message }: { status: null | "ok" | "error"; message: string }) {
  if (!message) return null;
  return (
    <p className={"text-[11px] " + (status === "error" ? "text-haiti-red" : "text-approval-ink")}>
      {message}
    </p>
  );
}

function CacheButton() {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<null | "ok" | "error">(null);
  const [message, setMessage] = useState<string>("");

  function onClick() {
    setStatus(null);
    setMessage("");
    startTransition(async () => {
      const r = await clearCacheAction();
      setStatus(r.ok ? "ok" : "error");
      setMessage(r.message);
    });
  }

  return (
    <div className="space-y-1">
      <Button
        variant="outline"
        size="sm"
        type="button"
        onClick={onClick}
        disabled={pending}
        className="w-full"
      >
        {pending ? "Working…" : "Clear Cache"}
      </Button>
      <ActionResult status={status} message={message} />
    </div>
  );
}

export function DangerZone() {
  const [pending, startTransition] = useTransition();
  const [confirmation, setConfirmation] = useState("");
  const [backupAcknowledged, setBackupAcknowledged] = useState(false);
  const [status, setStatus] = useState<null | "ok" | "error">(null);
  const [message, setMessage] = useState<string>("");

  const resetEnabled = confirmation === RESET_CONFIRMATION && backupAcknowledged;

  function onReset() {
    setStatus(null);
    setMessage("");
    startTransition(async () => {
      const result: AdminResult = await resetSystemAction({
        confirmation,
        backupAcknowledged,
      });
      setStatus(result.ok ? "ok" : "error");
      setMessage(result.message);
      if (result.ok) {
        setConfirmation("");
        setBackupAcknowledged(false);
      }
    });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-md border border-line bg-slate-50/70 p-3">
        <div className="text-[13px] font-semibold text-ink">Safe maintenance</div>
        <p className="mt-1 text-[12px] text-muted">
          Clears cached route data only. It does not delete translation, review, source, or audit data.
        </p>
        <div className="mt-3 max-w-xs">
          <CacheButton />
        </div>
      </div>

      <div className="rounded-md border border-red-200 bg-red-50/70 p-4">
        <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-haiti-red">
          <ShieldAlert className="h-4 w-4" />
          Reset reviewer-generated data
        </div>
        <p className="mt-1 text-[12.5px] text-red-900/80">
          Deletes translations, drafts, approvals, glossary terms, discussions, calendar events,
          milestones, exports, and segments. Surahs, ayahs, roles, settings, and audit logs are preserved.
        </p>

        <label className="mt-4 flex items-start gap-2 text-[12.5px] text-ink">
          <input
            type="checkbox"
            checked={backupAcknowledged}
            onChange={(e) => setBackupAcknowledged(e.target.checked)}
            className="mt-0.5"
          />
          <span>I have generated and verified a current backup/export before continuing.</span>
        </label>

        <div className="mt-3">
          <label
            htmlFor="maintenance-reset-confirmation"
            className="block text-[11.5px] uppercase tracking-wider text-muted font-medium mb-1.5"
          >
            Type {RESET_CONFIRMATION}
          </label>
          <input
            id="maintenance-reset-confirmation"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            className="flex h-10 w-full rounded-md border border-line bg-white px-3 py-2 text-sm"
            autoComplete="off"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button
            variant="destructive"
            size="sm"
            type="button"
            onClick={onReset}
            disabled={!resetEnabled || pending}
          >
            {pending ? "Resetting…" : "Reset Reviewer Data"}
          </Button>
          <ActionResult status={status} message={message} />
        </div>
      </div>
    </div>
  );
}
