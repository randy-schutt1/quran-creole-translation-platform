// lib/i18n/dictionaries.ts
//
// Flat key → string maps per locale. Keys are namespaced with dots. The `t`
// helper falls back to the English string, then to the key itself, so a missing
// Haitian Creole entry degrades gracefully instead of throwing.
//
// Scope (per product decision): the imam's core screens — nav, header,
// dashboard, surahs, review queue, surah workspace, and the reader.

import type { Locale } from "./config";

export type Dict = Record<string, string>;

const en: Dict = {
  // common
  "common.search": "Search surah, ayah, or term...",
  "common.guide": "Guide",
  "common.signOut": "Sign out",
  "common.openMenu": "Open menu",
  "common.closeMenu": "Close menu",
  "common.collapse": "Collapse",
  "common.reviewer": "Reviewer",
  "common.projectAdmin": "Project Admin",
  "common.language": "Language",
  "common.allSurahs": "All Surahs",
  "common.ayahs": "ayahs",
  "common.viewAll": "View all →",

  // nav
  "nav.dashboard": "Dashboard",
  "nav.read": "Read Qur'an",
  "nav.import": "Imam Import",
  "nav.surahs": "Surahs",
  "nav.reviewQueue": "Review Queue",
  "nav.aiDrafts": "AI Drafts",
  "nav.approved": "Approved Sections",
  "nav.glossary": "Glossary",
  "nav.discussion": "Discussion Notes",
  "nav.calendar": "Calendar",
  "nav.versionHistory": "Version History",
  "nav.exports": "Exports",
  "nav.admin": "Admin",

  // dashboard
  "dash.commandCenter": "Command Center",
  "dash.greeting": "Assalamu alaikum, {name}",
  "dash.subtitle": "Here's what's happening with the translation project.",
  "dash.todaysFocus": "Today's Focus",
  "dash.humanReview": "Human Review",
  "dash.governance": "Governance",
  "dash.governanceValue": "Versioned and audit-ready",
  "dash.awaitingSegments": "{n} awaiting segments",
  "kpi.surahs": "Surahs",
  "kpi.surahs.hint": "Total",
  "kpi.approved": "Approved",
  "kpi.approved.hint": "Surahs",
  "kpi.inProgress": "In Progress",
  "kpi.awaitingReview": "Awaiting Review",
  "kpi.needsRevision": "Needs Revision",
  "kpi.aiDrafted": "AI Drafted",
  "kpi.segments": "Segments",
  "kpi.completedAyahs": "Completed Ayahs",
  "kpi.completedAyahs.hint": "Approved / Total",
  "kpi.totalAyahs": "Total Ayahs",
  "kpi.totalAyahs.hint": "Across 114 Surahs",
  "kpi.completed": "Completed",
  "dash.overallProgress": "Overall Translation Progress",
  "dash.ayahsApproved": "{done} of {total} ayahs approved",

  // surahs library
  "surahs.title": "Surahs",
  "surahs.subtitle": "All 114 surahs of the Qur'an — track translation and review progress.",

  // surah workspace
  "ws.back": "Back to Surahs",
  "ws.backToQueue": "Back to Review Queue",
  "ws.backToReading": "Back to reading",
  "ws.prevSurah": "Previous Surah",
  "ws.nextSurah": "Next Surah",
  "ws.previous": "Previous",
  "ws.next": "Next",
  "ws.surah": "Surah",
  "ws.complete": "{n}% complete",
  "ws.surahProgress": "Surah progress",
  "ws.translatingAyah": "Translating ayah {n} of {total}",
  "ws.ayah": "Ayah",
  "ws.of": "of",

  // ayah completion grid
  "grid.title": "Ayah completion",
  "grid.leftToApprove": "left to approve",
  "grid.allApproved": "All ayahs approved",
  "grid.legend.approved": "Approved",
  "grid.legend.awaiting": "Awaiting review",
  "grid.legend.revision": "Needs revision",
  "grid.legend.discussion": "Needs discussion",
  "grid.legend.drafted": "AI drafted",
  "grid.legend.none": "Not started",

  // review queue
  "rq.title": "Review Queue",
  "rq.subtitle": "Sections needing review, revision, or discussion.",
  "rq.workbench": "Review Workbench",
  "rq.workbenchSub": "Sections requiring human decision",
  "rq.tab.all": "All",
  "rq.tab.awaiting": "Awaiting Review",
  "rq.tab.revision": "Needs Revision",
  "rq.tab.discussion": "Needs Discussion",
  "rq.tab.pendingLock": "Approved Pending Lock",
  "rq.searchPlaceholder": "Search queue...",
  "rq.allPriorities": "All priorities",
  "rq.priority.high": "High",
  "rq.priority.medium": "Medium",
  "rq.priority.low": "Low",
  "rq.reset": "Reset",
  "rq.col.action": "Action",
  "rq.col.priority": "Priority",
  "rq.col.surahAyah": "Surah / Ayah",
  "rq.col.segment": "Segment",
  "rq.col.preview": "Preview (Haitian Creole)",
  "rq.col.status": "Status",
  "rq.col.lastUpdated": "Last Updated",
  "rq.reviewNow": "Review Now",
  "rq.showing": "Showing {shown} of {total} sections",
  "rq.noMatch": "No queue items match the selected filters.",
  "rq.filtersInstant": "Queue filters update instantly.",

  // reader
  "reader.title": "Read the Qur'an",
  "reader.subtitle": "Read the Qur'an — by surah, by juz, or straight through from the beginning. Arabic, Haitian Creole, or both.",
  "reader.startTitle": "Start from the beginning",
  "reader.startBody": "Begin at Surah Al-Fatiha and read forward, surah by surah. Use the page controls to show Arabic, Creole, or both.",
  "reader.openFatiha": "Open Al-Fatiha",
  "reader.byJuz": "Read by Juz",
  "reader.byJuzSub": "The Qur'an in 30 parts. Juz 30 (Juz ʿAmma) is fully drafted.",
  "reader.bySurah": "Read by Surah",
  "reader.bySurahSub": "All 114 surahs.",
  "reader.mode.both": "Both",
  "reader.mode.arabic": "Arabic",
  "reader.mode.creole": "Creole",
  "reader.pending": "Translation coming soon…",
  "reader.review": "Review",
  "reader.allQuran": "All of the Qur'an",
  "reader.index": "Index",
  "reader.tone.approved": "Approved",
  "reader.tone.review": "In review",
  "reader.noAyahs": "No ayahs found for this juz.",
  "reader.noData": "No data for this juz yet.",
};

