import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { neuroRepository, type WorkspaceSnapshot } from '../services/storage/repository';
import { DEFAULT_USER_PROFILE } from '../services/storage/seedData';
import type {
  AgentProfile,
  AIModelRecord,
  BaseEntity,
  BusinessIdea,
  ExperimentRecord,
  KnowledgeItem,
  LearningProgressRecord,
  ModuleId,
  ProjectRecord,
  ResearchProject,
  TaskRecord,
  UserProfile,
  WorkflowDefinition,
} from '../types/neuro';
import type { StoreName } from '../services/storage/indexedDbClient';
import type { AiTaskType } from '../services/aiService';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  detail?: string;
}

export interface AiPromptPreset {
  task: AiTaskType;
  prompt: string;
  context?: string;
  sourceLabel?: string;
}

interface NeuroContextValue {
  loading: boolean;
  error: string | null;
  workspace: WorkspaceSnapshot;
  activeModule: ModuleId;
  setActiveModule: (module: ModuleId) => void;
  toasts: ToastMessage[];
  pushToast: (type: ToastMessage['type'], title: string, detail?: string) => void;
  dismissToast: (id: string) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  toggleTheme: () => void;
  saveEntity: <T extends BaseEntity>(
    store: StoreName,
    record: Omit<T, 'id' | 'createdAt' | 'updatedAt' | 'syncStatus'> & Partial<Pick<T, 'id' | 'createdAt' | 'isSample'>>,
    module: ModuleId,
    actionLabel: string,
    entityTitle: string
  ) => Promise<T>;
  removeEntity: (
    store: StoreName,
    id: string,
    module: ModuleId,
    actionLabel: string,
    entityTitle: string
  ) => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  exportWorkspaceJson: () => Promise<void>;
  importWorkspaceJson: (jsonText: string) => Promise<void>;
  clearSamples: () => Promise<void>;
  restoreCurriculum: () => Promise<void>;
  resetWorkspace: (reseed: boolean) => Promise<void>;
  lastBackupAt: string | null;
  aiPreset: AiPromptPreset | null;
  openAiAssistant: (preset: AiPromptPreset) => void;
  closeAiAssistant: () => void;
}

const VALID_MODULES: ModuleId[] = [
  'overview',
  'explorer',
  'academy',
  'knowledge',
  'research',
  'experiments',
  'projects',
  'agents',
  'automation',
  'business',
  'analytics',
  'settings',
];

