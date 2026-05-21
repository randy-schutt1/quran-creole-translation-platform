"use client";

import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sendMagicLinkAction } from "@/lib/actions/supabase-auth";

export function MagicLinkForm() {
  const [email, setEmail] = useState("");
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<null | "ok" | "error">(null);
  const [message, setMessage] = useState<string>("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    setMessage("");
    const fd = new FormData();
    fd.set("email", email);
    startTransition(async () => {
      const r = await sendMagicLinkAction(fd);
      setStatus(r.ok ? "ok" : "error");
      setMessage(r.message);
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        className="bg-white text-ink placeholder:text-muted"
        autoComplete="email"
      />
      <Button type="submit" className="w-full" disabled={pending}>
        <Mail className="h-4 w-4" /> {pending ? "Sending…" : "Email me a sign-in link"}
      </Button>
      {message && (
        <p
          className={
            "text-[12.5px] rounded-md px-3 py-2 " +
            (status === "error"
              ? "text-red-200 bg-red-500/20 ring-1 ring-red-300/40"
              : "text-emerald-100 bg-emerald-500/20 ring-1 ring-emerald-300/40")
          }
        >
          {message}
        </p>
      )}
    </form>
  );
}
