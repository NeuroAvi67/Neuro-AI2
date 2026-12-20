import React, { useState } from 'react';
import { CheckCircle2, Pencil, Play, Plus, Trash2, Workflow } from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import type { WorkflowDefinition, WorkflowExecutionLog } from '../types/neuro';
import { generateUuid, formatShortDate } from '../utils/logic';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

export const AutomationHubModule: React.FC = () => {
  const { workspace, saveEntity, removeEntity, pushToast } = useNeuro();
  const [statusFilter, setStatusFilter] = useState<'All' | WorkflowDefinition['status']>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WorkflowDefinition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkflowDefinition | null>(null);
  const [approveTarget, setApproveTarget] = useState<WorkflowDefinition | null>(null);

  const filteredWorkflows = workspace.workflows.filter((wf) =>
    statusFilter === 'All' ? true : wf.status === statusFilter
  );

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [trigger, setTrigger] = useState('');
  const [conditions, setConditions] = useState('');
  const [actionsText, setActionsText] = useState('');
  const [schedule, setSchedule] = useState('Manual trigger only');
  const [requiresManualApproval, setRequiresManualApproval] = useState(true);
  const [status, setStatus] = useState<WorkflowDefinition['status']>('Draft');
  const [formError, setFormError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setTrigger('');
    setConditions('');
    setActionsText('');
    setSchedule('Manual trigger only');
    setRequiresManualApproval(true);
    setStatus('Draft');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (wf: WorkflowDefinition) => {
    setEditing(wf);
    setName(wf.name);
    setDescription(wf.description);
    setTrigger(wf.trigger);
    setConditions(wf.conditions);
    setActionsText(wf.actions.join('\n'));
    setSchedule(wf.schedule);
    setRequiresManualApproval(wf.requiresManualApproval);
    setStatus(wf.status);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !trigger.trim()) {
      setFormError('Workflow Name and Trigger are required.');
      return;
    }

    await saveEntity<WorkflowDefinition>(
      'workflows',
      {
        id: editing?.id,
        createdAt: editing?.createdAt,
        isSample: false,
        name: name.trim(),
        description: description.trim(),
        trigger: trigger.trim(),
        conditions: conditions.trim(),
        actions: actionsText.split('\n').map((s) => s.trim()).filter(Boolean),
        schedule: schedule.trim(),
        requiresManualApproval,
        status,
        executionHistory: editing?.executionHistory ?? [],
        errorLogs: editing?.errorLogs ?? [],
      },
      'automation',
      editing ? 'Updated workflow definition' : 'Created workflow definition',
      name.trim()
    );

    setModalOpen(false);
    pushToast('success', editing ? 'Workflow updated' : 'Workflow created');
  };

  const executeManualDryRun = async (wf: WorkflowDefinition) => {
    const entry: WorkflowExecutionLog = {
      id: generateUuid(),
      timestamp: new Date().toISOString(),
      status: 'approved_dry_run',
      message: `Manual operator dry-run verified ${wf.actions.length} planned action(s). Background cron scheduling requires Supabase deployment.`,
    };

    await saveEntity<WorkflowDefinition>(
      'workflows',
      {
        ...wf,
        executionHistory: [entry, ...wf.executionHistory].slice(0, 20),
      },
      'automation',
      'Approved manual workflow dry-run',
      wf.name
    );

    setApproveTarget(null);
    pushToast('info', 'Dry-run logged', wf.name);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Automation Hub
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Define triggers, conditions, actions, and approval gates. No workflow runs silently without explicit execution.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium whitespace-nowrap w-full sm:w-auto sm:shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Workflow</span>
        </button>
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 w-full sm:w-fit">
        {(['All', 'Ready', 'Draft', 'Paused'] as const).map((st) => (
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

      {filteredWorkflows.length === 0 ? (
        <EmptyState
          icon={Workflow}
          title={statusFilter === 'All' ? 'No workflows defined' : `No ${statusFilter} workflows`}
          description="Document repeatable automation triggers, preconditions, and human-approved actions."
          actionLabel={statusFilter === 'All' ? 'Create Workflow' : 'Show All Workflows'}
          onAction={statusFilter === 'All' ? openCreate : () => setStatusFilter('All')}
        />
      ) : (
        <div className="space-y-4">
          {filteredWorkflows.map((wf) => (
            <article
              key={wf.id}
              className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white break-words">
                    {wf.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {wf.status} · {wf.requiresManualApproval ? 'Manual Approval Required' : 'Direct Trigger'} · {wf.executionHistory.length} logged runs
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      wf.requiresManualApproval ? setApproveTarget(wf) : executeManualDryRun(wf)
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap flex-1 sm:flex-initial"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Run Dry-Run</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(wf)}
                    aria-label={`Edit ${wf.name}`}
                    className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(wf)}
                    aria-label={`Delete ${wf.name}`}
                    className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 break-words">{wf.description}</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-slate-50 dark:bg-[#060A13] p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-slate-400 block">Trigger</span>
                  <span className="text-slate-800 dark:text-slate-200">{wf.trigger}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Conditions</span>
                  <span className="text-slate-800 dark:text-slate-200">{wf.conditions || 'None'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Schedule</span>
                  <span className="text-slate-800 dark:text-slate-200">{wf.schedule}</span>
                </div>
              </div>

              {wf.actions.length > 0 && (
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  <p className="font-medium text-slate-500 dark:text-slate-400">Planned Actions</p>
                  <ol className="list-decimal list-inside space-y-0.5">
                    {wf.actions.map((act, idx) => (
                      <li key={idx}>{act}</li>
                    ))}
                  </ol>
                </div>
              )}

              {wf.executionHistory.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-500">Execution Log</p>
                  {wf.executionHistory.slice(0, 3).map((log) => (
                    <div key={log.id} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                      <span>
                        <strong className="font-mono">{formatShortDate(log.timestamp)}</strong> — {log.message}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Workflow' : 'New Automation Workflow'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="wf-name" className="block text-xs font-medium mb-1">
                Workflow Name *
              </label>
              <input
                id="wf-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="wf-status" className="block text-xs font-medium mb-1">
                Status
              </label>
              <select
                id="wf-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as WorkflowDefinition['status'])}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="Draft">Draft</option>
                <option value="Ready">Ready</option>
                <option value="Paused">Paused</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="wf-desc" className="block text-xs font-medium mb-1">
              Description
            </label>
            <textarea
              id="wf-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="wf-trig" className="block text-xs font-medium mb-1">
                Trigger *
              </label>
              <input
                id="wf-trig"
                type="text"
                value={trigger}
                onChange={(e) => setTrigger(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="wf-sched" className="block text-xs font-medium mb-1">
                Schedule
              </label>
              <input
                id="wf-sched"
                type="text"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="wf-cond" className="block text-xs font-medium mb-1">
              Conditions
            </label>
            <input
              id="wf-cond"
              type="text"
              value={conditions}
              onChange={(e) => setConditions(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="wf-actions" className="block text-xs font-medium mb-1">
              Actions (one per line)
            </label>
            <textarea
              id="wf-actions"
              rows={3}
              value={actionsText}
              onChange={(e) => setActionsText(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={requiresManualApproval}
              onChange={(e) => setRequiresManualApproval(e.target.checked)}
            />
            <span>Require explicit manual approval before running</span>
          </label>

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
              Save Workflow
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(approveTarget)}
        title="Approve Manual Workflow Dry-Run"
        message={`Approve a manual dry-run check for "${approveTarget?.name}"?`}
        confirmLabel="Approve & Log Dry-Run"
        danger={false}
        onConfirm={() => {
          if (approveTarget) void executeManualDryRun(approveTarget);
        }}
        onCancel={() => setApproveTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Workflow"
        message={`Delete workflow "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await removeEntity('workflows', deleteTarget.id, 'automation', 'Deleted workflow', deleteTarget.name);
          pushToast('info', 'Workflow deleted');
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
