"use client";

import { Languages } from "lucide-react";
import { LOCALES, LOCALE_LABELS } from "@/lib/i18n/config";
import { useI18n } from "./i18n-provider";
import { cn } from "@/lib/utils";

/**
 * EN / Kreyòl switch. English is the default; the imam flips it to Haitian
 * Creole with one tap and the whole UI re-renders in his language.
 */
export function LocaleToggle({ className }: { className?: string }) {
  const { locale, setLocale } = useI18n();

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-md border border-line bg-white p-0.5",
        className,
      )}
      role="group"
      aria-label="Language"
    >
      <Languages className="mx-1 h-4 w-4 shrink-0 text-slate-400" />
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          className={cn(
            "rounded px-2 py-1 text-[12px] font-semibold transition-colors",
            locale === l ? "bg-haiti-blue text-white" : "text-muted hover:text-ink",
          )}
        >
          {LOCALE_LABELS[l]}
        </button>
      ))}
    </div>
  );
}
