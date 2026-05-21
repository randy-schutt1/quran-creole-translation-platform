"use client";

import { useEffect, useState } from "react";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";

const KEY = "qhct.bookmarks.v1";

function read(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as number[]) : [];
  } catch {
    return [];
  }
}

function write(values: number[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(values));
  } catch {
    // ignore
  }
}

export function BookmarkButton({ surahNumber }: { surahNumber: number }) {
  const [marked, setMarked] = useState(false);

  useEffect(() => {
    setMarked(read().includes(surahNumber));
  }, [surahNumber]);

  function toggle() {
    const current = read();
    const next = current.includes(surahNumber)
      ? current.filter((n) => n !== surahNumber)
      : [...current, surahNumber];
    write(next);
    setMarked(next.includes(surahNumber));
  }

  return (
    <Button
      variant="outline"
      size="sm"
      type="button"
      onClick={toggle}
      aria-pressed={marked}
      title={marked ? "Remove bookmark" : "Bookmark this surah"}
    >
      <Bookmark
        className="h-3.5 w-3.5"
        fill={marked ? "currentColor" : "none"}
      />
      {marked ? "Bookmarked" : "Bookmark"}
    </Button>
  );
}
