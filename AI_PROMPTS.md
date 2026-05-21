# AI_PROMPTS

**Project:** Haitian Creole Qur'an Meanings Translation Review Platform

This document tracks AI prompt versions used by the platform. AI output is always a draft or suggestion. AI must never approve, lock, publish, or silently replace human-reviewed translation text.

---

## translation-draft-v1

**Used by:** `lib/ai/prompts.ts`

**Purpose:** Generate a Haitian Creole draft translation of the meanings of one Arabic ayah for human review.

**Governance**

- The prompt explicitly frames the output as reviewer assistance.
- The output is stored as `ai_suggestions.status = drafted`.
- A matching `translation_versions` row is created with `source_type = ai_generated`.
- Promotion to review only makes the AI draft current; human approval still requires reviewer/admin actions.

**Core instructions**

- Preserve accuracy of meaning, not word-for-word literalness.
- Use clear, natural Haitian Creole suitable for a literate Haitian Muslim reader.
- Keep a respectful, scholarly tone.
- Keep proper names and key Islamic terms transliterated when needed.
- Return only the Haitian Creole draft.

**Model configuration**

The active provider/model are runtime settings:

- `ai_provider`: `openrouter` or `vercel_ai_gateway`
- `ai_model`: default model id
- `ai_model_candidates`: comma-separated model ids for UI testing
- `ai_temperature`: default temperature from `0` to `2`

Secrets stay in environment variables, not database settings:

- `OPENROUTER_API_KEY`
- `AI_GATEWAY_API_KEY`

