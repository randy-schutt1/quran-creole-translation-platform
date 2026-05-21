// lib/db/glossary.ts
import "server-only";
import { SUPABASE_ENABLED } from "@/lib/supabase/config";
import { createServiceRoleClient } from "@/lib/supabase/server";
import {
  glossary as mockGlossary,
  glossaryTotals as mockGlossaryTotals,
  type GlossaryTerm,
} from "@/lib/mock/glossary";

export type { GlossaryTerm };
export type GlossaryTotals = typeof mockGlossaryTotals;

const categoryMap: Record<string, GlossaryTerm["category"]> = {
  core_beliefs: "Theology",
  names_of_allah: "Names of Allah",
  worship: "Worship",
  key_concepts: "Theology",
  people_and_prophets: "Prophets",
  afterlife: "Eschatology",
  legal_terms: "Ethics",
  other: "Ethics",
};

const statusMap: Record<string, GlossaryTerm["status"]> = {
  approved: "approved",
  pending_review: "pending",
  needs_update: "needs_discussion",
  deprecated: "hidden",
  hidden: "hidden",
};

export async function getGlossary(): Promise<GlossaryTerm[]> {
  if (!SUPABASE_ENABLED) return mockGlossary;
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("glossary_terms")
    .select("id, arabic_term, transliteration, haitian_creole_standard, category, status, notes, updated_at")
    .order("updated_at", { ascending: false });
  if (error || !data || data.length === 0) {
    if (error) console.warn("[db.getGlossary] supabase error — falling back to mock", error.message);
    return mockGlossary;
  }
  type GTRow = {
    id: string;
    arabic_term: string;
    transliteration: string | null;
    haitian_creole_standard: string;
    category: string | null;
    status: string;
    notes: string | null;
    updated_at: string | null;
  };
  return (data as unknown as GTRow[]).map((g) => ({
    id: g.id,
    arabic: g.arabic_term,
    translit: g.transliteration ?? "",
    creole: g.haitian_creole_standard,
    category: g.category ? (categoryMap[g.category] ?? "Theology") : "Theology",
    usage: 0,
    status: statusMap[g.status] ?? "pending",
    lastUpdated: g.updated_at?.slice(0, 10) ?? "—",
    notes: g.notes ?? undefined,
    categoryKey: (g.category ?? "other") as GlossaryTerm["categoryKey"],
    statusKey: (g.status ?? "pending_review") as GlossaryTerm["statusKey"],
  }));
}

export async function getGlossaryTotals(): Promise<GlossaryTotals> {
  if (!SUPABASE_ENABLED) return mockGlossaryTotals;
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase.from("glossary_terms").select("status");
  if (error || !data) return mockGlossaryTotals;
  const rows = data as unknown as { status: string }[];
  return {
    total: rows.length,
    approved: rows.filter((r) => r.status === "approved").length,
    pending: rows.filter((r) => r.status === "pending_review").length,
    needsDiscussion: rows.filter((r) => r.status === "needs_update").length,
  };
}
