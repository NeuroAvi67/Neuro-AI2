import React, { useEffect, useRef, useState } from 'react';
import { Database, Download, Info, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { getSupabaseStatus } from '../services/supabaseClient';
import { isLiveAiBackendConfigured } from '../services/aiService';
import { indexedDbClient } from '../services/storage/indexedDbClient';
import { formatShortDate } from '../utils/logic';

export const SettingsModule: React.FC = () => {
  const {
    workspace,
    updateProfile,
    exportWorkspaceJson,
    importWorkspaceJson,
    clearSamples,
    resetWorkspace,
    lastBackupAt,
    pushToast,
  } = useNeuro();

  const [displayName, setDisplayName] = useState(workspace.profile.displayName);
  const [roleTitle, setRoleTitle] = useState(workspace.profile.roleTitle);
  const [focusText, setFocusText] = useState(workspace.profile.focusAreas.join(', '));
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    workspace.profile.notificationsEnabled
  );
  const [confirmClearSamples, setConfirmClearSamples] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDisplayName(workspace.profile.displayName);
    setRoleTitle(workspace.profile.roleTitle);
    setFocusText(workspace.profile.focusAreas.join(', '));
    setNotificationsEnabled(workspace.profile.notificationsEnabled);
  }, [workspace.profile]);

  const supabaseStatus = getSupabaseStatus();
  const aiConfigured = isLiveAiBackendConfigured();
  const idbSupported = indexedDbClient.isIndexedDbSupported();

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      pushToast('error', 'Display Name cannot be empty');
      return;
    }
    updateProfile({
      displayName: displayName.trim(),
      roleTitle: roleTitle.trim(),
      focusAreas: focusText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      notificationsEnabled,
    });
    pushToast('success', 'Profile saved to local preferences');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importWorkspaceJson(text);
    } catch (err) {
      pushToast('error', 'Restore failed', err instanceof Error ? err.message : 'Invalid JSON backup');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
          Settings & System Control
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, theme, local IndexedDB storage, backups, and integration diagnostics.
        </p>
      </div>

      {/* Profile & Appearance */}
      <section className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
          Profile & Appearance
        </h3>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium mb-1">
                Operator Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-role" className="block text-xs font-medium mb-1">
                Role / Focus Title
              </label>
              <input
                id="prof-role"
                type="text"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-focus" className="block text-xs font-medium mb-1">
              Focus Areas (comma-separated)
            </label>
            <input
              id="prof-focus"
              type="text"
              value={focusText}
              onChange={(e) => setFocusText(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Theme:</span>
                <button
                  type="button"
                  onClick={() => updateProfile({ theme: 'dark' })}
                  className={`px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-lg text-xs font-medium border ${
                    workspace.profile.theme === 'dark'
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Dark (Default)
                </button>
                <button
                  type="button"
                  onClick={() => updateProfile({ theme: 'light' })}
                  className={`px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-lg text-xs font-medium border ${
                    workspace.profile.theme === 'light'
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Light
                </button>
              </div>
              <label className="inline-flex items-center gap-2 min-h-[36px] text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationsEnabled}
                  onChange={(e) => {
                    const nextVal = e.target.checked;
                    setNotificationsEnabled(nextVal);
                    updateProfile({ notificationsEnabled: nextVal });
                  }}
                  className="w-4 h-4"
                />
                <span>Show task queue alerts</span>
              </label>
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
            >
              Save Profile
            </button>
          </div>
        </form>
      </section>

      {/* Storage & Backup */}
      <section className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Data Management, Export & Backup
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All records persist offline in IndexedDB (neuro_ai_os_db · {idbSupported ? 'Active' : 'Memory Fallback'}). Last export:{' '}
              <span className="font-mono">{lastBackupAt ? formatShortDate(lastBackupAt) : 'Never'}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 text-xs">
          {[
            { label: 'AI Models', count: workspace.aiModels.length },
            { label: 'Learning Paths', count: workspace.learningPaths.length },
            { label: 'Knowledge Entries', count: workspace.knowledgeItems.length },
            { label: 'Research Studies', count: workspace.researchProjects.length },
            { label: 'Experiments', count: workspace.experiments.length },
            { label: 'Projects', count: workspace.projects.length },
            { label: 'Tasks', count: workspace.tasks.length },
            { label: 'Agents & Workflows', count: workspace.agents.length + workspace.workflows.length },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-lg bg-slate-50 dark:bg-[#060A13] border border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center justify-between gap-2"
            >
              <span className="text-slate-500 dark:text-slate-400 truncate">{stat.label}</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {stat.count}
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={exportWorkspaceJson}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium w-full sm:w-auto"
          >
            <Download className="w-4 h-4" />
            <span>Export Full JSON Backup</span>
          </button>

          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportFile}
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium w-full sm:w-auto"
          >
            <Upload className="w-4 h-4" />
            <span>Restore from JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearSamples(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 text-xs font-medium w-full sm:w-auto"
          >
            <Trash2 className="w-4 h-4" />
            <span>Remove Sample Records</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetAll(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-xs font-medium w-full sm:w-auto"
          >
            <Trash2 className="w-4 h-4" />
            <span>Reset Workspace</span>
          </button>
        </div>
      </section>

      {/* Storage & Security Information */}
      <section className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Architecture, Integrations & Security
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#060A13] border border-slate-200 dark:border-slate-800 space-y-1">
            <p className="font-semibold text-slate-800 dark:text-slate-200">Supabase Cloud Sync</p>
            <p className="text-slate-500 dark:text-slate-400">
              Status: {supabaseStatus.configured ? 'Configured via VITE_SUPABASE_URL' : 'Not configured (Local-First Mode active)'}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#060A13] border border-slate-200 dark:border-slate-800 space-y-1">
            <p className="font-semibold text-slate-800 dark:text-slate-200">Gemini AI Backend</p>
            <p className="text-slate-500 dark:text-slate-400">
              Status: {aiConfigured ? 'Edge Function Endpoint Active' : 'Local Demo Mode (No secret exposed in frontend)'}
            </p>
          </div>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Security Guarantee: Private credentials such as GEMINI_API_KEY are strictly isolated to server-side Supabase Edge Function secrets and never bundled into static GitHub Pages JavaScript or browser storage.
        </p>
      </section>

      {/* Application Information */}
      <section className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-500" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Application Information
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#060A13] border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 block">Operating System</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">NEURO AI OS · Static Vite SPA</span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#060A13] border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 block">Storage Engine</span>
            <span className="font-mono text-slate-900 dark:text-slate-100 inline-flex items-center gap-1">
              <Database className="w-3 h-3 text-blue-500" />
              IndexedDB (Offline-First)
            </span>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#060A13] border border-slate-200 dark:border-slate-800">
            <span className="text-slate-500 dark:text-slate-400 block">Cost Tier</span>
            <span className="font-mono text-slate-900 dark:text-slate-100">₹0 Open-Source Stack</span>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmClearSamples}
        title="Remove Sample Demonstration Records"
        message="This removes sample demonstration records while keeping your personal entries and the 14 Learning Academy curriculum paths."
        confirmLabel="Remove Samples"
        danger={false}
        onConfirm={async () => {
          await clearSamples();
          setConfirmClearSamples(false);
        }}
        onCancel={() => setConfirmClearSamples(false)}
      />

      <ConfirmDialog
        open={confirmResetAll}
        title="Reset Entire Workspace"
        message="This clears all local IndexedDB stores and restores the initial baseline sample workspace. Export a JSON backup first if needed."
        confirmLabel="Reset Everything"
        onConfirm={async () => {
          await resetWorkspace(true);
          setConfirmResetAll(false);
        }}
        onCancel={() => setConfirmResetAll(false)}
      />
    </div>
  );
};
