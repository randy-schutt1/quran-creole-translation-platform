"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  surahNumber: number;
  currentAyah: number;
  totalAyahs: number;
}

export function AyahPicker({ surahNumber, currentAyah, totalAyahs }: Props) {
  const router = useRouter();
  const prev = Math.max(1, currentAyah - 1);
  const next = Math.min(totalAyahs, currentAyah + 1);

  function goto(n: number) {
    router.push(`/surahs/${surahNumber}?ayah=${n}`);
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Button
        variant="outline"
        size="sm"
        onClick={() => goto(prev)}
        disabled={currentAyah <= 1}
      >
        <ChevronLeft className="h-4 w-4" /> Prev
      </Button>
      <div className="flex items-center gap-2 px-3 h-9 rounded-md border border-line bg-white text-[13px]">
        <span className="text-muted">Ayah</span>
        <select
          value={currentAyah}
          onChange={(e) => goto(Number(e.target.value))}
          className="bg-transparent font-semibold focus:outline-none cursor-pointer"
          aria-label="Jump to ayah"
        >
          {Array.from({ length: totalAyahs }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <span className="text-muted tabular-nums">of {totalAyahs}</span>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => goto(next)}
        disabled={currentAyah >= totalAyahs}
      >
        Next <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
