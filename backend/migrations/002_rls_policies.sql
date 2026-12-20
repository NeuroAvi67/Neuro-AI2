-- NEURO AI Row Level Security Policies (Strict Least Privilege)
-- Every user-owned table restricts reads and writes to auth.uid() = user_id.

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.ai_models enable row level security;
alter table public.ai_tools enable row level security;
alter table public.learning_paths enable row level security;
alter table public.lessons enable row level security;
alter table public.learning_progress enable row level security;
alter table public.knowledge_items enable row level security;
alter table public.research_projects enable row level security;
alter table public.research_sources enable row level security;
alter table public.agents enable row level security;
alter table public.agent_runs enable row level security;
alter table public.workflows enable row level security;
alter table public.workflow_runs enable row level security;
alter table public.experiments enable row level security;
alter table public.business_ideas enable row level security;
alter table public.activity_logs enable row level security;

-- Profiles (id matches auth.uid())
create policy "Users select own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Learning paths & lessons (allow reading public template paths or own paths; write only own)
create policy "Users read public templates or own learning paths" on public.learning_paths
  for select using (is_public_template = true or auth.uid() = user_id);
create policy "Users manage own learning paths" on public.learning_paths
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users read lessons of accessible paths" on public.lessons
  for select using (
    exists (
      select 1 from public.learning_paths lp
      where lp.id = path_id and (lp.is_public_template = true or lp.user_id = auth.uid())
    )
  );
create policy "Users manage lessons of own paths" on public.lessons
  for all using (
    exists (
      select 1 from public.learning_paths lp
      where lp.id = path_id and lp.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.learning_paths lp
      where lp.id = path_id and lp.user_id = auth.uid()
    )
  );

-- Standard user_id ownership policies across private workspace tables
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'projects', 'tasks', 'ai_models', 'ai_tools', 'learning_progress',
    'knowledge_items', 'research_projects', 'research_sources',
    'agents', 'agent_runs', 'workflows', 'workflow_runs',
    'experiments', 'business_ideas', 'activity_logs'
  ]
  loop
    execute format('drop policy if exists "Owner full access" on public.%I;', tbl);
    execute format(
      'create policy "Owner full access" on public.%I
       for all
       using (auth.uid() = user_id)
       with check (auth.uid() = user_id);',
      tbl
    );
  end loop;
end;
$$;
