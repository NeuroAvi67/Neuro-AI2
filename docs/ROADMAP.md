# Product Roadmap — NEURO AI

## Phase 1 (Delivered in Current Build)
- Responsive NEURO AI application shell (collapsible sidebar, mobile drawer, mobile bottom nav, global search, notifications, dark/light themes)
- Local-first IndexedDB + LocalStorage repository with full JSON backup export/restore
- Complete UI and CRUD persistence across all 12 modules (8 core MVP modules + Agent Lab, Automation Hub, Business Intelligence, Analytics Center)
- Supabase PostgreSQL migrations (`001_initial_schema.sql`, `002_rls_policies.sql`) and Deno Edge Function (`neuro-ai-assistant`)
- GitHub Actions static deployment workflow for `/neuro-ai/`

## Phase 2 (Next Engineering Steps)
1. **Supabase Auth & Cloud Sync Engine**: Add Supabase Auth sign-in in Settings and incremental `pending_sync` -> `synced` bidirectional reconciliation between IndexedDB and PostgreSQL.
2. **Live Edge Function Deployment**: Connect deployed Supabase project variables in GitHub Actions for live Gemini API responses.
3. **Markdown & Code Syntax Highlighting**: Enhanced rich rendering inside Knowledge Library and Learning Academy.
4. **Scheduled Workflow Triggers**: Server-side pg_cron / Edge Function runners for approved Automation Hub workflows.
