"use client";

import { useState, useTransition } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { promoteAIDraftToReview } from "@/lib/actions/ai";

export function SendToReviewButton({
  surahNumber,
  ayahNumber,
  className,
}: {
  surahNumber: number;
  ayahNumber: number;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<null | "ok" | "error">(null);
  const [message, setMessage] = useState<string>("");

  function onClick() {
    setStatus(null);
    setMessage("");
    startTransition(async () => {
      const r = await promoteAIDraftToReview({ surahNumber, ayahNumber });
      setStatus(r.ok ? "ok" : "error");
      setMessage(r.message);
    });
  }

  return (
    <span className={className}>
      <Button size="sm" type="button" onClick={onClick} disabled={pending}>
        <Send className="h-3.5 w-3.5" />
        {pending ? "Sending…" : "Send to Review Queue"}
      </Button>
      {message && (
        <span
          className={
            "ml-2 text-[12px] " +
            (status === "error" ? "text-haiti-red" : "text-approval")
          }
          role="status"
        >
          {message}
        </span>
      )}
    </span>
  );
}
