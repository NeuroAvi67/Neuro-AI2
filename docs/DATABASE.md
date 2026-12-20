# Database Design & Migrations — NEURO AI

## 1. Migration Files
Located in `backend/migrations/`:
- `001_initial_schema.sql`: Defines all 18 tables, UUID primary keys, foreign keys, composite indexes, check constraints, and `set_updated_at()` triggers.
- `002_rls_policies.sql`: Enables PostgreSQL Row Level Security on all 18 tables and enforces `auth.uid() = user_id` ownership isolation.

## 2. Core Tables
- Identity & Execution: `profiles`, `projects`, `tasks`, `activity_logs`
- AI & Knowledge: `ai_models`, `ai_tools`, `knowledge_items`
- Learning: `learning_paths`, `lessons`, `learning_progress`
- Research & Labs: `research_projects`, `research_sources`, `experiments`
- Agents & Workflows: `agents`, `agent_runs`, `workflows`, `workflow_runs`
- Venture: `business_ideas`

## 3. Applying Migrations (Supabase Free Tier)
1. Create a free Supabase project.
2. Open the **SQL Editor** in the Supabase Dashboard.
3. Run `backend/migrations/001_initial_schema.sql`.
4. Run `backend/migrations/002_rls_policies.sql`.
5. Confirm RLS is enabled on every table in **Database -> Tables**.
