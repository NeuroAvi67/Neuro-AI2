import { indexedDbClient, STORE_NAMES, type StoreName } from './indexedDbClient';
import {
  DEFAULT_USER_PROFILE,
  SEED_AGENTS,
  SEED_AI_MODELS,
  SEED_BUSINESS_IDEAS,
  SEED_EXPERIMENTS,
  SEED_KNOWLEDGE_ITEMS,
  SEED_LEARNING_PATHS,
  SEED_PROJECTS,
  SEED_RESEARCH_PROJECTS,
  SEED_TASKS,
  SEED_WORKFLOWS,
} from './seedData';
import type {
  ActivityLog,
  AgentProfile,
  AIModelRecord,
  BaseEntity,
  BusinessIdea,
  ExperimentRecord,
  KnowledgeItem,
  LearningPath,
  LearningProgressRecord,
  ModuleId,
  NeuroBackupPayload,
  ProjectRecord,
  ResearchProject,
  TaskRecord,
  UserProfile,
  WorkflowDefinition,
} from '../../types/neuro';
import { generateUuid, validateBackupPayload } from '../../utils/logic';

const PROFILE_STORAGE_KEY = 'neuro_ai_profile_v1';
const SEED_FLAG_KEY = 'neuro_ai_seeded_v1';
const LAST_BACKUP_KEY = 'neuro_ai_last_backup_v1';

export interface WorkspaceSnapshot {
  profile: UserProfile;
  aiModels: AIModelRecord[];
  learningPaths: LearningPath[];
  learningProgress: LearningProgressRecord[];
  knowledgeItems: KnowledgeItem[];
  researchProjects: ResearchProject[];
  experiments: ExperimentRecord[];
  projects: ProjectRecord[];
  tasks: TaskRecord[];
  agents: AgentProfile[];
  workflows: WorkflowDefinition[];
  businessIdeas: BusinessIdea[];
  activityLogs: ActivityLog[];
}

export class NeuroRepository {
  public getProfile(): UserProfile {
    try {
      const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return DEFAULT_USER_PROFILE;
      const parsed = JSON.parse(raw) as Partial<UserProfile>;
      return {
        ...DEFAULT_USER_PROFILE,
        ...parsed,
      };
    } catch {
      return DEFAULT_USER_PROFILE;
    }
  }

