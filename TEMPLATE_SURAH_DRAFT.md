# Surah Draft Template — Creole Translation House Style

**Use this file every time we draft a new surah.** It encodes the reviewing sheikh's
method, reverse-engineered from his approved Al-Baqarah 1–139 (see
`SHEIKH_STYLE_FEEDBACK_2026-06.md`). Goal: hand him a draft so close to his voice
that he edits *meaning*, not *mechanics* — closing the loop and speeding the process.

The drafting model is **Claude Opus 4.8, in-session** (no API cost — see
`scripts/load-creole-drafts.mjs`). AI only ever produces `ai_generated` drafts;
never `current`, never `approved`. The imam refines and approves.

---

## ✅ Locked conventions (sheikh decision, 2026-06-28)

- **D1 — Prophet/proper names: FRENCH-ONLY.** Use the familiar French/Biblical form (Creolized), drop the Arabic transliteration: **Moyiz, Abraham, Jezi, Mari, Jakòb, Izarak, Salomon**. Names with no French equivalent stay transliterated: **Mouhammad** (also Harout, Marout).
- **D2 — Orthography (sheikh-confirmed 2026-06-28).** Pronoun/particle proclitic contractions take an **apostrophe**: **`n'ap`, `l'ap`, `m'ap`, `k'ap`, `t'ap`, `y'ap`, `w'ap`, `s'ap`**. **EXCEPTION:** the negative `pa` stays **spaced** — **`p ap`** (NOT `p'ap`), his explicit call. The deictic `-a` stays **spaced** — **`tè a`** (not `tè-a`). Apostrophes also stay inside transliterations (`Kor'an`, `Ka'aba`) and `al-` terms (`al-Kitab`, `al-asbat`).

