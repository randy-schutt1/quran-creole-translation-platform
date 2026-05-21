export type GlossaryTerm = {
  id: string;
  arabic: string;
  translit: string;
  creole: string;
  category: "Theology" | "Worship" | "Ethics" | "Names of Allah" | "Eschatology" | "Prophets";
  usage: number;
  status: "approved" | "pending" | "needs_discussion" | "hidden";
  lastUpdated: string;
  notes?: string;
  /** Raw DB category key (for round-tripping through the editor). */
  categoryKey?: "core_beliefs" | "names_of_allah" | "worship" | "key_concepts" | "people_and_prophets" | "afterlife" | "legal_terms" | "other";
  /** Raw DB status key. */
  statusKey?: "pending_review" | "approved" | "needs_update" | "deprecated" | "hidden";
};

export const glossary: GlossaryTerm[] = [
  { id: "1",  arabic: "الله",      translit: "Allah",     creole: "Allah",                          category: "Names of Allah", usage: 1842, status: "approved",         lastUpdated: "May 20, 2026", notes: "Untranslated — proper name." },
  { id: "2",  arabic: "تقوى",      translit: "Taqwa",     creole: "krent Allah",                    category: "Theology",       usage: 156,  status: "approved",         lastUpdated: "May 19, 2026" },
  { id: "3",  arabic: "صلاة",      translit: "Salah",     creole: "lapriyè",                        category: "Worship",        usage: 102,  status: "approved",         lastUpdated: "May 18, 2026" },
  { id: "4",  arabic: "زكاة",      translit: "Zakah",     creole: "lazimona obligatwa (zakah)",     category: "Worship",        usage: 68,   status: "approved",         lastUpdated: "May 18, 2026" },
  { id: "5",  arabic: "إيمان",     translit: "Iman",      creole: "lafwa",                          category: "Theology",       usage: 245,  status: "approved",         lastUpdated: "May 17, 2026" },
  { id: "6",  arabic: "كافر",      translit: "Kafir",     creole: "moun ki refize lafwa",           category: "Theology",       usage: 134,  status: "needs_discussion", lastUpdated: "May 17, 2026", notes: "Wording under review." },
  { id: "7",  arabic: "جنّة",      translit: "Jannah",    creole: "Paradi",                         category: "Eschatology",    usage: 199,  status: "approved",         lastUpdated: "May 16, 2026" },
  { id: "8",  arabic: "جهنّم",     translit: "Jahannam",  creole: "Lanfè",                          category: "Eschatology",    usage: 121,  status: "approved",         lastUpdated: "May 15, 2026" },
  { id: "9",  arabic: "رحمن",      translit: "Ar-Rahman", creole: "Ki gen mizèrikòd anpil",         category: "Names of Allah", usage: 73,   status: "approved",         lastUpdated: "May 14, 2026" },
  { id: "10", arabic: "رحيم",      translit: "Ar-Rahim",  creole: "Ki gen pitye",                   category: "Names of Allah", usage: 71,   status: "approved",         lastUpdated: "May 14, 2026" },
  { id: "11", arabic: "نبي",       translit: "Nabi",      creole: "pwofèt",                         category: "Prophets",       usage: 86,   status: "approved",         lastUpdated: "May 13, 2026" },
  { id: "12", arabic: "رسول",      translit: "Rasul",     creole: "mesaje (Allah)",                 category: "Prophets",       usage: 110,  status: "approved",         lastUpdated: "May 13, 2026" },
  { id: "13", arabic: "شرك",       translit: "Shirk",     creole: "asosye (lòt) ak Allah",          category: "Theology",       usage: 47,   status: "needs_discussion", lastUpdated: "May 12, 2026", notes: "Comparing 3 candidate wordings." },
  { id: "14", arabic: "صبر",       translit: "Sabr",      creole: "pasyans / pèsevèrans",           category: "Ethics",         usage: 92,   status: "pending",          lastUpdated: "May 11, 2026" },
  { id: "15", arabic: "إحسان",     translit: "Ihsan",     creole: "bonte / ekselans",               category: "Ethics",         usage: 39,   status: "pending",          lastUpdated: "May 10, 2026" },
];

export const glossaryTotals = {
  total: 286,
  approved: 256,
  pending: 18,
  needsDiscussion: 12,
};
