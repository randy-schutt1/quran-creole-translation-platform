export type ExportRecord = {
  id: number;
  name: string;
  format: "PDF" | "DOCX" | "JSON" | "CSV";
  size: string;
  date: string;
  url?: string;
};

export const recentExports: ExportRecord[] = [
  { id: 1, name: "Approved Surahs (PDF)",       format: "PDF",  size: "12.4 MB", date: "May 20, 2026" },
  { id: 2, name: "Glossary v1 (CSV)",           format: "CSV",  size: "84 KB",   date: "May 19, 2026" },
  { id: 3, name: "Review Report (DOCX)",        format: "DOCX", size: "2.1 MB",  date: "May 18, 2026" },
  { id: 4, name: "Full Database (JSON)",        format: "JSON", size: "9.6 MB",  date: "May 18, 2026" },
  { id: 5, name: "Project Backup v3",           format: "JSON", size: "11.2 MB", date: "May 17, 2026" },
];

export const exportTotals = {
  totalExports: 36,
  successful: 34,
  thisMonth: 12,
  storageUsed: "1.2 GB",
};
