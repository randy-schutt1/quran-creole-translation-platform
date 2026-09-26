"use server";

import { revalidatePath } from "next/cache";
import { recordAudit } from "@/lib/audit";
import { hasRole } from "@/lib/auth/roles";
import { saveBookConfig } from "@/lib/book/config";
import { normalizeBookConfig, type BookConfig } from "@/lib/book/types";

export interface SaveBookResult {
  ok: boolean;
  message: string;
}

export async function saveBookConfigAction(config: BookConfig): Promise<SaveBookResult> {
  if (!(await hasRole("admin", "reviewer"))) {
    return { ok: false, message: "Forbidden: editing the book config isn't available for your role." };
  }
  const normalized = normalizeBookConfig(config);
  const result = await saveBookConfig(normalized);

  if (result.ok) {
    await recordAudit({
      actorId: null,
      action: "book_config_saved",
      objectType: "setting",
      metadata: {
        title: normalized.title,
        sectionScheme: normalized.sectionScheme,
        contentSource: normalized.contentSource,
        parts: normalized.parts.length,
        frontMatter: normalized.frontMatter.length,
      },
    });
    revalidatePath("/book");
  }

  return result;
}
