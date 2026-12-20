import React, { useMemo } from 'react';
import { useNeuro } from '../context/NeuroContext';
import { ChartCard } from '../components/ui/ChartCard';
import { calculateLearningPathProgress, calculateProjectCompletion, formatShortDate } from '../utils/logic';

export const AnalyticsCenterModule: React.FC = () => {
  const { workspace } = useNeuro();

  const learningChart = useMemo(() => {
    const labels = workspace.learningPaths.map((p) => p.title.replace('Large Language Models (LLMs)', 'LLMs'));
    const data = workspace.learningPaths.map((p) => {
      const prog = workspace.learningProgress.find((lp) => lp.pathId === p.id);
      return calculateLearningPathProgress(p, prog).percentage;
    });

    return {
      type: 'bar' as const,
      data: {
        labels,
        datasets: [
          {
            label: 'Completion %',
            data,
            backgroundColor: 'rgba(59, 130, 246, 0.75)',
            borderRadius: 4,
          },
        ],
      },
      options: {
        scales: { y: { max: 100 } },
        plugins: { legend: { display: false } },
      },
    };
  }, [workspace.learningPaths, workspace.learningProgress]);

  const knowledgeDoughnut = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of workspace.knowledgeItems) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    const labels = counts.size > 0 ? Array.from(counts.keys()) : ['Empty'];
    const data = counts.size > 0 ? Array.from(counts.values()) : [0];

    return {
      type: 'doughnut' as const,
      data: {
        labels,
        datasets: [
          {
            data,
            backgroundColor: [
              '#3B82F6',
              '#06B6D4',
              '#6366F1',
              '#10B981',
              '#F59E0B',
              '#8B5CF6',
            ],
            borderWidth: 0,
          },
        ],
      },
    };
  }, [workspace.knowledgeItems]);

  const experimentStatusChart = useMemo(() => {
    const statuses = ['Planned', 'Running', 'Completed', 'Archived'] as const;
    const data = statuses.map(
      (s) => workspace.experiments.filter((e) => e.status === s).length
    );

    return {
      type: 'bar' as const,
      data: {
        labels: [...statuses],
        datasets: [
          {
            label: 'Experiments',
            data,
            backgroundColor: ['#64748B', '#06B6D4', '#10B981', '#475569'],
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
      },
    };
  }, [workspace.experiments]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
          Analytics Center
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Metrics derived strictly from your stored IndexedDB records—no simulated telemetry.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 flex flex-col justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Tasks Completed</p>
          <p className="mt-2 text-xl sm:text-2xl font-mono font-semibold tabular-nums">
            {workspace.tasks.filter((t) => t.completed).length}/{workspace.tasks.length}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 flex flex-col justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">Verified Research Claims</p>
          <p className="mt-2 text-xl sm:text-2xl font-mono font-semibold tabular-nums">
            {workspace.researchProjects.reduce(
              (acc, r) => acc + r.claims.filter((c) => c.classification === 'verified_evidence').length,
              0
            )}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 flex flex-col justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">Agent Executions Logged</p>
          <p className="mt-2 text-xl sm:text-2xl font-mono font-semibold tabular-nums">
            {workspace.agents.reduce((acc, a) => acc + a.executionHistory.length, 0)}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 flex flex-col justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">Workflow Dry-Runs</p>
          <p className="mt-2 text-xl sm:text-2xl font-mono font-semibold tabular-nums">
            {workspace.workflows.reduce((acc, w) => acc + w.executionHistory.length, 0)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard
          title={`Curriculum Progress (${workspace.learningPaths.length} Paths)`}
          subtitle="Percentage completed per learning track"
          config={learningChart}
          heightClass="h-60 sm:h-72"
        />
        <ChartCard
          title="Knowledge Library Composition"
          subtitle="Distribution across notes, documentation, and papers"
          config={knowledgeDoughnut}
          heightClass="h-60 sm:h-72"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard
          title="Experiment Status Breakdown"
          subtitle="Live count by experiment stage"
          config={experimentStatusChart}
        />

        <section className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Project Completion & Activity Audit
          </h3>
          <div className="space-y-2">
            {workspace.projects.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No projects recorded yet.</p>
            ) : (
              workspace.projects.map((p) => {
                const pct = calculateProjectCompletion(p, workspace.tasks);
                return (
                  <div key={p.id} className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 dark:text-slate-300 truncate">{p.title}</span>
                    <span className="font-mono tabular-nums text-blue-500">{pct}%</span>
                  </div>
                );
              })
            )}
          </div>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5 max-h-40 overflow-y-auto">
            <p className="text-xs font-medium text-slate-500">Latest Activity Logs</p>
            {workspace.activityLogs.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No activity logs recorded yet.</p>
            ) : (
              workspace.activityLogs.slice(0, 8).map((log) => (
                <p key={log.id} className="text-xs text-slate-600 dark:text-slate-400 break-words">
                  <span className="font-mono text-slate-400">{formatShortDate(log.timestamp)}</span> ·{' '}
                  {log.entityTitle}: {log.action}
                </p>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
