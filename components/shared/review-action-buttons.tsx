"use client";

import { useTransition, useState } from "react";
import { Check, Save, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  approveSegment,
  markNeedsRevision,
  rejectSegment,
} from "@/lib/actions/review";

interface Props {
  segmentId: string;
  versionId: string;
}

/**
 * Approve / Needs Revision / Reject action bar wired to lib/actions/review.
 * In mock mode the actions still run (logging audit events to the console)
 * so the click → confirmation flow is testable end-to-end without Supabase.
 */
export function ReviewActionButtons({ segmentId, versionId }: Props) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<null | "approved" | "revision" | "rejected" | "error">(null);
  const [message, setMessage] = useState<string>("");

  function run(label: "approved" | "revision" | "rejected", fn: () => Promise<void>) {
    setStatus(null);
    setMessage("");
    startTransition(async () => {
      try {
        await fn();
        setStatus(label);
        setMessage(
          label === "approved"
            ? "Approved — recorded in audit log."
            : label === "revision"
              ? "Marked Needs Revision."
              : "Rejected — recorded in audit log.",
        );
      } catch (err) {
        setStatus("error");
        setMessage(err instanceof Error ? err.message : "Action failed");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" disabled={pending}>
        <Save className="h-4 w-4" /> Save Draft
      </Button>
      <Button
        variant="approve"
        size="sm"
        disabled={pending}
        onClick={() => run("approved", () => approveSegment({ segmentId, versionId }))}
      >
        <Check className="h-4 w-4" /> Approve
      </Button>
      <Button
        variant="destructive"
        size="sm"
        disabled={pending}
        onClick={() => run("revision", () => markNeedsRevision({ segmentId, versionId }))}
      >
        <Undo2 className="h-4 w-4" /> Needs Revision
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() => run("rejected", () => rejectSegment({ segmentId, versionId }))}
      >
        <X className="h-4 w-4" /> Reject
      </Button>
      {message && (
        <span
          className={
            "ml-2 text-[12px] " +
            (status === "error"
              ? "text-haiti-red"
              : status === "approved"
                ? "text-approval"
                : status === "revision"
                  ? "text-warning-ink"
                  : "text-muted")
          }
          role="status"
        >
          {message}
        </span>
      )}
    </div>
  );
}