const ht: Dict = {
  // common
  "common.search": "Chèche sourat, vèsè, oswa tèm...",
  "common.guide": "Gid",
  "common.signOut": "Dekonekte",
  "common.openMenu": "Ouvri meni an",
  "common.closeMenu": "Fèmen meni an",
  "common.collapse": "Redui",
  "common.reviewer": "Moun k ap revize",
  "common.projectAdmin": "Administratè Pwojè",
  "common.language": "Lang",
  "common.allSurahs": "Tout Sourat yo",
  "common.ayahs": "vèsè",
  "common.viewAll": "Wè tout →",

  // nav
  "nav.dashboard": "Tablo Bò",
  "nav.read": "Li Koran an",
  "nav.import": "Enpòte (Imam)",
  "nav.surahs": "Sourat yo",
  "nav.reviewQueue": "Lis Revizyon",
  "nav.aiDrafts": "Bouyon AI",
  "nav.approved": "Seksyon Apwouve",
  "nav.glossary": "Glosè",
  "nav.discussion": "Nòt Diskisyon",
  "nav.calendar": "Kalandriye",
  "nav.versionHistory": "Istorik Vèsyon",
  "nav.exports": "Ekspòtasyon",
  "nav.admin": "Administrasyon",

  // dashboard
  "dash.commandCenter": "Sant Kòmand",
  "dash.greeting": "Asalamou alaykoum, {name}",
  "dash.subtitle": "Men sa k ap pase nan pwojè tradiksyon an.",
  "dash.todaysFocus": "Konsantre Jodi a",
  "dash.humanReview": "Revizyon Imen",
  "dash.governance": "Gouvènans",
  "dash.governanceValue": "Ak vèsyon epi pare pou odit",
  "dash.awaitingSegments": "{n} segman k ap tann",
  "kpi.surahs": "Sourat yo",
  "kpi.surahs.hint": "An total",
  "kpi.approved": "Apwouve",
  "kpi.approved.hint": "Sourat",
  "kpi.inProgress": "An Kou",
  "kpi.awaitingReview": "K ap Tann Revizyon",
  "kpi.needsRevision": "Bezwen Revizyon",
  "kpi.aiDrafted": "Bouyon AI",
  "kpi.segments": "Segman",
  "kpi.completedAyahs": "Vèsè Konplete",
  "kpi.completedAyahs.hint": "Apwouve / An total",
  "kpi.totalAyahs": "Total Vèsè",
  "kpi.totalAyahs.hint": "Nan 114 Sourat",
  "kpi.completed": "Konplete",
  "dash.overallProgress": "Pwogrè Tradiksyon An Jeneral",
  "dash.ayahsApproved": "{done} sou {total} vèsè apwouve",

  // surahs library
  "surahs.title": "Sourat yo",
  "surahs.subtitle": "Tout 114 sourat Koran an — swiv pwogrè tradiksyon ak revizyon an.",

  // surah workspace
  "ws.back": "Tounen nan Sourat yo",
  "ws.backToQueue": "Tounen nan Lis Revizyon",
  "ws.backToReading": "Tounen nan lekti a",
  "ws.prevSurah": "Sourat Anvan",
  "ws.nextSurah": "Sourat Apre",
  "ws.previous": "Anvan",
  "ws.next": "Apre",
  "ws.surah": "Sourat",
  "ws.complete": "{n}% konplete",
  "ws.surahProgress": "Pwogrè sourat la",
  "ws.translatingAyah": "W ap tradui vèsè {n} sou {total}",
  "ws.ayah": "Vèsè",
  "ws.of": "sou",

  // ayah completion grid
  "grid.title": "Konplesyon vèsè yo",
  "grid.leftToApprove": "ki rete pou apwouve",
  "grid.allApproved": "Tout vèsè yo apwouve",
  "grid.legend.approved": "Apwouve",
  "grid.legend.awaiting": "K ap tann revizyon",
  "grid.legend.revision": "Bezwen revizyon",
  "grid.legend.discussion": "Bezwen diskisyon",
  "grid.legend.drafted": "Bouyon AI",
  "grid.legend.none": "Poko kòmanse",

  // review queue
  "rq.title": "Lis Revizyon",
  "rq.subtitle": "Seksyon ki bezwen revizyon, koreksyon, oswa diskisyon.",
  "rq.workbench": "Espas Travay Revizyon",
  "rq.workbenchSub": "Seksyon ki bezwen yon desizyon imen",
  "rq.tab.all": "Tout",
  "rq.tab.awaiting": "K ap Tann Revizyon",
  "rq.tab.revision": "Bezwen Revizyon",
  "rq.tab.discussion": "Bezwen Diskisyon",
  "rq.tab.pendingLock": "Apwouve, K ap Tann Fèmen",
  "rq.searchPlaceholder": "Chèche nan lis la...",
  "rq.allPriorities": "Tout priyorite",
  "rq.priority.high": "Wo",
  "rq.priority.medium": "Mwayen",
  "rq.priority.low": "Ba",
  "rq.reset": "Reyajiste",
  "rq.col.action": "Aksyon",
  "rq.col.priority": "Priyorite",
  "rq.col.surahAyah": "Sourat / Vèsè",
  "rq.col.segment": "Segman",
  "rq.col.preview": "Apèsi (Kreyòl Ayisyen)",
  "rq.col.status": "Estati",
  "rq.col.lastUpdated": "Dènye Mizajou",
  "rq.reviewNow": "Revize Kounye a",
  "rq.showing": "Montre {shown} sou {total} seksyon",
  "rq.noMatch": "Pa gen okenn eleman ki koresponn ak filt yo.",
  "rq.filtersInstant": "Filt yo mete ajou nan menm moman an.",

  // reader
  "reader.title": "Li Koran an",
  "reader.subtitle": "Li Koran an — pa sourat, pa juz, oswa depi nan kòmansman an. An Arab, an Kreyòl Ayisyen, oswa toulède.",
  "reader.startTitle": "Kòmanse depi nan kòmansman an",
  "reader.startBody": "Kòmanse ak Sourat Al-Fatiha epi li pou pi devan, sourat apre sourat. Sèvi ak kontwòl paj la pou montre Arab, Kreyòl, oswa toulède.",
  "reader.openFatiha": "Ouvri Al-Fatiha",
  "reader.byJuz": "Li pa Juz",
  "reader.byJuzSub": "Koran an an 30 pati. Juz 30 (Juz ʿAmma) fin ekri nèt.",
  "reader.bySurah": "Li pa Sourat",
  "reader.bySurahSub": "Tout 114 sourat yo.",
  "reader.mode.both": "Toulède",
  "reader.mode.arabic": "Arab",
  "reader.mode.creole": "Kreyòl",
  "reader.pending": "Tradiksyon ap vini…",
  "reader.review": "Revize",
  "reader.allQuran": "Tout Koran an",
  "reader.index": "Endèks",
  "reader.tone.approved": "Apwouve",
  "reader.tone.review": "An revizyon",
  "reader.noAyahs": "Pa gen vèsè pou juz sa a.",
  "reader.noData": "Pa gen done pou juz sa a poukounye a.",
};

export const dictionaries: Record<Locale, Dict> = { en, ht };

/** Translate a key for a locale, interpolating {placeholders}. */
export function translate(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  const fromLocale = dictionaries[locale]?.[key];
  const fromEn = dictionaries.en[key];
  let out = fromLocale ?? fromEn ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      out = out.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
    }
  }
  return out;
}
