import type {
  AIModelRecord,
  LearningPath,
  LearningProgressRecord,
  NeuroBackupPayload,
  ProjectRecord,
  TaskRecord,
} from '../types/neuro';

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function sanitizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function isValidOptionalUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  return sanitizeExternalUrl(trimmed) !== '';
}

export function calculateLearningPathProgress(
  path: LearningPath,
  progressRecord?: LearningProgressRecord
): { completedCount: number; totalCount: number; percentage: number } {
  const totalCount = path.lessons.length;
  if (totalCount === 0) {
    return { completedCount: 0, totalCount: 0, percentage: 0 };
  }
  const lessonIds = new Set(path.lessons.map((l) => l.id));
  const completedCount = (progressRecord?.completedLessonIds ?? []).filter((id) =>
    lessonIds.has(id)
  ).length;
  const percentage = Math.round((completedCount / totalCount) * 100);
  return { completedCount, totalCount, percentage };
}

export function calculateProjectCompletion(
  project: ProjectRecord,
  tasks: TaskRecord[]
): number {
  const projectTasks = tasks.filter((t) => t.projectId === project.id);
  if (projectTasks.length === 0) {
    return Math.min(100, Math.max(0, project.progress));
  }
  const completed = projectTasks.filter((t) => t.completed).length;
  return Math.round((completed / projectTasks.length) * 100);
}

export interface ModelFilterOptions {
  search: string;
  category: string;
  freeTierOnly: boolean;
  favoritesOnly: boolean;
  sortBy: 'name' | 'provider' | 'recent' | 'verified';
}

export function filterAndSortModels(
  models: AIModelRecord[],
  options: ModelFilterOptions
): AIModelRecord[] {
  const q = options.search.trim().toLowerCase();
  const filtered = models.filter((model) => {
    if (options.category !== 'All' && model.category !== options.category) return false;
    if (options.freeTierOnly && !model.freeTierAvailable) return false;
    if (options.favoritesOnly && !model.isFavorite) return false;
    if (q) {
      const haystack = [
        model.name,
        model.provider,
        model.category,
        model.description,
        model.capabilities.join(' '),
        model.personalNotes,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (options.sortBy) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'provider':
        return a.provider.localeCompare(b.provider) || a.name.localeCompare(b.name);
      case 'verified':
        return b.lastVerifiedDate.localeCompare(a.lastVerifiedDate);
      case 'recent':
      default:
        return b.updatedAt.localeCompare(a.updatedAt);
    }
  });
}

export function validateBackupPayload(input: unknown): {
  valid: boolean;
  error?: string;
  payload?: NeuroBackupPayload;
} {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Backup file must contain a JSON object.' };
  }
  const obj = input as Record<string, unknown>;
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion < 1) {
    return { valid: false, error: 'Missing or invalid schemaVersion.' };
  }
  const requiredArrays = [
    'aiModels',
    'learningPaths',
    'learningProgress',
    'knowledgeItems',
    'researchProjects',
    'experiments',
    'projects',
    'tasks',
    'agents',
    'workflows',
    'businessIdeas',
    'activityLogs',
  ];
  for (const key of requiredArrays) {
    if (!Array.isArray(obj[key])) {
      return { valid: false, error: `Invalid backup structure: "${key}" must be an array.` };
    }
  }
  if (!obj.profile || typeof obj.profile !== 'object') {
    return { valid: false, error: 'Invalid backup structure: missing profile object.' };
  }
  return { valid: true, payload: obj as unknown as NeuroBackupPayload };
}

export function formatShortDate(isoString: string): string {
  if (!isoString) return 'N/A';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
