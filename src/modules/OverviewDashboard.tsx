import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bot,
  Cpu,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  Library,
  Microscope,
  Plus,
} from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import { ChartCard } from '../components/ui/ChartCard';
import { calculateLearningPathProgress, calculateProjectCompletion, formatShortDate } from '../utils/logic';
import { getSupabaseStatus } from '../services/supabaseClient';
import { isLiveAiBackendConfigured } from '../services/aiService';

export const OverviewDashboard: React.FC = () => {
  const { workspace, setActiveModule, openAiAssistant } = useNeuro();

  const totalLessons = useMemo(
    () => workspace.learningPaths.reduce((acc, p) => acc + p.lessons.length, 0),
    [workspace.learningPaths]
  );

  const completedLessons = useMemo(() => {
    const validIds = new Set(workspace.learningPaths.flatMap((p) => p.lessons.map((l) => l.id)));
    return workspace.learningProgress.reduce(
      (acc, prog) => acc + prog.completedLessonIds.filter((id) => validIds.has(id)).length,
      0
    );
  }, [workspace.learningPaths, workspace.learningProgress]);

  const learningPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const openTasks = useMemo(
    () => workspace.tasks.filter((t) => !t.completed),
    [workspace.tasks]
  );

  const activeProjects = useMemo(
    () => workspace.projects.filter((p) => p.status === 'Active' || p.status === 'Planning'),
    [workspace.projects]
  );

  const supabaseStatus = getSupabaseStatus();
  const aiConfigured = isLiveAiBackendConfigured();

  const domainDistributionConfig = useMemo(() => {
    const counts = {
      'AI Models': workspace.aiModels.length,
      'Knowledge': workspace.knowledgeItems.length,
      'Research': workspace.researchProjects.length,
      'Experiments': workspace.experiments.length,
      'Projects': workspace.projects.length,
      'Business Ideas': workspace.businessIdeas.length,
    };

    return {
      type: 'bar' as const,
      data: {
        labels: Object.keys(counts),
        datasets: [
          {
            label: 'Stored Records',
            data: Object.values(counts),
            backgroundColor: [
              'rgba(59, 130, 246, 0.75)',
              'rgba(6, 182, 212, 0.75)',
              'rgba(99, 102, 241, 0.75)',
              'rgba(16, 185, 129, 0.75)',
              'rgba(245, 158, 11, 0.75)',
              'rgba(139, 92, 246, 0.75)',
            ],
            borderRadius: 6,
            borderWidth: 0,
          },
        ],
      },
      options: {
        plugins: {
          legend: { display: false },
        },
      },
    };
  }, [
    workspace.aiModels.length,
    workspace.businessIdeas.length,
    workspace.experiments.length,
    workspace.knowledgeItems.length,
    workspace.projects.length,
    workspace.researchProjects.length,
  ]);

  const learningProgressConfig = useMemo(() => {
    const domains = ['AI Core', 'Engineering', 'Systems & Ops', 'Venture'] as const;
    const domainPcts = domains.map((domain) => {
      const paths = workspace.learningPaths.filter((p) => p.domain === domain);
      const total = paths.reduce((sum, p) => sum + p.lessons.length, 0);
      if (total === 0) return 0;
      const done = paths.reduce((sum, p) => {
        const prog = workspace.learningProgress.find((lp) => lp.pathId === p.id);
        return sum + calculateLearningPathProgress(p, prog).completedCount;
      }, 0);
      return Math.round((done / total) * 100);
    });

    return {
      type: 'bar' as const,
      data: {
        labels: [...domains],
        datasets: [
          {
            label: 'Completion %',
            data: domainPcts,
            backgroundColor: 'rgba(6, 182, 212, 0.75)',
            borderRadius: 6,
          },
        ],
      },
      options: {
        scales: {
          y: {
            max: 100,
          },
        },
        plugins: {
          legend: { display: false },
        },
      },
    };
  }, [workspace.learningPaths, workspace.learningProgress]);

  const sampleCount = useMemo(() => {
    const lists = [
      workspace.aiModels,
      workspace.knowledgeItems,
      workspace.researchProjects,
      workspace.experiments,
      workspace.projects,
      workspace.businessIdeas,
    ];
    return lists.reduce(
      (sum, arr) => sum + arr.filter((item) => item.isSample).length,
      0
    );
  }, [workspace]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Welcome & Quick Actions Header */}
      <section className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
              Personal Intelligence Operating System
            </p>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-white">
              Welcome back, {workspace.profile.displayName}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              {workspace.profile.roleTitle}. Local-first IndexedDB storage active
              {sampleCount > 0
                ? ` · ${sampleCount} baseline sample records loaded (manage in Settings).`
                : ' · Personal workspace active.'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModule('knowledge')}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Capture Knowledge</span>
            </button>
            <div className="grid grid-cols-2 sm:flex gap-2">
              <button
                type="button"
                onClick={() => setActiveModule('experiments')}
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Log Experiment</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  openAiAssistant({
                    task: 'assist_project_plan',
                    prompt: 'Help me prioritize my active projects and research questions.',
                    sourceLabel: 'Overview Dashboard',
                  })
                }
                className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Plan with AI</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Strip (Strict Real Counts) */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveModule('explorer')}
          className="text-left rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 p-3.5 sm:p-4 transition-colors min-h-[104px]"
        >
          <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium truncate">Saved AI Models</span>
            <Cpu className="w-4 h-4 text-blue-500 shrink-0" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
            {workspace.aiModels.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {workspace.aiModels.filter((m) => m.isFavorite).length} favorites
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('academy')}
          className="text-left rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 p-3.5 sm:p-4 transition-colors min-h-[104px]"
        >
          <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium truncate">Learning Progress</span>
            <GraduationCap className="w-4 h-4 text-cyan-500 shrink-0" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
            {learningPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {completedLessons}/{totalLessons} lessons done
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('projects')}
          className="text-left rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 p-3.5 sm:p-4 transition-colors min-h-[104px]"
        >
          <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium truncate">Active Projects</span>
            <FolderKanban className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
            {activeProjects.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {openTasks.length} open tasks
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('research')}
          className="text-left rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 p-3.5 sm:p-4 transition-colors min-h-[104px]"
        >
          <div className="flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium truncate">Research & Labs</span>
            <Microscope className="w-4 h-4 text-indigo-500 shrink-0" />
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
            {workspace.researchProjects.length + workspace.experiments.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {workspace.researchProjects.length}{' '}
            {workspace.researchProjects.length === 1 ? 'study' : 'studies'} ·{' '}
            {workspace.experiments.length}{' '}
            {workspace.experiments.length === 1 ? 'experiment' : 'experiments'}
          </p>
        </button>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard
          title="Workspace Knowledge & Execution Inventory"
          subtitle="Live counts persisted in local IndexedDB stores"
          config={domainDistributionConfig}
        />
        <ChartCard
          title="Learning Academy Mastery by Domain"
          subtitle="Percentage of completed lessons per curriculum track"
          config={learningProgressConfig}
        />
      </section>

      {/* Operational Lists: Active Projects + Upcoming Tasks + Agents + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Active Projects & Tasks */}
        <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Active Projects & Tasks
            </h3>
            <button
              type="button"
              onClick={() => setActiveModule('projects')}
              className="min-h-[36px] px-2 -mr-2 text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>Manage</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3">
            {activeProjects.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No active projects. Create one in Project Manager.
              </p>
            ) : (
              activeProjects.slice(0, 3).map((proj) => {
                const pct = calculateProjectCompletion(proj, workspace.tasks);
                return (
                  <div
                    key={proj.id}
                    className="pb-3 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {proj.title}
                      </p>
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                        {pct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {proj.priority} · Due {proj.deadline || 'TBD'}
                    </p>
                  </div>
                );
              })
            )}
            {openTasks.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Next Open Tasks
                </p>
                {openTasks.slice(0, 3).map((task) => (
                  <div key={task.id} className="text-xs text-slate-700 dark:text-slate-300 flex justify-between gap-2">
                    <span className="truncate">{task.title}</span>
                    <span className="font-mono text-slate-400 shrink-0">{task.priority}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Agent Directory & Recent Experiments */}
        <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Agent Directory & Experiments
            </h3>
            <button
              type="button"
              onClick={() => setActiveModule('agents')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 min-h-[36px] shrink-0"
            >
              <span>Agents</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {workspace.agents.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No agent profiles configured.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {workspace.agents.slice(0, 4).map((agent) => (
                <div key={agent.id} className="py-2 first:pt-0 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {agent.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {agent.roleType} · {agent.status}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {agent.tools.length} {agent.tools.length === 1 ? 'tool' : 'tools'}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Recent Experiments ({workspace.experiments.length})
              </span>
                <button
                  type="button"
                  onClick={() => setActiveModule('experiments')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline min-h-[32px]"
                >
                  Open Studio
                </button>
              </div>
              {workspace.experiments.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No experiments recorded yet.</p>
              ) : (
                workspace.experiments.slice(0, 2).map((exp) => (
                  <p key={exp.id} className="text-xs text-slate-700 dark:text-slate-300 truncate py-0.5">
                    {exp.title} · <span className="text-slate-400">{exp.status}</span>
                  </p>
                ))
              )}
          </div>
        </div>

        {/* Recent Activity & Honest System Status */}
        <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Activity Log & System State
            </h3>
            <button
              type="button"
              onClick={() => setActiveModule('settings')}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 min-h-[36px] shrink-0"
            >
              <span>Settings</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-2 text-xs rounded-lg bg-slate-50 dark:bg-[#060A13] border border-slate-200/70 dark:border-slate-800 p-3">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Local Persistence</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">IndexedDB Ready</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Supabase Sync</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {supabaseStatus.configured ? 'Configured' : 'Local-First Mode'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Gemini Edge Backend</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {aiConfigured ? 'Connected' : 'Demo Mode'}
              </span>
            </div>
          </div>

          <div className="space-y-2 max-h-44 overflow-y-auto">
            {workspace.activityLogs.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No recent activity logged.</p>
            ) : (
              workspace.activityLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="text-xs border-b border-slate-100 dark:border-slate-800/70 pb-2 last:border-b-0"
                >
                  <p className="text-slate-800 dark:text-slate-200 font-medium truncate">
                    {log.entityTitle}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 truncate">
                    {log.action} · <span className="font-mono">{formatShortDate(log.timestamp)}</span>
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Quick Resource Footer Strip */}
      <section className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <Library className="w-4 h-4 text-blue-500 shrink-0" />
          <span>
            Knowledge Library holds <strong className="text-slate-900 dark:text-slate-100 font-mono">{workspace.knowledgeItems.length}</strong> entries across notes, papers, and documentation.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setActiveModule('analytics')}
          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 min-h-[36px] inline-flex items-center"
        >
          Open Analytics Center
        </button>
      </section>
    </div>
  );
};
