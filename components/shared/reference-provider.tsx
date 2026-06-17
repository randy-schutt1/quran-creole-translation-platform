"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { setReferenceEnabled } from "@/lib/actions/settings";

// Shared, app-wide "show reference translation" preferences. There are two
// independent reference sources — French (Hamidullah) and English (Saheeh
// International) — each with its own on/off toggle. The source of truth is the
// `*_reference_enabled` rows in Supabase (read on the server and passed in as
// `initial`), so the choices persist across reloads AND devices. Flipping a
// toggle updates the display instantly client-side and persists in the
// background; the reference text itself is always present in the page props.

export type RefSource = "fr" | "en";

const LABELS: Record<RefSource, string> = { fr: "Français", en: "English" };

type Shown = Record<RefSource, boolean>;
type Ctx = { shown: Shown; setShown: (s: RefSource, v: boolean) => void };

const ReferenceContext = createContext<Ctx | null>(null);

export function ReferenceProvider({
  initial,
  children,
}: {
  initial?: Partial<Shown>;
  children: React.ReactNode;
}) {
  const [shown, setShownState] = useState<Shown>({
    fr: initial?.fr ?? false,
    en: initial?.en ?? false,
  });

  const setShown = useCallback((source: RefSource, v: boolean) => {
    setShownState((prev) => ({ ...prev, [source]: v }));
    // Persist to Supabase (fire-and-forget; the display already updated).
    void setReferenceEnabled(source, v);
  }, []);

  return (
    <ReferenceContext.Provider value={{ shown, setShown }}>
      {children}
    </ReferenceContext.Provider>
  );
}

export function useReference(): Ctx {
  const ctx = useContext(ReferenceContext);
  if (!ctx) throw new Error("useReference must be used within ReferenceProvider");
  return ctx;
}

/**
 * A toggle pill for one reference source. Drop it into any surface's control
 * bar; they all read and write the same shared preference.
 */
export function ReferenceToggle({
  source,
  className,
}: {
  source: RefSource;
  className?: string;
}) {
  const { shown, setShown } = useReference();
  const on = shown[source];
  return (
    <button
      type="button"
      onClick={() => setShown(source, !on)}
      aria-pressed={on}
      title={`Show the ${LABELS[source]} reference translation`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors",
        on
          ? "border-haiti-blue bg-haiti-blue text-white"
          : "border-line bg-white text-muted hover:text-ink",
        className,
      )}
    >
      <Languages className="h-3.5 w-3.5" />
      {LABELS[source]}
    </button>
  );
}

/** Convenience: both reference toggles side by side. */
export function ReferenceToggles({ className }: { className?: string }) {
  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      <ReferenceToggle source="en" />
      <ReferenceToggle source="fr" />
    </div>
  );
}