function parseHashModule(): ModuleId {
  if (typeof window === 'undefined') return 'overview';
  const raw = window.location.hash.replace(/^#\/?/, '').trim() as ModuleId;
  return VALID_MODULES.includes(raw) ? raw : 'overview';
}

const EMPTY_SNAPSHOT: WorkspaceSnapshot = {
  profile: DEFAULT_USER_PROFILE,
  aiModels: [],
  learningPaths: [],
  learningProgress: [],
  knowledgeItems: [],
  researchProjects: [],
  experiments: [],
  projects: [],
  tasks: [],
  agents: [],
  workflows: [],
  businessIdeas: [],
  activityLogs: [],
};

const NeuroContext = createContext<NeuroContextValue | null>(null);

export const NeuroProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot>(EMPTY_SNAPSHOT);
  const [activeModule, setActiveModuleState] = useState<ModuleId>(parseHashModule);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(() =>
    neuroRepository.getLastBackupTimestamp()
  );
  const [aiPreset, setAiPreset] = useState<AiPromptPreset | null>(null);

  const pushToast = useCallback((type: ToastMessage['type'], title: string, detail?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, detail }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const syncHtmlTheme = useCallback((theme: 'dark' | 'light') => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  const refreshWorkspace = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const snapshot = await neuroRepository.initializeAndLoadAll();
      setWorkspace(snapshot);
      syncHtmlTheme(snapshot.profile.theme);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to initialize local workspace.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [syncHtmlTheme]);

  useEffect(() => {
    void refreshWorkspace();
  }, [refreshWorkspace]);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveModuleState(parseHashModule());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const setActiveModule = useCallback((module: ModuleId) => {
    setActiveModuleState(module);
    if (typeof window !== 'undefined') {
      window.location.hash = `#/${module}`;
    }
  }, []);

  const updateProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      const next = neuroRepository.saveProfile({
        ...workspace.profile,
        ...updates,
      });
      syncHtmlTheme(next.theme);
      setWorkspace((prev) => ({ ...prev, profile: next }));
    },
    [syncHtmlTheme, workspace.profile]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = workspace.profile.theme === 'dark' ? 'light' : 'dark';
    updateProfile({ theme: nextTheme });
    pushToast('info', `Switched to ${nextTheme === 'dark' ? 'Dark' : 'Light'} theme`);
  }, [pushToast, updateProfile, workspace.profile.theme]);

  const saveEntity = useCallback(
    async <T extends BaseEntity>(
      store: StoreName,
      record: Omit<T, 'id' | 'createdAt' | 'updatedAt' | 'syncStatus'> & Partial<Pick<T, 'id' | 'createdAt' | 'isSample'>>,
      module: ModuleId,
      actionLabel: string,
      entityTitle: string
    ): Promise<T> => {
      const { saved, log } = await neuroRepository.upsertRecord<T>(
        store,
        record,
        module,
        actionLabel,
        entityTitle
      );

      setWorkspace((prev) => {
        const list = prev[store as keyof WorkspaceSnapshot] as unknown as T[];
        const exists = list.some((item) => item.id === saved.id);
        const updatedList = exists
          ? list.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...list];
        return {
          ...prev,
          [store]: updatedList,
          activityLogs: [log, ...prev.activityLogs].slice(0, 100),
        };
      });

      return saved;
    },
    []
  );

  const removeEntity = useCallback(
    async (
      store: StoreName,
      id: string,
      module: ModuleId,
      actionLabel: string,
      entityTitle: string
    ) => {
      const log = await neuroRepository.deleteRecord(store, id, module, actionLabel, entityTitle);
      setWorkspace((prev) => {
        const list = prev[store as keyof WorkspaceSnapshot] as unknown as Array<{ id: string }>;
        return {
          ...prev,
          [store]: list.filter((item) => item.id !== id),
          activityLogs: [log, ...prev.activityLogs].slice(0, 100),
        };
      });
    },
    []
  );

  const exportWorkspaceJson = useCallback(async () => {
    const payload = await neuroRepository.exportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `neuro-ai-backup-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setLastBackupAt(payload.exportedAt);
    pushToast('success', 'Workspace backup exported', `Saved neuro-ai-backup-${dateStamp}.json`);
  }, [pushToast]);

  const importWorkspaceJson = useCallback(
    async (jsonText: string) => {
      const snapshot = await neuroRepository.importBackup(jsonText);
      setWorkspace(snapshot);
      syncHtmlTheme(snapshot.profile.theme);
      pushToast('success', 'Backup restored', 'All local IndexedDB stores updated.');
    },
    [pushToast, syncHtmlTheme]
  );

  const clearSamples = useCallback(async () => {
    const snapshot = await neuroRepository.clearSampleRecordsOnly();
    setWorkspace(snapshot);
    pushToast('info', 'Sample records removed', 'Personal records and Learning Academy tracks preserved.');
  }, [pushToast]);

  const restoreCurriculum = useCallback(async () => {
    const snapshot = await neuroRepository.restoreLearningCurriculum();
    setWorkspace(snapshot);
    pushToast('success', 'Curriculum restored', '14 Learning Academy paths are available.');
  }, [pushToast]);

  const resetWorkspace = useCallback(
    async (reseed: boolean) => {
      const snapshot = await neuroRepository.resetAllData(reseed);
      setWorkspace(snapshot);
      syncHtmlTheme(snapshot.profile.theme);
      pushToast(
        'info',
        reseed ? 'Workspace reset to initial sample state' : 'Workspace cleared completely'
      );
    },
    [pushToast, syncHtmlTheme]
  );

  const openAiAssistant = useCallback((preset: AiPromptPreset) => {
    setAiPreset(preset);
  }, []);

  const closeAiAssistant = useCallback(() => {
    setAiPreset(null);
  }, []);

  return (
    <NeuroContext.Provider
      value={{
        loading,
        error,
        workspace,
        activeModule,
        setActiveModule,
        toasts,
        pushToast,
        dismissToast,
        updateProfile,
        toggleTheme,
        saveEntity,
        removeEntity,
        refreshWorkspace,
        exportWorkspaceJson,
        importWorkspaceJson,
        clearSamples,
        restoreCurriculum,
        resetWorkspace,
        lastBackupAt,
        aiPreset,
        openAiAssistant,
        closeAiAssistant,
      }}
    >
      {children}
    </NeuroContext.Provider>
  );
};

export function useNeuro(): NeuroContextValue {
  const ctx = useContext(NeuroContext);
  if (!ctx) throw new Error('useNeuro must be used within NeuroProvider');
  return ctx;
}

export type StoreEntityMap = {
  aiModels: AIModelRecord;
  learningProgress: LearningProgressRecord;
  knowledgeItems: KnowledgeItem;
  researchProjects: ResearchProject;
  experiments: ExperimentRecord;
  projects: ProjectRecord;
  tasks: TaskRecord;
  agents: AgentProfile;
  workflows: WorkflowDefinition;
  businessIdeas: BusinessIdea;
};
