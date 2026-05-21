"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  clearCacheAction,
  resetSystemAction,
  deleteProjectDataAction,
  type AdminResult,
} from "@/lib/actions/admin";

function DangerButton({
  label,
  variant = "outline",
  confirmText,
  run,
  icon,
}: {
  label: string;
  variant?: "outline" | "destructive";
  confirmText?: string;
  run: () => Promise<AdminResult>;
  icon?: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<null | "ok" | "error">(null);
  const [message, setMessage] = useState<string>("");

  function onClick() {
    if (confirmText && typeof window !== "undefined") {
      if (!window.confirm(confirmText)) return;
    }
    setStatus(null);
    setMessage("");
    startTransition(async () => {
      const r = await run();
      setStatus(r.ok ? "ok" : "error");
      setMessage(r.message);
    });
  }

  return (
    <div className="space-y-1">
      <Button
        variant={variant === "destructive" ? "destructive" : "outline"}
        size="sm"
        type="button"
        onClick={onClick}
        disabled={pending}
        className="w-full"
      >
        {icon}
        {pending ? "Working…" : label}
      </Button>
      {message && (
        <p
          className={
            "text-[11px] " + (status === "error" ? "text-haiti-red" : "text-approval-ink")
          }
        >
          {message}
        </p>
      )}
    </div>
  );
}

export function DangerZone() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      <DangerButton
        label="Clear Cache"
        run={clearCacheAction}
        confirmText="Revalidate all app routes? Safe — pages will refetch on next request."
      />
      <DangerButton
        label="Reset Reviewer Data"
        run={resetSystemAction}
        confirmText="Delete ALL translations, drafts, approvals, glossary terms, discussions, calendar events, and milestones? Surahs/ayahs/roles/settings are preserved. This cannot be undone."
      />
      <DangerButton
        label="Delete Project Data"
        variant="destructive"
        icon={<Trash2 className="h-3.5 w-3.5" />}
        run={deleteProjectDataAction}
        confirmText="WIPE EVERYTHING — including surahs and ayahs. Audit log is preserved. This cannot be undone. Are you absolutely sure?"
      />
    </div>
  );
}
