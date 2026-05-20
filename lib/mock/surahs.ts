import type { Status } from "@/components/shared/status-badge";

export type Surah = {
  id: number;
  number: number;
  arabic: string;
  transliteration: string;
  english: string;
  ayahs: number;
  revelation: "Meccan" | "Medinan";
  status: Status;
  progress: number;
  awaiting: number;
  lastUpdated: string;
};

export const surahs: Surah[] = [
  { id: 1,  number: 1,  arabic: "الفاتحة",      transliteration: "Al-Fatihah",   english: "The Opening",        ayahs: 7,   revelation: "Meccan",  status: "approved",        progress: 100, awaiting: 0,  lastUpdated: "May 20, 2026" },
  { id: 2,  number: 2,  arabic: "البقرة",        transliteration: "Al-Baqarah",   english: "The Cow",            ayahs: 286, revelation: "Medinan", status: "in_review",       progress: 64,  awaiting: 12, lastUpdated: "May 20, 2026" },
  { id: 3,  number: 3,  arabic: "آل عمران",      transliteration: "Aal-Imran",    english: "Family of Imran",    ayahs: 200, revelation: "Medinan", status: "in_review",       progress: 41,  awaiting: 9,  lastUpdated: "May 19, 2026" },
  { id: 4,  number: 4,  arabic: "النساء",        transliteration: "An-Nisa",      english: "The Women",          ayahs: 176, revelation: "Medinan", status: "ai_drafted",      progress: 18,  awaiting: 0,  lastUpdated: "May 18, 2026" },
  { id: 5,  number: 5,  arabic: "المائدة",       transliteration: "Al-Ma'idah",   english: "The Table Spread",   ayahs: 120, revelation: "Medinan", status: "not_started",     progress: 0,   awaiting: 0,  lastUpdated: "—" },
  { id: 6,  number: 6,  arabic: "الأنعام",       transliteration: "Al-An'am",     english: "The Cattle",         ayahs: 165, revelation: "Meccan",  status: "ai_drafted",      progress: 22,  awaiting: 0,  lastUpdated: "May 17, 2026" },
  { id: 7,  number: 7,  arabic: "الأعراف",       transliteration: "Al-A'raf",     english: "The Heights",        ayahs: 206, revelation: "Meccan",  status: "needs_revision",  progress: 35,  awaiting: 4,  lastUpdated: "May 19, 2026" },
  { id: 8,  number: 8,  arabic: "الأنفال",       transliteration: "Al-Anfal",     english: "The Spoils of War",  ayahs: 75,  revelation: "Medinan", status: "not_started",     progress: 0,   awaiting: 0,  lastUpdated: "—" },
  { id: 9,  number: 9,  arabic: "التوبة",        transliteration: "At-Tawbah",    english: "The Repentance",     ayahs: 129, revelation: "Medinan", status: "not_started",     progress: 0,   awaiting: 0,  lastUpdated: "—" },
  { id: 10, number: 10, arabic: "يونس",          transliteration: "Yunus",        english: "Jonah",              ayahs: 109, revelation: "Meccan",  status: "ai_drafted",      progress: 12,  awaiting: 0,  lastUpdated: "May 16, 2026" },
  { id: 11, number: 11, arabic: "هود",           transliteration: "Hud",          english: "Hud",                ayahs: 123, revelation: "Meccan",  status: "not_started",     progress: 0,   awaiting: 0,  lastUpdated: "—" },
  { id: 12, number: 12, arabic: "يوسف",          transliteration: "Yusuf",        english: "Joseph",             ayahs: 111, revelation: "Meccan",  status: "in_review",       progress: 50,  awaiting: 6,  lastUpdated: "May 18, 2026" },
];

export const totals = {
  surahs: 114,
  approved: 3,
  inReview: 109,
  awaitingReview: 42,
  needsRevision: 8,
  aiDrafted: 137,
  totalAyahs: 6236,
  approvedAyahs: 1116,
};

// Al-Fatihah Arabic ayahs (used in detail views)
export const alFatihah = {
  surah: surahs[0],
  ayahs: [
    { id: 1, arabic: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",                                       creole: "Nan non Allah, ki gen mizèrikòd la, ki gen pitye a.",                                          status: "approved" as Status },
    { id: 2, arabic: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",                                          creole: "Tout louwanj se pou Allah, Senyè tout kreyasyon yo.",                                           status: "approved" as Status },
    { id: 3, arabic: "الرَّحْمَٰنِ الرَّحِيمِ",                                                          creole: "Mizèrikòd anpil, ki gen pitye a.",                                                              status: "approved" as Status },
    { id: 4, arabic: "مَالِكِ يَوْمِ الدِّينِ",                                                          creole: "Mèt jou jijman an.",                                                                            status: "in_review" as Status },
    { id: 5, arabic: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ",                                       creole: "Se Ou menm sèl nou adore, e se Ou menm sèl nou mande èd.",                                       status: "ai_drafted" as Status },
    { id: 6, arabic: "اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ",                                              creole: "Gide nou nan chemen dwat la.",                                                                  status: "ai_drafted" as Status },
    { id: 7, arabic: "صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ", creole: "Chemen moun Ou te ba yo gras Ou, pa chemen moun Ou fache kont yo, ni moun ki pèdi chemen yo.", status: "needs_revision" as Status },
  ],
};
