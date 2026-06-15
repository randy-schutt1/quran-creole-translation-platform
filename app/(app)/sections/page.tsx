import { PageHeader } from "@/components/shared/page-header";
import { getBookConfig } from "@/lib/book/config";
import { getReaderSurahIndex } from "@/lib/db/reader";
import { SectionEditorClient } from "@/components/book/section-editor-client";

export const dynamic = "force-dynamic";

export default async function SectionEditorPage() {
  const [config, idx] = await Promise.all([getBookConfig(), getReaderSurahIndex()]);

  const surahs = (idx.length
    ? idx
    : Array.from({ length: 114 }, (_, k) => ({
        surahNumber: k + 1,
        nameTransliteration: `Surah ${k + 1}`,
        nameEnglish: "",
        ayahCount: 0,
      }))
  ).map((s) => ({
    number: s.surahNumber,
    nameTransliteration: s.nameTransliteration,
    nameEnglish: s.nameEnglish,
    ayahCount: s.ayahCount,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Section Editor"
        subtitle="Edit the Clear-Quran-style section titles printed inside each surah — choose a surah, see every section's ayah range, and translate or adjust the title."
      />
      <SectionEditorClient initialConfig={config} surahs={surahs} />
    </div>
  );
}