  public saveProfile(profile: UserProfile): UserProfile {
    const updated: UserProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors gracefully
    }
    return updated;
  }

  public getLastBackupTimestamp(): string | null {
    try {
      return window.localStorage.getItem(LAST_BACKUP_KEY);
    } catch {
      return null;
    }
  }

  public async initializeAndLoadAll(): Promise<WorkspaceSnapshot> {
    const alreadySeeded = window.localStorage.getItem(SEED_FLAG_KEY) === 'true';

    if (!alreadySeeded) {
      await this.seedInitialWorkspace();
      window.localStorage.setItem(SEED_FLAG_KEY, 'true');
    }

    const [
      aiModels,
      learningPaths,
      learningProgress,
      knowledgeItems,
      researchProjects,
      experiments,
      projects,
      tasks,
      agents,
      workflows,
      businessIdeas,
      activityLogs,
    ] = await Promise.all([
      indexedDbClient.getAll<AIModelRecord>('aiModels'),
      indexedDbClient.getAll<LearningPath>('learningPaths'),
      indexedDbClient.getAll<LearningProgressRecord>('learningProgress'),
      indexedDbClient.getAll<KnowledgeItem>('knowledgeItems'),
      indexedDbClient.getAll<ResearchProject>('researchProjects'),
      indexedDbClient.getAll<ExperimentRecord>('experiments'),
      indexedDbClient.getAll<ProjectRecord>('projects'),
      indexedDbClient.getAll<TaskRecord>('tasks'),
      indexedDbClient.getAll<AgentProfile>('agents'),
      indexedDbClient.getAll<WorkflowDefinition>('workflows'),
      indexedDbClient.getAll<BusinessIdea>('businessIdeas'),
      indexedDbClient.getAll<ActivityLog>('activityLogs'),
    ]);

    return {
      profile: this.getProfile(),
      aiModels,
      learningPaths,
      learningProgress,
      knowledgeItems,
      researchProjects,
      experiments,
      projects,
      tasks,
      agents,
      workflows,
      businessIdeas,
      activityLogs: activityLogs.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    };
  }

  public async seedInitialWorkspace(): Promise<void> {
    await Promise.all([
      indexedDbClient.bulkPut('aiModels', SEED_AI_MODELS),
      indexedDbClient.bulkPut('learningPaths', SEED_LEARNING_PATHS),
      indexedDbClient.bulkPut('knowledgeItems', SEED_KNOWLEDGE_ITEMS),
      indexedDbClient.bulkPut('researchProjects', SEED_RESEARCH_PROJECTS),
      indexedDbClient.bulkPut('experiments', SEED_EXPERIMENTS),
      indexedDbClient.bulkPut('projects', SEED_PROJECTS),
      indexedDbClient.bulkPut('tasks', SEED_TASKS),
      indexedDbClient.bulkPut('agents', SEED_AGENTS),
      indexedDbClient.bulkPut('workflows', SEED_WORKFLOWS),
      indexedDbClient.bulkPut('businessIdeas', SEED_BUSINESS_IDEAS),
    ]);

    const initialLog: ActivityLog = {
      id: generateUuid(),
      timestamp: new Date().toISOString(),
      module: 'overview',
      action: 'Initialized local-first NEURO AI workspace with sample records',
      entityTitle: 'Workspace Seed',
    };
    await indexedDbClient.put('activityLogs', initialLog);
  }

  public async upsertRecord<T extends BaseEntity>(
    store: StoreName,
    record: Omit<T, 'id' | 'createdAt' | 'updatedAt' | 'syncStatus'> & Partial<Pick<T, 'id' | 'createdAt' | 'isSample'>>,
    module: ModuleId,
    actionLabel: string,
    entityTitle: string
  ): Promise<{ saved: T; log: ActivityLog }> {
    const now = new Date().toISOString();
    const saved = {
      ...record,
      id: record.id ?? generateUuid(),
      createdAt: record.createdAt ?? now,
      updatedAt: now,
      syncStatus: 'local',
    } as T;

    await indexedDbClient.put(store, saved);
    const log = await this.appendActivity(module, actionLabel, entityTitle);
    return { saved, log };
  }

  public async deleteRecord(
    store: StoreName,
    id: string,
    module: ModuleId,
    actionLabel: string,
    entityTitle: string
  ): Promise<ActivityLog> {
    await indexedDbClient.delete(store, id);
    return this.appendActivity(module, actionLabel, entityTitle);
  }

  public async appendActivity(
    module: ModuleId,
    action: string,
    entityTitle: string
  ): Promise<ActivityLog> {
    const log: ActivityLog = {
      id: generateUuid(),
      timestamp: new Date().toISOString(),
      module,
      action,
      entityTitle,
    };
    await indexedDbClient.put('activityLogs', log);
    return log;
  }

  public async exportBackup(): Promise<NeuroBackupPayload> {
    const snapshot = await this.initializeAndLoadAll();
    const exportedAt = new Date().toISOString();
    try {
      window.localStorage.setItem(LAST_BACKUP_KEY, exportedAt);
    } catch {
      // ignore
    }
    return {
      schemaVersion: 1,
      exportedAt,
      ...snapshot,
    };
  }

  public async importBackup(rawJson: string): Promise<WorkspaceSnapshot> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('The selected file is not valid JSON.');
    }

    const validation = validateBackupPayload(parsed);
    if (!validation.valid || !validation.payload) {
      throw new Error(validation.error ?? 'Backup validation failed.');
    }

    const payload = validation.payload;
    await indexedDbClient.clearAllStores();

    await Promise.all([
      indexedDbClient.bulkPut('aiModels', payload.aiModels),
      indexedDbClient.bulkPut('learningPaths', payload.learningPaths),
      indexedDbClient.bulkPut('learningProgress', payload.learningProgress),
      indexedDbClient.bulkPut('knowledgeItems', payload.knowledgeItems),
      indexedDbClient.bulkPut('researchProjects', payload.researchProjects),
      indexedDbClient.bulkPut('experiments', payload.experiments),
      indexedDbClient.bulkPut('projects', payload.projects),
      indexedDbClient.bulkPut('tasks', payload.tasks),
      indexedDbClient.bulkPut('agents', payload.agents),
      indexedDbClient.bulkPut('workflows', payload.workflows),
      indexedDbClient.bulkPut('businessIdeas', payload.businessIdeas),
      indexedDbClient.bulkPut('activityLogs', payload.activityLogs),
    ]);

    this.saveProfile(payload.profile);
    window.localStorage.setItem(SEED_FLAG_KEY, 'true');
    await this.appendActivity('settings', 'Imported JSON backup archive', `Schema v${payload.schemaVersion}`);
    return this.initializeAndLoadAll();
  }

  public async clearSampleRecordsOnly(): Promise<WorkspaceSnapshot> {
    for (const store of STORE_NAMES) {
      if (store === 'activityLogs' || store === 'learningPaths') continue;
      const items = await indexedDbClient.getAll<{ id: string; isSample?: boolean }>(store);
      const nonSample = items.filter((item) => !item.isSample);
      await indexedDbClient.clearStore(store);
      await indexedDbClient.bulkPut(store, nonSample);
    }
    await this.appendActivity('settings', 'Removed sample demonstration records', 'Clean Workspace');
    return this.initializeAndLoadAll();
  }

  public async restoreLearningCurriculum(): Promise<WorkspaceSnapshot> {
    await indexedDbClient.bulkPut('learningPaths', SEED_LEARNING_PATHS);
    await this.appendActivity('academy', 'Restored 14 built-in curriculum learning paths', 'Learning Academy');
    return this.initializeAndLoadAll();
  }

  public async resetAllData(reseed: boolean): Promise<WorkspaceSnapshot> {
    await indexedDbClient.clearAllStores();
    if (reseed) {
      window.localStorage.removeItem(SEED_FLAG_KEY);
    } else {
      window.localStorage.setItem(SEED_FLAG_KEY, 'true');
    }
    return this.initializeAndLoadAll();
  }
}

export const neuroRepository = new NeuroRepository();
