"use client";

import { useEffect, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteRow, type DeletableTable } from "@/lib/actions/delete";

/**
 * Reads the non-HttpOnly admin hint cookie set at login. This is for UI
 * hiding only — the server action re-verifies the signed auth cookie
 * before performing any delete, so a tampered hint cookie can't actually
 * delete anything.
 */
function useIsAdminHint(): boolean {
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const match = document.cookie
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith("qhct.is_admin="));
    setIsAdmin(match?.split("=")[1] === "1");
  }, []);
  return isAdmin;
}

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
  const isAdmin = useIsAdminHint();
  const [pending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Reviewers don't see the delete button at all. The server still
  // enforces this independently in lib/actions/delete.ts.
  if (!isAdmin) return null;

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
