import { Star } from "lucide-react";
import { BISMILLAH_ARABIC, surahHasBismillahHeader } from "@/lib/db/bismillah";

interface Props {
  surahNumber: number;
  translation: string;
}

/**
 * Renders the fixed Bismillah header above ayah 1 for every surah except
 * Al-Fatihah (1) and At-Tawbah (9). The translation is locked — set once
 * in /admin Settings, applied everywhere.
 *
 * Returns null for surahs where the header does not apply, so this is
 * safe to drop into any page without conditional wrapping.
 */
export function BismillahHeader({ surahNumber, translation }: Props) {
  if (!surahHasBismillahHeader(surahNumber)) return null;
  const hasTranslation = Boolean(translation.trim());
  return (
    <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-amber-50 px-6 py-5 shadow-card">
      <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.18em] text-amber-700/80 font-medium">
        <Star className="h-3 w-3 fill-amber-400 stroke-amber-500" />
        Bismillah
        <span className="text-amber-700/40">·</span>
        <span className="text-amber-700/60 normal-case tracking-normal">
          Same opening for every surah except At-Tawbah
        </span>
      </div>
      <div className="mt-3 text-center">
        <div className="arabic text-[28px] leading-[1.9] text-ink" lang="ar">
          {BISMILLAH_ARABIC}
        </div>
        {hasTranslation ? (
          <div className="mt-2 text-[15px] text-ink/85 italic">{translation}</div>
        ) : (
          <div className="mt-2 text-[12.5px] text-muted italic">
            (Translation not yet set — an admin can fill it in from{" "}
            <a className="text-haiti-blue underline" href="/admin#settings">
              Admin → Settings
            </a>
            .)
          </div>
        )}
      </div>
    </div>
  );
}
