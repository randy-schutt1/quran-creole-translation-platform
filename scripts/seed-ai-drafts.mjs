// scripts/seed-ai-drafts.mjs
//
// Batch-generate AI translation drafts for a contiguous ayah range, mirroring
// the app's requestAIDraft() write path exactly:
//   segment (status=ai_drafted) -> ai_suggestions -> translation_versions
//   (source_type=ai_generated, is_current=false) -> audit_logs.
//
// Drafts are NEVER marked current or approved — they land in the AI-drafts /
// review queue for the qualified human reviewer (the imam) to refine, the same
// way 2:1-2:2 began. This is the only thing AI is permitted to do to the text.
//
// Usage: node scripts/seed-ai-drafts.mjs <surah> <fromAyah> <toAyah>
// Idempotent: ayahs that already have an ai_generated version are skipped.

import { serviceClient } from "./_supabase.mjs";

const PROMPT_VERSION = "translation-draft-v1";

function buildMessages(arabic) {
  return [
    {
      role: "system",
      content:
        "You are assisting qualified human reviewers by drafting a Haitian Creole translation of the meanings of the Qur'an. AI drafts are suggestions only and must not imply final approval.",
    },
    {
      role: "user",
      content: `Translate the following Arabic ayah into clear, scholarly Haitian Creole (Kreyol Ayisyen).

Requirements:
- Preserve accuracy of meaning, not word-for-word literalness.
- Use clear, natural Haitian Creole suitable for a literate Haitian Muslim reader.
- Keep a respectful, scholarly tone. Avoid slang.
- Keep proper names and key Islamic terms transliterated when needed.
- If a key Islamic term has no obvious Creole equivalent, transliterate it and add a brief parenthetical gloss.
- Return only the Haitian Creole draft. No commentary, no English explanation, no surrounding quotes.

Arabic ayah:
${arabic}`,
    },
  ];
}

function readContent(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((p) => (p?.text ?? "")).join("").trim();
  }
  return "";
}

async function callOpenRouter({ apiKey, model, temperature, messages, siteUrl, appTitle }) {
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "X-OpenRouter-Title": appTitle,
  };
  if (siteUrl) headers["HTTP-Referer"] = siteUrl.startsWith("http") ? siteUrl : `https://${siteUrl}`;

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers,
    body: JSON.stringify({ model, messages, temperature, max_tokens: 1200 }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error?.message ?? `OpenRouter HTTP ${response.status}`);
  }
  const text = readContent(payload?.choices?.[0]?.message?.content).trim();
  if (!text) throw new Error("OpenRouter returned an empty response.");
  return { text, response: payload, model: payload?.model ?? model };
}

