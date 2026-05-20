export type Activity = {
  id: number;
  type: "approved" | "edited" | "ai" | "discussion" | "version" | "needs_revision";
  surah: string;
  detail: string;
  by: string;
  time: string;
};

export const recentActivity: Activity[] = [
  { id: 1, type: "approved",        surah: "Al-Fatihah 1:1",   detail: "Imam approved final wording",          by: "Imam Reviewer",  time: "12m ago" },
  { id: 2, type: "edited",          surah: "Al-Baqarah 2:24",  detail: "Reviewer edited translation",          by: "Abdar",          time: "32m ago" },
  { id: 3, type: "ai",              surah: "An-Nisa 4:1–10",   detail: "AI draft generated (10 ayahs)",        by: "OpenAI / GPT-4o", time: "58m ago" },
  { id: 4, type: "needs_revision",  surah: "Al-A'raf 7:54",    detail: "Marked Needs Revision — wording",      by: "Imam Reviewer",  time: "1h ago" },
  { id: 5, type: "discussion",      surah: "Al-Baqarah 2:62",  detail: "New discussion: \"taqwa\" wording",    by: "Abdar",          time: "2h ago" },
  { id: 6, type: "version",         surah: "Al-Fatihah 1:7",   detail: "New version saved (v4)",               by: "Abdar",          time: "3h ago" },
];

export const milestones = [
  { id: 1, label: "Complete Juz Amma Draft",       date: "Jun 12, 2026", progress: 72, status: "in_progress" as const, icon: "edit"   },
  { id: 2, label: "Complete Juz Amma Review",      date: "Jul 10, 2026", progress: 38, status: "pending"     as const, icon: "review" },
  { id: 3, label: "Glossary Lock (Phase 1)",       date: "Aug 01, 2026", progress: 18, status: "pending"     as const, icon: "book"   },
  { id: 4, label: "Full Translation Completion",   date: "Mar 01, 2028", progress: 4,  status: "pending"     as const, icon: "trophy" },
];

export const queueSnapshot = [
  { id: 1, label: "Al-Baqarah 2:24 — Segment 5",  status: "awaiting_review" as const },
  { id: 2, label: "Al-Baqarah 2:62 — Segment 8",  status: "needs_discussion" as const },
  { id: 3, label: "Al-Fatihah 1:7 — Segment 7",   status: "needs_revision" as const },
  { id: 4, label: "Aal-Imran 3:18 — Segment 3",   status: "awaiting_review" as const },
  { id: 5, label: "Yusuf 12:1 — Segment 1",       status: "in_review" as const },
];
