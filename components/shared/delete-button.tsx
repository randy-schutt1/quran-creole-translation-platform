"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteRow, type DeletableTable } from "@/lib/actions/delete";

export function DeleteButton({
  table,
  id,
  label = "",
  confirmMessage,
  size = "sm",
  iconOnly = false,
}: {
  table: DeletableTable;
  id: string;
  label?: string;
  confirmMessage?: string;
  size?: "sm" | "default";
  iconOnly?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function onClick() {
    if (confirmMessage && typeof window !== "undefined") {
      if (!window.confirm(confirmMessage)) return;
    }
    setErrorMsg(null);
    startTransition(async () => {
      const r = await deleteRow(table, id);
      if (!r.ok) setErrorMsg(r.message);
    });
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Button
        size={size}
        variant="destructive"
        type="button"
        onClick={onClick}
        disabled={pending}
        title="Delete"
        aria-label="Delete"
      >
        <Trash2 className="h-3.5 w-3.5" />
        {!iconOnly && (pending ? "Deleting…" : label || "Delete")}
      </Button>
      {errorMsg && <span className="text-[11.5px] text-haiti-red">{errorMsg}</span>}
    </span>
  );
}
