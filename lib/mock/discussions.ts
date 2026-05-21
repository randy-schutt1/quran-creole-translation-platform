export type Discussion = {
  id: number;
  dbId?: string;
  title: string;
  surah: string;
  type: "Terminology" | "Theology" | "Style" | "Meaning";
  status: "open" | "in_review" | "decided" | "closed";
  participants: string[];
  decisionImpact: "high" | "medium" | "low";
  lastActivity: string;
  preview: string;
};

export const discussions: Discussion[] = [
  { id: 1, title: 'Clarification on "Ar-Rahman" wording',         surah: "Al-Fatihah 1:1",  type: "Terminology", status: "decided",   participants: ["Imam Reviewer", "Abdar"], decisionImpact: "high",   lastActivity: "May 20, 2026", preview: "Decided to keep 'Ki gen mizèrikòd la' for Ar-Rahman across all Suwar." },
  { id: 2, title: 'Alternative wording for the line of judgment', surah: "Al-Fatihah 1:4",  type: "Style",       status: "in_review", participants: ["Imam Reviewer", "Abdar"], decisionImpact: "medium", lastActivity: "May 19, 2026", preview: "Two candidates under review: 'Mèt jou jijman an' vs 'Mèt Jou Restitisyon an'." },
  { id: 3, title: 'Nuance on "kafir" in Haitian Creole',          surah: "Al-Baqarah 2:6",  type: "Theology",    status: "open",      participants: ["Imam Reviewer", "Abdar", "Sheikh Y."], decisionImpact: "high", lastActivity: "May 18, 2026", preview: "Translating 'kafir' to avoid pejorative tone while preserving theological meaning." },
  { id: 4, title: 'Approve "Allah" usage policy (no translation)', surah: "Project-wide",   type: "Terminology", status: "decided",   participants: ["Imam Reviewer", "Abdar"], decisionImpact: "high",   lastActivity: "May 17, 2026", preview: "Final policy: 'Allah' stays untranslated. Adopted globally; added to glossary lock-list." },
  { id: 5, title: 'Theological warning: tafsir vs literal',       surah: "Al-Baqarah 2:62", type: "Theology",    status: "open",      participants: ["Imam Reviewer", "Abdar"], decisionImpact: "high",   lastActivity: "May 16, 2026", preview: "Should translation reflect a tafsir-aware reading? Currently leaning toward literal with footnote." },
  { id: 6, title: '"As-Sirat al-Mustaqim" wording',               surah: "Al-Fatihah 1:6",  type: "Style",       status: "in_review", participants: ["Imam Reviewer"], decisionImpact: "medium", lastActivity: "May 15, 2026", preview: "'Chemen dwat la' approved as default; minor wording polish in progress." },
];

export const discussionTotals = {
  total: 128,
  open: 42,
  decisionsMade: 31,
  pending: 55,
  highImpact: 18,
};
