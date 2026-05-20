export type Version = {
  id: number;
  label: string;
  author: string;
  date: string;
  status: "draft" | "review" | "edit" | "approved" | "current";
  summary: string;
};

export const fatihaVersions: Version[] = [
  { id: 4, label: "Version 4 (Current)",  author: "Imam Reviewer", date: "May 20, 2026", status: "current",  summary: "Final reviewer wording polish; replaced 'imou' with 'kreyasyon'." },
  { id: 3, label: "Version 3",            author: "Abdar",         date: "May 19, 2026", status: "edit",     summary: "Adjusted clarity in ayah 2; refined 'Ar-Rahman' tone." },
  { id: 2, label: "Version 2",            author: "Abdar",         date: "May 18, 2026", status: "review",   summary: "First reviewer pass; minor word ordering." },
  { id: 1, label: "Version 1 (AI Draft)", author: "AI / GPT-4o",   date: "May 17, 2026", status: "draft",    summary: "Initial AI draft of Al-Fatihah 1:1–7." },
];

export const fatihaDiff = {
  added: 3,
  removed: 1,
  changed: 4,
  before:
    "Tout louwanj se pou Allah, Senyè imou yo. Touch heri ya rekonesans, ou pa Allah, Senyè tout kreyasyon yo.",
  after:
    "Tout louwanj se pou Allah, Senyè tout kreyasyon yo. Touch heri ya rekonesans, se pou Allah, Senyè tout kreyasyon yo.",
};
