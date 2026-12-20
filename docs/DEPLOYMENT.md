# Deployment Guide — NEURO AI

NEURO AI is designed for **₹0 hosting**:
- **Frontend**: Static Vite SPA deployed to **GitHub Pages** (`/neuro-ai/`) via GitHub Actions.
- **Backend (Optional)**: **Supabase PostgreSQL + RLS + Edge Functions** (`neuro-ai-assistant`).
- **No Node.js server or Cloud Run required**: The production frontend runs 100% statically in the browser with `IndexedDB` persistence and optional calls to Supabase.

---

## 1. GitHub Pages Static Frontend Deployment (₹0)

1. Create a GitHub repository named `neuro-ai` (or update `base` in `vite.config.ts` if using a different repository name).
2. Push this codebase to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Deploy NEURO AI"
   git branch -M main
   git remote add origin https://github.com/<your-username>/neuro-ai.git
   git push -u origin main
   ```
3. In GitHub: open **Settings -> Pages -> Build and deployment** and set **Source** to **GitHub Actions**.
4. *(Optional, only if using Supabase)* In **Settings -> Secrets and variables -> Actions -> Variables** (use **Variables**, not Secrets, for public `VITE_*` config), add:
   - `VITE_SUPABASE_URL` — your Supabase project URL (`https://<project-ref>.supabase.co`)
   - `VITE_SUPABASE_ANON_KEY` — your public Supabase `anon` / publishable key
   - `VITE_SUPABASE_EDGE_FUNCTION_URL` — optional override (`https://<project-ref>.supabase.co/functions/v1/neuro-ai-assistant`)
5. Trigger or re-run `.github/workflows/deploy.yml` (runs automatically on every push to `main`).
6. Your live site will publish to:
   `https://<your-username>.github.io/neuro-ai/`

> **Security Rule**: Never put `GEMINI_API_KEY` or any Supabase `service_role` key in `VITE_*` variables, `.env` files committed to git, or GitHub Actions frontend variables.

---

## 2. Supabase Database & Edge Functions (Optional Free Tier — ₹0)

All backend AI operations (`neuro-ai-assistant`) live strictly in `backend/supabase/functions/neuro-ai-assistant/index.ts`.

1. Install and authenticate the Supabase CLI:
   ```bash
   npm install -g supabase
   supabase login
   ```
2. Link your free-tier Supabase project (passing `--workdir backend` so CLI reads `backend/supabase/config.toml`):
   ```bash
   supabase link --workdir backend --project-ref <your-project-ref>
   ```
3. Apply the SQL database schema and Row Level Security policies in **Supabase Dashboard -> SQL Editor** (or via CLI):
   - Run `backend/migrations/001_initial_schema.sql`
   - Run `backend/migrations/002_rls_policies.sql`
4. Store your Gemini API key securely as a **server-side Edge Function secret**:
   ```bash
   supabase secrets set --workdir backend GEMINI_API_KEY="your_gemini_api_key"
   ```
5. Deploy the isolated Edge Function (`config.toml` sets `verify_jwt = false` for local-first callers; `--no-verify-jwt` is also shown explicitly):
   ```bash
   supabase functions deploy neuro-ai-assistant --workdir backend --project-ref <your-project-ref> --no-verify-jwt
   ```
6. Verify the deployed Edge Function health endpoint (returns JSON status without exposing secrets):
   ```bash
   curl https://<your-project-ref>.supabase.co/functions/v1/neuro-ai-assistant
   ```

---

## 3. Local Production Build Test

Verify the static `/neuro-ai/` bundle locally before pushing:

```bash
npm run lint
npm test
npm run build
npm run preview:gh-pages
```

Open `http://localhost:4173/neuro-ai/` to test the exact GitHub Pages static `dist/` output.
