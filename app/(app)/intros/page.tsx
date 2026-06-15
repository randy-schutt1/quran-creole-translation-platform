import { PageHeader } from "@/components/shared/page-header";
import { getBookConfig } from "@/lib/book/config";
import { getReaderSurahIndex } from "@/lib/db/reader";
import { IntroEditorClient } from "@/components/book/intro-editor-client";

export const dynamic = "force-dynamic";

export default async function IntroEditorPage() {
  const [config, idx] = await Promise.all([getBookConfig(), getReaderSurahIndex()]);

  const surahs = (idx.length
    ? idx
    : Array.from({ length: 114 }, (_, k) => ({
        surahNumber: k + 1,
        nameTransliteration: `Surah ${k + 1}`,
        nameEnglish: "",
        revelationPlace: null,
        ayahCount: 0,
      }))
  ).map((s) => ({
    number: s.surahNumber,
    nameTransliteration: s.nameTransliteration,
    nameEnglish: s.nameEnglish,
    revelationPlace: s.revelationPlace,
    ayahCount: s.ayahCount,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Intro Editor"
        subtitle="Translate and edit each surah's introduction — the “This Meccan/Medinian sûrah…” paragraph that gives the reader context before the verses begin."
      />
      <IntroEditorClient initialConfig={config} surahs={surahs} />
    </div>
  );
}
