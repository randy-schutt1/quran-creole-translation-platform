export type CalendarEvent = {
  id: number;
  dbId?: string;
  date: number; // day-of-month
  year: number;
  month: number; // 0-indexed (Date.getMonth())
  title: string;
  kind: "milestone" | "review" | "discussion" | "ai" | "deadline";
};

// Mock seeded for May 2026 (month=4)
const Y = 2026;
const M = 4;
export const calendarEvents: CalendarEvent[] = [
  { id: 1,  year: Y, month: M, date: 4,  title: "AI draft Juz 28 begins",       kind: "ai" },
  { id: 2,  year: Y, month: M, date: 6,  title: "Review block: Al-Baqarah",     kind: "review" },
  { id: 3,  year: Y, month: M, date: 8,  title: "Glossary discussion: shirk",   kind: "discussion" },
  { id: 4,  year: Y, month: M, date: 11, title: "Milestone: Juz 30 draft",      kind: "milestone" },
  { id: 5,  year: Y, month: M, date: 13, title: "Review block: Aal-Imran",      kind: "review" },
  { id: 6,  year: Y, month: M, date: 15, title: "AI re-draft: An-Nisa 1–10",    kind: "ai" },
  { id: 7,  year: Y, month: M, date: 18, title: "Theology review: kafir",       kind: "discussion" },
  { id: 8,  year: Y, month: M, date: 20, title: "Today — Al-Fatihah review",    kind: "review" },
  { id: 9,  year: Y, month: M, date: 22, title: "Deadline: Juz 30 final lock",  kind: "deadline" },
  { id: 10, year: Y, month: M, date: 25, title: "Milestone: Glossary v1 lock",  kind: "milestone" },
  { id: 11, year: Y, month: M, date: 27, title: "Reviewer sync (weekly)",       kind: "discussion" },
  { id: 12, year: Y, month: M, date: 29, title: "Export: Approved Suwar (PDF)", kind: "milestone" },
];

export const calendarTotals = {
  upcomingMilestones: 8,
  thisMonthEvents: 12,
  onTrack: 85,
  atRisk: 2,
};