async function main() {
  const [surahArg, fromArg, toArg] = process.argv.slice(2);
  const surah = Number(surahArg);
  const from = Number(fromArg);
  const to = Number(toArg);
  if (!surah || !from || !to || from > to) {
    console.error("Usage: node scripts/seed-ai-drafts.mjs <surah> <fromAyah> <toAyah>");
    process.exit(1);
  }

  const svc = serviceClient();

  // Resolve provider config from settings (fallback to env / known defaults).
  const { data: settingsRows } = await svc
    .from("settings")
    .select("key,value")
    .in("key", ["ai_provider", "ai_model", "ai_temperature"]);
  const settings = new Map((settingsRows ?? []).map((r) => [r.key, r.value]));
  const provider = settings.get("ai_provider") ?? "openrouter";
  const model = settings.get("ai_model") ?? "openai/gpt-4.1-nano";
  const temperature = Number(settings.get("ai_temperature") ?? "0.2");

  if (provider !== "openrouter") {
    console.error(`This script supports the openrouter provider only (configured: ${provider}).`);
    process.exit(1);
  }

  // Load env for the API key.
  const { loadEnv } = await import("./_supabase.mjs");
  const env = loadEnv();
  const apiKey = env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.error("OPENROUTER_API_KEY missing in .env.local");
    process.exit(1);
  }
  const siteUrl = env.NEXT_PUBLIC_SITE_URL;
  const appTitle =
    env.NEXT_PUBLIC_APP_NAME ?? "Haitian Creole Qur'an Meanings Translation Review Platform";

  console.log(`Seeding AI drafts for ${surah}:${from}-${to} with ${provider}:${model} (temp ${temperature})\n`);

  const { data: ayahs, error: ayahErr } = await svc
    .from("ayahs")
    .select("id, surah_id, ayah_number, arabic_text")
    .eq("surah_number", surah)
    .gte("ayah_number", from)
    .lte("ayah_number", to)
    .order("ayah_number");
  if (ayahErr) throw ayahErr;

  let created = 0;
  let skipped = 0;

  for (const ayah of ayahs) {
    const ref = `${surah}:${ayah.ayah_number}`;

    // Find or create the whole-ayah segment (segment_number=1).
    let segmentId;
    const { data: existingSeg } = await svc
      .from("segments")
      .select("id")
      .eq("ayah_id", ayah.id)
      .eq("segment_number", 1)
      .maybeSingle();
    if (existingSeg) {
      segmentId = existingSeg.id;
      // Idempotency: skip if an ai_generated version already exists.
      const { data: existingAi } = await svc
        .from("translation_versions")
        .select("id")
        .eq("segment_id", segmentId)
        .eq("source_type", "ai_generated")
        .limit(1)
        .maybeSingle();
      if (existingAi) {
        console.log(`  ${ref}  SKIP (ai_generated version already exists)`);
        skipped += 1;
        continue;
      }
    }

    // Call the model.
    let gen;
    try {
      gen = await callOpenRouter({
        apiKey,
        model,
        temperature,
        messages: buildMessages(ayah.arabic_text),
        siteUrl,
        appTitle,
      });
    } catch (err) {
      console.error(`  ${ref}  ERROR (model): ${err.message}`);
      continue;
    }

    if (!segmentId) {
      const { data: newSeg, error: segErr } = await svc
        .from("segments")
        .insert({
          surah_id: ayah.surah_id,
          ayah_id: ayah.id,
          segment_number: 1,
          arabic_segment_text: ayah.arabic_text,
          sort_order: 1,
          status: "ai_drafted",
        })
        .select("id")
        .single();
      if (segErr || !newSeg) {
        console.error(`  ${ref}  ERROR (segment): ${segErr?.message}`);
        continue;
      }
      segmentId = newSeg.id;
    }

    const messages = buildMessages(ayah.arabic_text);

    // ai_suggestions row.
    const { data: sug } = await svc
      .from("ai_suggestions")
      .insert({
        segment_id: segmentId,
        suggestion_type: "translation_draft",
        provider: "openrouter",
        model: gen.model,
        prompt_version: PROMPT_VERSION,
        input_payload: { arabic: ayah.arabic_text, messages, temperature },
        output_payload: { response: gen.response },
        suggested_text: gen.text,
        confidence: 0.85,
        status: "drafted",
      })
      .select("id")
      .single();

    // Next version number.
    const { data: maxRow } = await svc
      .from("translation_versions")
      .select("version_number")
      .eq("segment_id", segmentId)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    const versionNumber = (maxRow?.version_number ?? 0) + 1;

    const { error: insErr } = await svc.from("translation_versions").insert({
      segment_id: segmentId,
      version_number: versionNumber,
      source_type: "ai_generated",
      haitian_creole_text: gen.text,
      change_reason: `AI draft via openrouter:${gen.model}`,
      ai_confidence: 0.85,
      is_current: false,
    });
    if (insErr) {
      console.error(`  ${ref}  ERROR (version): ${insErr.message}`);
      continue;
    }

    await svc.from("audit_logs").insert({
      actor_id: null,
      action: "generated_ai_draft",
      object_type: "segment",
      object_id: segmentId,
      metadata: {
        surah,
        ayah: ayah.ayah_number,
        suggestionId: sug?.id ?? null,
        versionNumber,
        provider: "openrouter",
        model: gen.model,
        promptVersion: PROMPT_VERSION,
        length: gen.text.length,
        seededBy: "scripts/seed-ai-drafts.mjs",
      },
    });

    console.log(`  ${ref}  OK  v${versionNumber}: ${gen.text}`);
    created += 1;
  }

  console.log(`\nDone. Created ${created} draft(s), skipped ${skipped}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
