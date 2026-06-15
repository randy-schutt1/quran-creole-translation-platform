// lib/book/juz.ts
//
// Static juz → name map (Arabic juz names by their opening words). Universal —
// safe to import from both client and server code.

export const JUZ_NAMES: Record<number, string> = {
  1: "Alif Lām Mīm", 2: "Sayaqūl", 3: "Tilka ar-Rusul", 4: "Lan Tanālū", 5: "Wal-Muḥṣanāt",
  6: "Lā Yuḥibbu-llāh", 7: "Wa Idhā Samiʿū", 8: "Wa Law Annanā", 9: "Qāla al-Malaʾ", 10: "Wa Iʿlamū",
  11: "Yaʿtadhirūn", 12: "Wa Mā Min Dābbah", 13: "Wa Mā Ubarriʾu", 14: "Rubamā", 15: "Subḥāna-lladhī",
  16: "Qāla Alam", 17: "Iqtaraba", 18: "Qad Aflaḥa", 19: "Wa Qāla-lladhīna", 20: "Aman Khalaq",
  21: "Utlu Mā Ūḥiya", 22: "Wa Man Yaqnut", 23: "Wa Mā Liya", 24: "Fa-man Aẓlam", 25: "Ilayhi Yuraddu",
  26: "Ḥā Mīm", 27: "Qāla Famā Khaṭbukum", 28: "Qad Samiʿa-llāh", 29: "Tabāraka-lladhī", 30: "ʿAmma",
};