**Still to settle with the sheikh at end of Baqarah** (do NOT block Al-Imran drafting on these — just flag affected verses):
- Whether **angels** (Jibril→Gabriel? Mikal→Michel?) and **place-names** (Maqam Ibrahim→Maqam Abraham?) are exempt from French-only.
- Names new to Al-Imran where French-only is awkward: **Imran** (surah's namesake; "Amram" is obscure), **Yahya** (French "Jean" collides with Creole *jan* = "manner"), **Zakariya** ("Zacharie"). Draft keeps the Arabic for these and flags them.
- Whether to retro-normalize approved Baqarah (script ready: `scripts/normalize-approved.mjs`).

---

## 1. Meaning

- Translate the **meaning**, Saheeh-International manner — accuracy over word-for-word. Reject literal calques (e.g. NOT "soumèt figi l" / submit his face → use "obeyi ak Allah antyèman").
- Audience: a literate Haitian Muslim. Respectful, scholarly, slightly **oral/sermon** register. No slang.
- **Triangulate two references** (both already in the DB per ayah — feed them into the draft):
  - **Saheeh International (EN)** → sentence *structure* + the `[ ]` interpolations.
  - **Hamidullah (FR)** → the *voice*. When in doubt about phrasing, track Hamidullah.

## 2. Fixed terminology (mandatory — never drift)

| Concept | Use | Notes |
|---|---|---|
| Divine name | **Allah** | NEVER "Bondye" |
| Rabb | **Senyè** | "Senyè nou an" |
| salat | **fè priyè … (As-Salat)** | his settled form; NOT "etabli lapriyè" |
| zakat | **zakat (charite obligatwa)** | |
| taqwa | **pyete** / "lakrentif pou Allah" | |
| Paradise | **Paradi** / **Jaden (Paradi)** | |
| Hell-fire | **Dife** / **Dife a**; **Lanfè (Jahim)** | |
| khalifa | **ranplasan (khalifa)** | |
| Ruh al-Qudus | **Sentespri a** | he replaced "Lespri Sen (Ruh al-Qudus)" |
| those who submit | **moun ki soumèt (Mizilman)** | keep "soumèt" for islām/muslim specifically |
| Ka'aba | **Kay la (Ka'aba)** | |
| Ahl al-Kitab | **Moun Liv la (Ahl al-Kitab)** | |
| Qur'an | **Kor'an an** | |
| Scripture / Torah | **Liv la** / **Lekriti a** | |
| Resurrection | **Jou Rezirèksyon an** | |
| Satan(s) | **dyab la (shaytan)** / **dyab yo (shaytan yo)** | never `Satan (Chaytan)` (normalized out of 1–11 on 2026-09-25) |
| The Prophet | **Mouhammad** | never Muhammad / Mohammad (2026-09-25) |
| Divine Names (one word each) | **Padonè** (al-Ghafūr) · **Plen Mizèrikòd** (ar-Raḥīm) · **Saj** (al-Ḥakīm) · **Pwisan** (al-ʿAzīz) · **Konnen** (al-ʿAlīm) · **Tande** (as-Samīʿ) · **byen Enfòme** (al-Khabīr) · **Aksepte repantans** (at-Tawwāb) · **Pasyan** (al-Ḥalīm) · **sevè nan chatiman** · **rapid nan fè kont** · **Diy pou lwanj** (al-Ḥamīd) | locked 2026-09-25 across 1–11; connectors (Li / e / toujou for *kāna*) follow the Arabic. NOT Padonnen, Ki Gen Mizèrikòd, Pisan, Li Gen Sajès, byen okouran |
| Name-pair syntax | *inna Allāha X Y* → **Allah X, Y** (`Allah Padonè, Plen Mizèrikòd`); *innahu huwa* / *wa huwa* → **se Li ki X, ki Y**; *kāna* → **toujou** | NEVER `se Sila ki X, ki Y` — the approved corpus never uses it (aligned out of drafts 13–28 on 2026-09-26) |
| More Names (approved 1–11) | **Konpatisan** (ar-Raʾūf) · **Endiljan** (al-ʿAfuww) · **Sibtil** (al-Laṭīf) · **Vas (san limit)** (al-Wāsiʿ) · **Wè tout bagay** (al-Baṣīr in a pair) · **Fò** (al-Qawiyy) · **pa bezwen anyen** (al-Ghanī) · **Jenere** (al-Karīm) · **Kapab** (al-Qadīr alone; *ʿalā kulli shayʾin qadīr* = `gen pouvwa sou tout bagay`) · **Pi Wo a … Pi Gran an** (al-ʿAliyy al-Kabīr/ʿAẓīm) · ar-Raḥmān = **Sila ki Gen Anpil Mizèrikòd la** | basmala quoted inside a verse (27:30) = 1:1 word for word |
| al-Ākhira | **lavi aprè a**; *ad-dār al-ākhira* = **Kay lavi aprè a** | never `lòt lavi a` (0× approved; 19 drafts aligned 2026-09-26) |
| taqwā (verb) | **gen lakrentif pou Allah** / **pou Li** | never `gen krent Allah` for the taqwā root (0× approved vs 78× lakrentif); `krent` stays available for *khashya*/*khawf* |
| *lā ilāha illā huwa* | **pa gen okenn divinite apa de Li** (… apa de Mwen / apa de Ou) | approved majority 8 of 12 |
| *kun fa-yakūn* | **«Fèt», epi li fèt** | approved 2:117, 3:59, 6:73 |
| *al-ghābirīn* (Lot's wife) | **moun ki te estèmine yo** | the sheikh's own edit at 7:83 |
| *yaʿlamu mā bayna aydīhim wa mā khalfahum* | **Li konn tout pase yo epi Li konn fiti yo** | as approved at 2:255 |
| Recurring refrains (approved 1–11) | *wa kāna dhālika ʿalā Allāhi yasīrā* = **E sa, pou Allah, se fasil** (4:30, 4:169) · *kafā billāhi ḥasībā* = **Allah sifi kòm Kontab** (4:6) · *bimā taʿmalūna baṣīr* = **Allah wè sa n'ap fè** (lowercase `wè`; `Wè tout bagay` only in the Name pair) · *lā yajidūna … waliyyan wa lā naṣīrā* = **yo p ap jwenn, apa de Allah, ni pwotektè ni sekourè** (4:173) · *qawlan sadīdā* = **pawòl ki jis** (4:9) · *fāza fawzan ʿaẓīmā* = **reyisi yon gwo reyisit** (4:73) · *mīthāqan ghalīẓā* = **angajman solanèl** (4:21) · *yuʾdhūna an-nabiyy* = **fè Pwofèt la mal** (9:61; with Allah as object use `ofanse`) · mahr = **dòt (mahr)** (4:24–25) | aligned in drafts 32–34 on 2026-09-26 |
| More refrains (approved 1–11) | *wa ilayhi turjaʿūn* = **se vè Li n'ap retounen** (2:28, 10:56) · *wa ilā Allāhi turjaʿu al-umūr* = **E se vè Allah tout bagay ap retounen** (2:210) · *lā taziru wāziratun wizra ukhrā* = **okenn moun p ap pote chay yon lòt** (6:164) · *ʿalīmun bimā yafʿalūn* = **Allah konnen sa y'ap fè** (lowercase; the Name `Konnen` only in a Name pair) · *qādir ʿalā an* + verb = **gen pouvwa pou** (6:37, 6:65; `Kapab` only for al-Qadīr alone) · *arsalnāka bil-ḥaqqi bashīran wa nadhīrā* = **ak laverite kòm yon pòtè bòn nouvèl e yon avètisè** (2:119) · *jahda aymānihim* = **fè sèman pi solid yo nan non Allah** (6:109) · *fa-hal yanẓurūna illā* = **èske y'ap tann yon lòt bagay sof** (7:53) · *az-zubur* = **Sòm yo (Zabur)** (3:184; *az-Zabūr* given to David = **Sòm yo (Zabur)** everywhere — Randy 2026-11-30; 4:163, 17:55, 21:105 aligned. *az-Zubur* meaning earlier scriptures in general, 54:43, stays `Liv yo`) · ash-Shakūr/ash-Shākir = **Rekonesan** (2:158, 4:147) · *dhurriyya* = **desandan** vs *ābāʾ* = **zansèt** (6:87, 7:173) | aligned in drafts 35–38 on 2026-09-26 |
| More refrains (approved 1–12) | *rabb al-ʿālamīn* = **Senyè lemonn yo** (11× approved; `Senyè tout mond yo` only at 1:2) · *ʿazīzun dhū intiqām* = **Pwisan, se Li ki gen pouvwa pou pini** (his edit at 3:4; never `vanjans` for Allah) · *qurʾānan ʿarabiyyan* = **yon Kor'an an [lang] arab** (his edit at 12:2) · *umirtu* = **yo kòmande m** (6:14, 10:72) · *ḥabiṭa ʿamaluhum* = **zèv yo pèdi tout valè** (6:88) · *mā qadarū Allāha ḥaqqa qadrihi* = **yo pa t apresye Allah nan jis valè Li** (6:91) · *istawā ilā as-samāʾ* = **Li fikse vè syèl la** (2:29; *ʿalā al-ʿarsh* stays `Li etabli Li sou Twòn nan (istawa)`) · *fa-annā tuṣrafūn* = **Alò, kijan nou detounen konsa?** (his edit at 10:32) · *lanā aʿmālunā wa lakum aʿmālukum* = **aksyon pa nou pou nou, aksyon pa ou pou ou** (2:139) · *ʿadāwa* = **lènmiti** · *umm al-qurā* = **Manman Vil yo (Lamèk)** (6:92) · al-ʿAzīz al-ʿAlīm after a noun = **Sila a ki Pwisan, ki Konnen** (6:96) · *yalʿabūn* = **y'ap amize tèt yo** (6:91) · spelling **padonnen** (never `padone`) · gloss **(mekreyan yo)**, never `enkredil yo` · Ḥā-Mīm openings: **Ha, Mim.** / *wa-l-kitābi al-mubīn* = **Pa Liv ki klè a!** / *tanzīl al-kitāb … al-ʿazīz al-ḥakīm* = 39:1 word for word · 51:58 Names: **ki Bay pwovizyon (ar-Razzaq), ki Mèt fòs la, ki Solid (al-Matin)** · *zawjayn* = **an koup** (6:143) · spelling **pwostènasyon**, **esteril** | aligned in drafts 39–51 (2026-09-28/29) |
| More refrains (approved 1–13) | **jinn** (never `djinn`; 7× approved) · Noah = **Noe** (7:59, 11:25) · *alā inna* = **Ebyen wi!** (11:5, 10:62; 9× approved, not `Atansyon!`) · *yuḥyī wa yumīt* = **bay lavi … bay lanmò** (2:258, 7:158; never `fè mouri`) · *fa-bi-ayyi ālāʾi rabbikumā tukadhdhibān* = **Alò, kiyès nan byenfè Senyè nou de a n'ap demanti?** (55, 31×) · *sabbaḥa lillāhi mā fī s-samāwāti wa(-mā fī) l-arḍ* = **Tout sa ki nan syèl yo ak tout sa ki sou tè a glorifye Allah.** (57:1 = 59:1) · *wa laqad yassarnā al-Qurʾāna lidh-dhikr* = 54:17 word for word · *fa-sabbiḥ bismi rabbika l-ʿaẓīm* = **Konsa, glorifye non Senyè ou a, Sila ki Pi Gran an.** (56:74 = 96) · *ʿaql/aḥlām* = **entèlijans** (never `lespri` = spirits/lwa) · in *a-antum … am naḥnu* contrasts the divine side is **Nou (Allah)** (56:59/64/69/72 — a capital letter alone is lost when read aloud) · Medina as *ad-dār* = **peyi a (Medin)**, never `Kay la` (= Ka'aba) | aligned in drafts 52–59 (2026-10-03) |
| More refrains (approved 1–13) | Lot = **Lout** (9× approved; `Lot` slipped into 53:53 and 69:9) · angel = **Gabriel** (2:97–98; decided for the whole corpus 2026-11-30) · *a-faʾamintum an* = **an sekirite ke … p ap …** (7:97–98; not `pou … pa`) · *innā ilā rabbinā rāghibūn* = **se vè Senyè nou dezi nou ye** (9:59) · *ghilāẓ* = **rèd** (9:73; `di` reads as "say") · *kūnū* = **vin …** (3:79) · *yā ayyuhā n-nabiyy* = **O Pwofèt!** · *yusabbiḥu* openings (62:1, 64:1) = `Tout sa ki nan syèl yo ak tout sa ki sou tè a ap glorifye Allah` · *wa mā adrāka* = `E/Epi kisa ki fè ou konnen sa … a ye?` · in quoted speech where both sides are `nou` (60:4), mark the addressees `nou [pèp nou an]` | aligned in drafts 60–69 (2026-10-03) |
| More refrains (approved 1–13) | *waylun yawmaʾidhin lil-mukadhdhibīn* = **Malè, jou sa a, pou moun ki demanti yo!** (77, 10×; 52:11 with *fa-* `Konsa, …`) · *fa-lā uqsimu* = **Ebyen non! Mwen sèmante sou …** (56:75, 69:38, 70:40); bare *lā uqsimu* = **Non! Mwen sèmante sou …** (75:1) · *mashīʾa* *wa mā tashāʾūna illā an yashāʾa Allāh* = **E nou menm, nou pa vle [anyen], sof si Allah vle** (76:30; 81:29 to follow) · *ittakhadha ilā rabbihi sabīlā* = **pran yon chemen ki mennen vè Senyè li** (73:19 = 76:29) · *khālidīna fīhā abadā* = **kote y'ap rete pou toutan** (4:169) · *kayd* = **konplo** (7:195, 12:5) · *yā ayyuhā l-muzzammil / l-muddaththir* = **O ou menm ki vlope nan rad ou! / ki kouvri ak rad ou!** · `ògèy` (never `lògèy`) · scowl = **mare figi** (`figi l vin di` → "say") · a quote inside the Prophet's «…» (72 jinn, 71 Noe's report) nests in **‹ ›** | aligned in drafts 70–77 (2026-10-03) |
| His edits in 14–20 (2026-10-26) | *ikhtilāf* — never `diverje` (0× approved; he replaced it 5×): *yaḥkumu baynahum fīmā kānū fīhi yakhtalifūn* = **sou sa yo te opoze a** (his 16:124), *alladhī khtalafū fīh* = **sa yo diskite sou li a** (16:39, 16:64) · *ittakhadha waladan* = **gen yon pitit**, not `pran` (his 18:4, 19:88, 19:92; 10:68 and 19:35 still say `pran`, ask him) · *man fī s-samāwāti wa-l-arḍ* (heavens **and** earth) = **tout sa ki nan syèl yo ak sou tè a** (13:15, his 17:55); *man fī l-arḍ* alone (people) stays **moun ki sou tè a** (10:99, 14:8) · *lā yaqdiru ʿalā shayʾ* = **pa kapab fè anyen**, never `pa kapab anyen` (his 16:73/75/76) · *qabas/jadhwa* = **mòso bwa dife**, never `tizon` (his 20:10) · *muftarin* = **moun k'ap bay manti** (his 16:101) · spelling **pyete** (never `pite`) | from the sheikh's 168 hand edits in Surahs 14–20 |
| His edits in 21–36 (2026-11-30) | Divine "best of" (*khayr ar-rāziqīn / ar-rāḥimīn / al-munzilīn*) = **pi bon nan Sila k'ap bay pwovizyon yo / Sila ki gen mizèrikòd yo**, never `moun` (his 22:58, 23:29, 23:72, 23:109, 23:118); *aḥsan al-khāliqīn* = **pi bon nan kreyatè** (23:14) · *yubdiʾu … yuʿīduhu* = **kòmanse … epi k'ap refè l**, never `repete` (his 27:64, 29:19, 30:11, 30:27; = 10:4) · *yabsuṭu r-rizqa … wa yaqdiru* = **elaji pwovizyon … e Li redwi [li]** (his 29:62, 30:37, 34:36; approved 13:26, 17:30, 34:39 still `limite`) · *tabāraka lladhī* = **Beni Sila ki …** (his 25:1, 25:10; 25:61 still `Beni se Sila`); *tabāraka llāhu rabbu l-ʿālamīn* = **Beni se Allah, Senyè lemonn yo** (7:54) · *innī lakum rasūlun amīn* = **mwen se yon mesaje ki merite konfyans nou** (26, 5×) · *wa mā kāna aktharuhum muʾminīn* = **men pifò nan yo pa t kwè** (26: he removed `t'ap` 8×, spelling it `pat`; D2 form is `pa t`) · *wa lā hum yustaʿtabūn* = **ni yo p ap mande yo peye amann** (his 30:57) · *yubʿathūn* (Resurrection) = **resisite**, not `leve` (his 23:100, 27:65) · *nuṭfa* = **gout espèm** (16:4, 18:37, 23:13–14, 35:11) · *istaḍʿafa* (verb) = **maltrete**, not `peze` (his 28:4–5) · *ka-l-muhl* = **tankou metal ki fonn** (18:29) · *wa lladhīna hum li-amānātihim wa ʿahdihim rāʿūn* = 23:8 word for word · *aṭṭaliʿa ilā ilāhi mūsā* = **pou m ka monte gade Dye Moyiz la** (28:38) · *lā yukhlifu llāhu waʿdahu* = **Allah pa janm manke nan pwomès Li** (30:6) · *wa huwa kaẓīm* = **e l'ap toufe ak kòlè li** (16:58) · *am yaqūlūna ftarāhu* = **«Li (Mouhammad) envante l»** (10:38, his 32:3) · idols called on besides Allah = **sa** / **bagay**, never `moun` (his 22:73, 28:62) · *umma wāḥida* = **kominote** (his 21:92, 23:52) · *innahu ṭaghā* = **li depase tout limit** (his 20:24) | from the sheikh's 244 hand edits in Surahs 21–36; carried into drafts 37–85 by `2026-11-30-sheikh-patterns-21-36*.json` |
| Approved wording up to 56:60 (2026-12-31) | *yūliju l-layla fī n-nahār* = **fè nwit la antre nan jounen an, e … jounen an antre nan nwit la** (22:61, 31:29; only 3:27 has `lannwit … lajounen`) · *faḍl Allāh* = **favè Allah**, not `gras Allah` (48:29, 12:38) · *ibtighāʾ* = **chache**, not `chèche` · **louvri**, never `ouvri`; *sharaḥa ṣadr* = **louvri lestomak** (16:106, 39:22) · *kitāb* as the record of deeds = **rejis**, not `liv (dosye zèv)` (17:13, 17:71, 45:28) · *al-qamar* = **lalin nan** · *illā* = **sof**, not `eksepte`; *illā lladhīna āmanū wa ʿamilū ṣ-ṣāliḥāt* = **sof moun ki kwè yo e ki fè bon zèv yo** (38:24) · *inna lladhīna āmanū … lahum jannāt* = **moun ki kwè yo e ki fè bon zèv yo — gen pou yo Jaden …** (31:8) · *al-insān* = **lòm**, not `lèzòm` (17:83, 50:16) · *al-fujjār / al-fajara* = **mechan yo**, not `malfektè` (38:28) · *al-arāʾik* = **kabann ki dekore**, not `bèl divan` (18:31, 36:56) · *niʿmat rabbika* = **favè Senyè ou**, not `benediksyon` (52:29) · *fa-innamā hiya zajratun wāḥida fa-idhā hum* = **Se yon sèl gwo kri ase, e men yo …** (37:19; never `vwala`) · *in huwa illā dhikrun lil-ʿālamīn* = **Se sèlman yon rapèl pou lemonn** (38:87) · *fa-aqbala baʿḍuhum ʿalā baʿḍ* = **Konsa, yo vire youn sou lòt** (37:50) · *qutila* + people = **Ke … peri** (51:10) | same Arabic, same Creole; carried into drafts 57–114 by `2026-12-31-sheikh-patterns-37-56*.json` |
| Quotation close | **».** (period outside); `?»` / `!»` take no extra period; nested **‹ ›** | 391:67 in the corpus before the 2026-09-25 pass |
| angels | **Gabriel** (never `Jibril`), **Michel** (never `Mikal`, 2:98) | **Decided by Randy 2026-11-30:** Gabriel throughout. Approved 16:102, 19:17, 19:24, 19:64, 20:96, 21:91, 26:193 and drafts 53:5/13 changed that day; `audit-surah.mjs` flags `Jibril`/`Mikal` (`style-angel-name`). Mouhammad confirmed the same day |
| hanif | **dwat (hanif)** | + note: "vire nèt soti nan fo dye pou monoteyis pi" |

**General rule for Islamic terms:** transliterate + brief Creole gloss in parentheses **on first use** (e.g. `Tawaf (toune)`, `sibgha (mak)`, `asbat (desandan yo)`).

## 3. Clarification typography

- **Square brackets `[ ]`** = words inserted to complete the sense (Saheeh style): `[Sonje] lè…` for "[Mention] when…". Keep these verbatim where the AI/Saheeh has them.
- **Parentheses `( )`** = brief tafsir/explanatory gloss: `maladi (dout ak ipokrizi)`.
- Light amplification welcome; do **not** over-explain.

## 4. Register & punctuation

- **«guillemets»** for direct speech. NEVER English `"…"` curly quotes.
- **Capitalize** divine pronouns/possessives: **Li, Nou, Mwen, Ou, Senyè** (when they refer to Allah).
- **"Anverite…"** opener for *inna* emphasis.
- **Opening conjunction** where the Arabic begins with *wa* / connective: start the ayah with **E…**, **Men…**, or **Ebyen…** (he adds these constantly).
- **Vocative "O"** in supplication: **"O Senyè nou!"**, **"O Senyè mwen!"**.
- Expressive **"!"** is in-register on exclamatory verses — use sparingly, like he does.
- **Tense follows the Arabic (his 14–20 edits):** a completed past is **`te`**, a plain statement is **`yo` / `Nou` / `Li`** —
  keep `t'ap` / `y'ap` / `N'ap` / `L'ap` for an ongoing or future action only (15:81 `yo te vire do`, 16:96 `aksyon yo te fè`,
  16:101 `sa Li fè desann`, 17:57 `yo espere … yo pè`, 17:60 `Nou menase yo`). This is about tense; D2 spelling is unchanged.
- **Tense, the other direction (his 21–36 edits):** the result of a condition (*law* / *in nashāʾ*) takes **`t'ap` / `pa t'ap`**
  (35:45 `Si Allah t'ap pini`, 36:43 `pa t'ap gen pèsonn`); a promised or lasting outcome takes **`ap`** (25:71 `l'ap tounen`,
  28:60 `l'ap dire`, 33:71 `l'ap reyisi`, 35:6 `l'ap rele`); *kāna* + participle stays past (26 refrain `pa t kwè`).
- **Inability is `pa ka`:** when the Arabic denies capacity (idols that cannot harm or help, the dead who cannot be made to
  hear), he adds **`ka`** (22:12 `pa ka fè l mal`, 27:80 `ou p ap ka fè mò yo tande`, 28:9 `yo pa t ka konprann`, 30:40).
- **Divine causation:** when Allah makes something happen, he adds **`pa gras Li`** (16:9 `se Allah pa gras Li k'ap montre`,
  16:10 `pa gras Li fè pouse plant`).
- **Short sentences:** split a long chained clause at the Arabic's own break — `, e` → `. E` (14:37), and a second question
  gets its own `?` (19:98 `Èske ou wè …? Oswa èske …?`).
- **Speaker check:** inside Allah's own speech a bracketed object is **`[Mwen]`**, not `[Allah]` (his 20:44).
- **Name what the Arabic names, nothing more:** no added identities (15:90 *al-muqtasimīn* = `moun ki te jire`, not
  `Jwif ak Kretyen`); he removes glosses he finds unneeded (`(Lamèk)` at 16:112, `(pwofèt yo)` at 16:84). For ʿĪsā as an
  infant (19:27–30) he writes **`bebe a`**.

## 5. Orthography (clean = fewer of his passes)

- Apply **D2** uniformly: apostrophe contractions `n'ap`/`l'ap`/`k'ap`/`t'ap`/`y'ap`/`m'ap`/`w'ap`/`s'ap`; but `p ap` spaced and `tè a` spaced.
- **No French spellings:** `chanje` not "change", `lyen` not "lien", `pasyon` not "passion".
- **Zero** typos, double spaces, stray `=`/`.`, or random mid-word capitals. The draft must be mechanically spotless — *his* step is where noise enters, so ours must not add any.

## 6. Flag the loaded verses

Set `flag_for_imam: true` **and** write a one-line Creole `note` whenever an ayah carries
ʿaqīda / fiqh weight. Pre-seed the note so he doesn't re-derive it. Known triggers seen so far:
`istawa` (keep literal, no ta'wil), `kursi`, `sihr`/magic, `Ruh al-Qudus`, `sibgha`, `hanif`,
divine attributes, anything where Creole word-choice changes doctrine, and genuine Creole
ambiguity (e.g. `nou` = "we" vs "you-pl", as in 2:139).

---

## 7. Output shape (per `scripts/data/TRANSLATION_GUIDE.md`)

Author drafts as JSON, then load with `node scripts/load-creole-drafts.mjs <file.json>`:

```json
{
  "surah_number": 3,
  "ayahs": [
    {
      "ayah_number": 1,
      "arabic": "…",
      "creole": "…draft following §1–§6…",
      "notes": "Creole note IF sensitive; else omit",
      "confidence": 0.92,
      "flag_for_imam": false
    }
  ]
}
```

- Never write over an `approved`/`final_locked` segment (the loader refuses; don't fight it).
- One Opus draft per ayah is enough — he expects to do the human pass.

---

## 8. Pre-load self-check (run mentally before saving)

- [ ] Allah everywhere? Senyè for Rabb?
- [ ] Prophet names follow **D1**? Islamic terms transliterated + glossed on first use?
- [ ] `[ ]` for sense-completion, `( )` for tafsir? «guillemets» for speech?
- [ ] Divine pronouns capitalized? Opening conjunction where Arabic has *wa*?
- [ ] Phrasing checked against Hamidullah (FR) + Saheeh (EN)?
- [ ] **Mechanically spotless** — no French spellings, no stray capitals/spaces/English words?
- [ ] Sensitive verse → `flag_for_imam: true` + Creole note?
- [ ] **Same Arabic as an approved verse → the approved wording.** Search the approved corpus for the
      phrase (refrains, prophet stories retold in 7/10/11 ↔ 20/26/27/28) before phrasing it fresh.
- [ ] **Recurring draft defects found in the 13–28 pre-review (2026-09-26)** — none may appear:
  - A gloss after the wrong word: `(Mouhammad)` goes right after **ou** (or a leading `[O Mouhammad]`),
    never after `yo`, an object, or `Kor'an an`.
  - Passive Arabic read as active in Creole: *wa hum yukhlaqūn* is `yo menm se kreyati`, NOT `yo menm yo kreye`;
    passive warnings need `resevwa avètisman`; `t'ap detwi` → `t'ap vin detwi`.
  - A sentence-initial `Nou` right after a divine `Nou` when the Arabic means "you" (27:60, 16:66, 20:135):
    rephrase or gloss `nou menm` / `Nou (Allah)`.
  - Missing verb after `ka` / `vle` / `pou … pami` (`ka vin`, `vle vin`, `fè pati`).
  - Creole false friends: `imb` (→ **enb**), `kòt an fè` (armor = **rad an fè**), `malere` = poor (distressed =
    **soufri**, disappointed = **desi**), `fè yon tou` = go for a walk (tower = **bati yon tou wo**),
    `ansent de li` (→ `ansent pitit la`), French `à` (→ **pou** / **bay**), `konni` (→ **koni**).

> When D1 and D2 are answered by the sheikh, update §0/§5, bump
> `TRANSLATION_DRAFT_PROMPT_VERSION` in `lib/ai/prompts.ts` to match, and this
> template becomes the single source of truth for every remaining surah.
