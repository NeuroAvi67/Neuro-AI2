# Security Architecture — NEURO AI

## 1. Credential Isolation
- `GEMINI_API_KEY` is stored **only** in server-side Supabase Edge Function secrets (`supabase secrets set GEMINI_API_KEY=...`).
- `GEMINI_API_KEY` is never placed in source code, `index.html`, `VITE_*` variables, `localStorage`, or GitHub repository files.
- Only public client parameters (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) may be exposed to the static frontend, protected by PostgreSQL Row Level Security.

## 2. Client-Side Input & Rendering Safeguards
- External links (`officialWebsite`, `documentationUrl`, `sourceUrl`) are validated through `sanitizeExternalUrl()` in `src/utils/logic.ts` to allow only `http:` and `https:` protocols, blocking `javascript:` and `data:` URIs.
- React JSX text bindings render all user content safely without raw HTML injection (`dangerouslySetInnerHTML` is never used).
- Backup imports validate `schemaVersion` and every array store via `validateBackupPayload()` before writing to IndexedDB.

## 3. Edge Function Safeguards
`backend/supabase/functions/neuro-ai-assistant/index.ts` enforces:
- Task allowlist validation
- Input size caps (8,000 chars prompt / 16,000 chars context)
- Per-IP rate limiting (15 requests/minute)
- `store: false` on stateless Gemini Interactions API calls
