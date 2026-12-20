-- NEURO AI Initial PostgreSQL Schema (Supabase Free Tier Compatible)
-- Run via Supabase SQL Editor or Supabase CLI migrations

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Operator',
  role_title text not null default 'AI Systems Researcher',
  focus_areas text[] not null default '{}',
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  storage_mode text not null default 'hybrid-supabase',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  status text not null default 'Planning' check (status in ('Planning', 'Active', 'On Hold', 'Completed')),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Critical')),
  deadline date,
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  notes text not null default '',
  milestones jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_projects_user on public.projects(user_id, status);

-- 3. tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  title text not null,
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Critical')),
  due_date date,
  completed boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_tasks_project on public.tasks(user_id, project_id, completed);

-- 4. ai_models
create table if not exists public.ai_models (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  provider text not null,
  category text not null,
  description text not null default '',
  capabilities text[] not null default '{}',
  context_window text not null default 'Unverified',
  api_available boolean not null default true,
  free_tier_available boolean not null default false,
  pricing_info text not null default '',
  official_website text not null default '',
  documentation_url text not null default '',
  last_verified_date date,
  personal_notes text not null default '',
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ai_models_user on public.ai_models(user_id, category);

-- 5. ai_tools
create table if not exists public.ai_tools (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  provider text not null default '',
  category text not null default 'Developer Tool',
  description text not null default '',
  free_tier_available boolean not null default false,
  official_website text not null default '',
  documentation_url text not null default '',
  personal_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_ai_tools_user on public.ai_tools(user_id);

-- 6. learning_paths
create table if not exists public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  slug text not null unique,
  title text not null,
  domain text not null,
  difficulty text not null,
  summary text not null default '',
  is_public_template boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 7. lessons
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  path_id uuid not null references public.learning_paths(id) on delete cascade,
  sort_order integer not null default 0,
  title text not null,
  estimated_minutes integer not null default 20,
  concept text not null,
  explanation text not null,
  example text not null default '',
  exercise text not null default '',
  assessment_question text not null default '',
  assessment_hint text not null default '',
  project_prompt text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_lessons_path on public.lessons(path_id, sort_order);

-- 8. learning_progress
create table if not exists public.learning_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  path_id uuid not null references public.learning_paths(id) on delete cascade,
  completed_lesson_ids uuid[] not null default '{}',
  lesson_notes jsonb not null default '{}'::jsonb,
  assessment_responses jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, path_id)
);

-- 9. knowledge_items
create table if not exists public.knowledge_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  category text not null,
  content text not null,
  tags text[] not null default '{}',
  source_url text not null default '',
  is_favorite boolean not null default false,
  related_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_knowledge_user_cat on public.knowledge_items(user_id, category);

-- 10. research_projects
create table if not exists public.research_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  research_question text not null,
  objectives text[] not null default '{}',
  findings text not null default '',
  conclusions text not null default '',
  notes text not null default '',
  report_summary text not null default '',
  status text not null default 'Active' check (status in ('Active', 'Review', 'Concluded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_research_user on public.research_projects(user_id, status);

-- 11. research_sources
create table if not exists public.research_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  research_project_id uuid not null references public.research_projects(id) on delete cascade,
  statement text not null,
  classification text not null check (classification in ('verified_evidence', 'hypothesis', 'assumption')),
  supports text not null default 'evidence' check (supports in ('evidence', 'counterevidence')),
  source_title text not null default '',
  source_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_research_sources_project on public.research_sources(research_project_id);

-- 12. agents
create table if not exists public.agents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  role_type text not null,
  description text not null default '',
  objective text not null,
  system_instructions text not null,
  model_config text not null default '',
  tools text[] not null default '{}',
  memory_settings text not null default '',
  permissions text[] not null default '{}',
  status text not null default 'Draft' check (status in ('Configured', 'Paused', 'Draft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_agents_user on public.agents(user_id);

-- 13. agent_runs
create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  agent_id uuid not null references public.agents(id) on delete cascade,
  input_summary text not null,
  output_summary text not null default '',
  mode text not null default 'gemini-edge',
  status text not null default 'completed' check (status in ('completed', 'error')),
  created_at timestamptz not null default now()
);
create index if not exists idx_agent_runs_agent on public.agent_runs(agent_id, created_at desc);

-- 14. workflows
create table if not exists public.workflows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text not null default '',
  trigger_spec text not null,
  conditions text not null default '',
  actions text[] not null default '{}',
  schedule_spec text not null default 'Manual',
  requires_manual_approval boolean not null default true,
  status text not null default 'Draft' check (status in ('Draft', 'Ready', 'Paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_workflows_user on public.workflows(user_id);

-- 15. workflow_runs
create table if not exists public.workflow_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workflow_id uuid not null references public.workflows(id) on delete cascade,
  status text not null check (status in ('approved_dry_run', 'executed', 'error', 'awaiting_approval')),
  message text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_workflow_runs_wf on public.workflow_runs(workflow_id, created_at desc);

-- 16. experiments
create table if not exists public.experiments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  objective text not null,
  hypothesis text not null,
  tools text[] not null default '{}',
  setup text not null default '',
  procedure text not null default '',
  observations text not null default '',
  results text not null default '',
  conclusion text not null default '',
  lessons_learned text not null default '',
  status text not null default 'Planned' check (status in ('Planned', 'Running', 'Completed', 'Archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_experiments_user on public.experiments(user_id, status);

-- 17. business_ideas
create table if not exists public.business_ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  problem text not null,
  target_customer text not null,
  proposed_solution text not null default '',
  existing_alternatives text not null default '',
  feasibility text not null default 'Medium' check (feasibility in ('Low', 'Medium', 'High')),
  risks text not null default '',
  required_skills text[] not null default '{}',
  estimated_costs text not null default '₹0',
  validation_evidence text not null default '',
  next_action text not null default '',
  stage text not null default 'Discovery' check (stage in ('Discovery', 'Researching', 'Validating', 'Building', 'Parked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_business_ideas_user on public.business_ideas(user_id, stage);

-- 18. activity_logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module text not null,
  action text not null,
  entity_title text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_logs_user on public.activity_logs(user_id, created_at desc);

-- updated_at triggers
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles', 'projects', 'tasks', 'ai_models', 'ai_tools',
    'learning_paths', 'lessons', 'learning_progress', 'knowledge_items',
    'research_projects', 'research_sources', 'agents', 'workflows',
    'experiments', 'business_ideas'
  ]
  loop
    execute format(
      'drop trigger if exists trg_%I_updated_at on public.%I;
       create trigger trg_%I_updated_at before update on public.%I
       for each row execute function public.set_updated_at();',
      tbl, tbl, tbl, tbl
    );
  end loop;
end;
$$;
