import React, { useState } from 'react';
import { Bot, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import type { AgentExecutionLog, AgentProfile } from '../types/neuro';
import { isLiveAiBackendConfigured } from '../services/aiService';
import { generateUuid } from '../utils/logic';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

interface AgentFormState {
  name: string;
  roleType: AgentProfile['roleType'];
  description: string;
  objective: string;
  systemInstructions: string;
  modelConfig: string;
  toolsText: string;
  memorySettings: string;
  permissionsText: string;
  status: AgentProfile['status'];
}

export const AgentLaboratoryModule: React.FC = () => {
  const { workspace, saveEntity, removeEntity, pushToast, openAiAssistant } = useNeuro();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AgentProfile | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AgentProfile | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState<AgentFormState>({
    name: '',
    roleType: 'Research',
    description: '',
    objective: '',
    systemInstructions: '',
    modelConfig: 'gemini-2.5-flash · temperature: 0.2',
    toolsText: '',
    memorySettings: '',
    permissionsText: '',
    status: 'Draft',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      roleType: 'Research',
      description: '',
      objective: '',
      systemInstructions: '',
      modelConfig: 'gemini-2.5-flash · temperature: 0.2',
      toolsText: '',
      memorySettings: 'Scoped to active workspace',
      permissionsText: 'Read-only unless approved',
      status: 'Draft',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (agent: AgentProfile) => {
    setEditing(agent);
    setForm({
      name: agent.name,
      roleType: agent.roleType,
      description: agent.description,
      objective: agent.objective,
      systemInstructions: agent.systemInstructions,
      modelConfig: agent.modelConfig,
      toolsText: agent.tools.join(', '),
      memorySettings: agent.memorySettings,
      permissionsText: agent.permissions.join(', '),
      status: agent.status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.objective.trim() || !form.systemInstructions.trim()) {
      setFormError('Name, Objective, and System Instructions are required.');
      return;
    }

    await saveEntity<AgentProfile>(
      'agents',
      {
        id: editing?.id,
        createdAt: editing?.createdAt,
        isSample: false,
        name: form.name.trim(),
        roleType: form.roleType,
        description: form.description.trim(),
        objective: form.objective.trim(),
        systemInstructions: form.systemInstructions.trim(),
        modelConfig: form.modelConfig.trim(),
        tools: form.toolsText.split(',').map((s) => s.trim()).filter(Boolean),
        memorySettings: form.memorySettings.trim(),
        permissions: form.permissionsText.split(',').map((s) => s.trim()).filter(Boolean),
        status: form.status,
        executionHistory: editing?.executionHistory ?? [],
      },
      'agents',
      editing ? 'Updated agent profile' : 'Created agent profile',
      form.name.trim()
    );

    setModalOpen(false);
    pushToast('success', editing ? 'Agent configuration saved' : 'Agent profile created');
  };

  const handleTestPrompt = async (agent: AgentProfile) => {
    const entry: AgentExecutionLog = {
      id: generateUuid(),
      timestamp: new Date().toISOString(),
      inputSummary: agent.objective,
      outputSummary: 'Opened prompt test in NEURO AI Assistant.',
      mode: isLiveAiBackendConfigured() ? 'gemini-edge' : 'demo',
      status: 'completed',
    };
    await saveEntity<AgentProfile>(
      'agents',
      {
        ...agent,
        executionHistory: [entry, ...agent.executionHistory].slice(0, 20),
      },
      'agents',
      'Tested agent prompt',
      agent.name
    );
    openAiAssistant({
      task: 'explain_concept',
      prompt: `Run test prompt as ${agent.name}: ${agent.objective}`,
      context: `System Instructions: ${agent.systemInstructions}\nTools: ${agent.tools.join(', ')}\nMemory: ${agent.memorySettings}`,
      sourceLabel: agent.name,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Agent Laboratory
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Agent specifications, instructions, tool scopes, and permissions. Agents are configuration records and do not run autonomously in the background.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium whitespace-nowrap w-full sm:w-auto sm:shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Agent Profile</span>
        </button>
      </div>

      {workspace.agents.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="No agent profiles configured"
          description="Define structured agent specifications with system instructions, tool scopes, memory bounds, and approval permissions."
          actionLabel="Create Agent Profile"
          onAction={openCreate}
        />
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {workspace.agents.map((agent) => (
          <article
            key={agent.id}
            className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white break-words">
                      {agent.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {agent.roleType} · {agent.status} · {agent.executionHistory.length} logged runs
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(agent)}
                    aria-label={`Edit ${agent.name}`}
                    className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(agent)}
                    aria-label={`Delete ${agent.name}`}
                    className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 break-words">{agent.description}</p>

              <div className="text-xs space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 break-words">
                <p>
                  <strong className="text-slate-700 dark:text-slate-200">Objective:</strong>{' '}
                  <span className="text-slate-500 dark:text-slate-400">{agent.objective}</span>
                </p>
                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-words">
                  Model: {agent.modelConfig || 'Unassigned'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-700 dark:text-slate-200">Memory:</strong>{' '}
                  {agent.memorySettings || 'Stateless'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-700 dark:text-slate-200">Tools:</strong>{' '}
                  {agent.tools.join(' · ') || 'None assigned'}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  <strong className="text-slate-700 dark:text-slate-200">Permissions:</strong>{' '}
                  {agent.permissions.join(' · ') || 'Read-only'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <span className="text-slate-400">Manual invocation only</span>
              <button
                type="button"
                onClick={() => void handleTestPrompt(agent)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium whitespace-nowrap"
              >
                <Play className="w-3 h-3" />
                <span>Test Prompt</span>
              </button>
            </div>
          </article>
        ))}
      </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Configure ${editing.name}` : 'New Agent Profile'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="ag-name" className="block text-xs font-medium mb-1">
                Name *
              </label>
              <input
                id="ag-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ag-role" className="block text-xs font-medium mb-1">
                Role Type
              </label>
              <select
                id="ag-role"
                value={form.roleType}
                onChange={(e) => setForm({ ...form, roleType: e.target.value as AgentProfile['roleType'] })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="Research">Research</option>
                <option value="Learning">Learning</option>
                <option value="Business">Business</option>
                <option value="AI Explorer">AI Explorer</option>
                <option value="Content">Content</option>
                <option value="Project">Project</option>
              </select>
            </div>
            <div>
              <label htmlFor="ag-status" className="block text-xs font-medium mb-1">
                Status
              </label>
              <select
                id="ag-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as AgentProfile['status'] })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="Configured">Configured</option>
                <option value="Draft">Draft</option>
                <option value="Paused">Paused</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ag-desc" className="block text-xs font-medium mb-1">
              Description
            </label>
            <input
              id="ag-desc"
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ag-obj" className="block text-xs font-medium mb-1">
              Objective *
            </label>
            <input
              id="ag-obj"
              type="text"
              value={form.objective}
              onChange={(e) => setForm({ ...form, objective: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ag-sys" className="block text-xs font-medium mb-1">
              System Instructions *
            </label>
            <textarea
              id="ag-sys"
              rows={3}
              value={form.systemInstructions}
              onChange={(e) => setForm({ ...form, systemInstructions: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ag-model" className="block text-xs font-medium mb-1">
                Model Configuration
              </label>
              <input
                id="ag-model"
                type="text"
                value={form.modelConfig}
                onChange={(e) => setForm({ ...form, modelConfig: e.target.value })}
                placeholder="gemini-2.5-flash · temperature: 0.2"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ag-memory" className="block text-xs font-medium mb-1">
                Memory Settings
              </label>
              <input
                id="ag-memory"
                type="text"
                value={form.memorySettings}
                onChange={(e) => setForm({ ...form, memorySettings: e.target.value })}
                placeholder="Scoped to active workspace"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ag-tools" className="block text-xs font-medium mb-1">
                Tools (comma-separated)
              </label>
              <input
                id="ag-tools"
                type="text"
                value={form.toolsText}
                onChange={(e) => setForm({ ...form, toolsText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="ag-perms" className="block text-xs font-medium mb-1">
                Permissions (comma-separated)
              </label>
              <input
                id="ag-perms"
                type="text"
                value={form.permissionsText}
                onChange={(e) => setForm({ ...form, permissionsText: e.target.value })}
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
              Save Agent
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Agent Profile"
        message={`Remove "${deleteTarget?.name}" from Agent Laboratory?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await removeEntity('agents', deleteTarget.id, 'agents', 'Deleted agent profile', deleteTarget.name);
          pushToast('info', 'Agent deleted');
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
