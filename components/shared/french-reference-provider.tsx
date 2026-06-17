"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { setFrenchReferenceEnabled } from "@/lib/actions/settings";

// Shared, app-wide "show French reference" preference. The source of truth is
// the `french_reference_enabled` row in Supabase (read on the server and passed
// in as `initialShow`), so the choice persists across reloads AND devices.
// Flipping the toggle updates the display instantly client-side and persists
// the new value to Supabase in the background.

type Ctx = { show: boolean; toggle: () => void; setShow: (v: boolean) => void };

const FrenchReferenceContext = createContext<Ctx | null>(null);

export function FrenchReferenceProvider({
  initialShow = false,
  children,
}: {
  initialShow?: boolean;
  children: React.ReactNode;
}) {
  const [show, setShowState] = useState(initialShow);

  const setShow = useCallback((v: boolean) => {
    setShowState(v); // instant show/hide — French text is already in the page
    // Persist the default to Supabase (fire-and-forget; display already updated).
    void setFrenchReferenceEnabled(v);
  }, []);

  const toggle = useCallback(() => setShow(!show), [show, setShow]);

  return (
    <FrenchReferenceContext.Provider value={{ show, toggle, setShow }}>
      {children}
    </FrenchReferenceContext.Provider>
  );
}

export function useFrenchReference(): Ctx {
  const ctx = useContext(FrenchReferenceContext);
  if (!ctx) throw new Error("useFrenchReference must be used within FrenchReferenceProvider");
  return ctx;
}

/**
 * The shared toggle pill. Drop it into any surface's control bar; they all
 * read and write the same preference.
 */
export function FrenchReferenceToggle({ className }: { className?: string }) {
  const { show, toggle } = useFrenchReference();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={show}
      title="Afficher la traduction française (référence)"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors",
        show
          ? "border-haiti-blue bg-haiti-blue text-white"
          : "border-line bg-white text-muted hover:text-ink",
        className,
      )}
    >
      <Languages className="h-3.5 w-3.5" />
      Français
    </button>
  );
}
