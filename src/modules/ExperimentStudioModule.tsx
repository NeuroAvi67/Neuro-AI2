import React, { useMemo, useState } from 'react';
import { FlaskConical, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import type { ExperimentRecord, ExperimentStatus } from '../types/neuro';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { formatShortDate } from '../utils/logic';

interface ExpForm {
  title: string;
  objective: string;
  hypothesis: string;
  toolsText: string;
  setup: string;
  procedure: string;
  observations: string;
  results: string;
  conclusion: string;
  lessonsLearned: string;
  status: ExperimentStatus;
}

const EMPTY_EXP: ExpForm = {
  title: '',
  objective: '',
  hypothesis: '',
  toolsText: '',
  setup: '',
  procedure: '',
  observations: '',
  results: '',
  conclusion: '',
  lessonsLearned: '',
  status: 'Planned',
};

export const ExperimentStudioModule: React.FC = () => {
  const { workspace, saveEntity, removeEntity, pushToast } = useNeuro();
  const [statusFilter, setStatusFilter] = useState<'All' | ExperimentStatus>('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ExperimentRecord | null>(null);
  const [form, setForm] = useState<ExpForm>(EMPTY_EXP);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExperimentRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.experiments.filter((exp) => {
      if (statusFilter !== 'All' && exp.status !== statusFilter) return false;
      if (q) {
        const hay = `${exp.title} ${exp.objective} ${exp.hypothesis} ${exp.tools.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [workspace.experiments, statusFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_EXP);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (exp: ExperimentRecord) => {
    setEditing(exp);
    setForm({
      title: exp.title,
      objective: exp.objective,
      hypothesis: exp.hypothesis,
      toolsText: exp.tools.join(', '),
      setup: exp.setup,
      procedure: exp.procedure,
      observations: exp.observations,
      results: exp.results,
      conclusion: exp.conclusion,
      lessonsLearned: exp.lessonsLearned,
      status: exp.status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.objective.trim() || !form.hypothesis.trim()) {
      setFormError('Title, Objective, and Hypothesis are required.');
      return;
    }

    await saveEntity<ExperimentRecord>(
      'experiments',
      {
        id: editing?.id,
        createdAt: editing?.createdAt,
        isSample: false,
        title: form.title.trim(),
        objective: form.objective.trim(),
        hypothesis: form.hypothesis.trim(),
        tools: form.toolsText.split(',').map((s) => s.trim()).filter(Boolean),
        setup: form.setup.trim(),
        procedure: form.procedure.trim(),
        observations: form.observations.trim(),
        results: form.results.trim(),
        conclusion: form.conclusion.trim(),
        lessonsLearned: form.lessonsLearned.trim(),
        status: form.status,
      },
      'experiments',
      editing ? 'Updated experiment' : 'Created experiment',
      form.title.trim()
    );

    setModalOpen(false);
    pushToast('success', editing ? 'Experiment updated' : 'Experiment created', form.title.trim());
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Experiment Studio
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Design, run, and document reproducible AI and technology experiments.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium whitespace-nowrap w-full sm:w-auto sm:shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Experiment</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 w-full md:w-fit">
          {(['All', 'Planned', 'Running', 'Completed', 'Archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 min-h-[38px] sm:min-h-0 rounded-md text-xs font-medium transition-colors whitespace-nowrap flex-1 sm:flex-initial text-center ${
                statusFilter === st
                  ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search experiments or tools..."
            aria-label="Search experiments"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No experiments in this view"
          description="Document your hypothesis, setup, procedure, observations, and lessons learned."
          actionLabel={search || statusFilter !== 'All' ? 'Reset Filters' : 'Create Experiment'}
          onAction={
            search || statusFilter !== 'All'
              ? () => {
                  setSearch('');
                  setStatusFilter('All');
                }
              : openCreate
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((exp) => (
            <article
              key={exp.id}
              className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white break-words">
                    {exp.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Status: {exp.status} · Updated {formatShortDate(exp.updatedAt)}
                    {exp.isSample ? ' · Sample' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(exp)}
                    aria-label={`Edit ${exp.title}`}
                    className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(exp)}
                    aria-label={`Delete ${exp.title}`}
                    className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">Objective</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{exp.objective}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">Hypothesis</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{exp.hypothesis}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Setup & Procedure</p>
                  <p className="mt-1 text-slate-600 dark:text-slate-400">
                    {exp.setup} {exp.procedure ? `— ${exp.procedure}` : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500">Observations & Results</p>
                  <p className="mt-1 text-slate-600 dark:text-slate-400">
                    {exp.observations} {exp.results ? `— ${exp.results}` : ''}
                  </p>
                </div>
              </div>

              {(exp.conclusion || exp.lessonsLearned || exp.tools.length > 0) && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  {exp.conclusion && (
                    <p>
                      <strong>Conclusion:</strong> {exp.conclusion}
                    </p>
                  )}
                  {exp.lessonsLearned && (
                    <p>
                      <strong>Lessons Learned:</strong> {exp.lessonsLearned}
                    </p>
                  )}
                  {exp.tools.length > 0 && (
                    <p className="text-slate-500 dark:text-slate-400">Tools: {exp.tools.join(' · ')}</p>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Experiment' : 'New Experiment'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="exp-title" className="block text-xs font-medium mb-1">
                Experiment Title *
              </label>
              <input
                id="exp-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="exp-status" className="block text-xs font-medium mb-1">
                Status
              </label>
              <select
                id="exp-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ExperimentStatus })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="Planned">Planned</option>
                <option value="Running">Running</option>
                <option value="Completed">Completed</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp-obj" className="block text-xs font-medium mb-1">
                Objective *
              </label>
              <textarea
                id="exp-obj"
                rows={2}
                value={form.objective}
                onChange={(e) => setForm({ ...form, objective: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="exp-hyp" className="block text-xs font-medium mb-1">
                Hypothesis *
              </label>
              <textarea
                id="exp-hyp"
                rows={2}
                value={form.hypothesis}
                onChange={(e) => setForm({ ...form, hypothesis: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="exp-tools" className="block text-xs font-medium mb-1">
              Tools (comma-separated)
            </label>
            <input
              id="exp-tools"
              type="text"
              value={form.toolsText}
              onChange={(e) => setForm({ ...form, toolsText: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp-setup" className="block text-xs font-medium mb-1">
                Setup
              </label>
              <textarea
                id="exp-setup"
                rows={2}
                value={form.setup}
                onChange={(e) => setForm({ ...form, setup: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="exp-proc" className="block text-xs font-medium mb-1">
                Procedure
              </label>
              <textarea
                id="exp-proc"
                rows={2}
                value={form.procedure}
                onChange={(e) => setForm({ ...form, procedure: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp-obs" className="block text-xs font-medium mb-1">
                Observations
              </label>
              <textarea
                id="exp-obs"
                rows={2}
                value={form.observations}
                onChange={(e) => setForm({ ...form, observations: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="exp-res" className="block text-xs font-medium mb-1">
                Results
              </label>
              <textarea
                id="exp-res"
                rows={2}
                value={form.results}
                onChange={(e) => setForm({ ...form, results: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp-conc" className="block text-xs font-medium mb-1">
                Conclusion
              </label>
              <textarea
                id="exp-conc"
                rows={2}
                value={form.conclusion}
                onChange={(e) => setForm({ ...form, conclusion: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="exp-lessons" className="block text-xs font-medium mb-1">
                Lessons Learned
              </label>
              <textarea
                id="exp-lessons"
                rows={2}
                value={form.lessonsLearned}
                onChange={(e) => setForm({ ...form, lessonsLearned: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Experiment
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Experiment"
        message={`Remove experiment "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await removeEntity('experiments', deleteTarget.id, 'experiments', 'Deleted experiment', deleteTarget.title);
          pushToast('info', 'Experiment deleted');
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
