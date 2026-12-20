import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLearningPathProgress,
  calculateProjectCompletion,
  filterAndSortModels,
  isValidOptionalUrl,
  sanitizeExternalUrl,
  validateBackupPayload,
} from './logic';
import type {
  AIModelRecord,
  LearningPath,
  LearningProgressRecord,
  ProjectRecord,
  TaskRecord,
} from '../types/neuro';

test('sanitizeExternalUrl blocks javascript and data URIs while preserving https', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalUrl('https://ai.google.dev/'), 'https://ai.google.dev/');
  assert.equal(isValidOptionalUrl(''), true);
  assert.equal(isValidOptionalUrl('ftp://example.com'), false);
});

test('calculateLearningPathProgress returns accurate percentage', () => {
  const path: LearningPath = {
    id: 'p1',
    slug: 'llm',
    title: 'LLMs',
    domain: 'AI Core',
    difficulty: 'Intermediate',
    summary: 'Summary',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    syncStatus: 'local',
    lessons: [
      {
        id: 'l1',
        title: 'L1',
        estimatedMinutes: 15,
        concept: 'c',
        explanation: 'e',
        example: 'ex',
        exercise: 'exe',
        assessmentQuestion: 'q',
        assessmentHint: 'h',
        projectPrompt: 'p',
      },
      {
        id: 'l2',
        title: 'L2',
        estimatedMinutes: 20,
        concept: 'c',
        explanation: 'e',
        example: 'ex',
        exercise: 'exe',
        assessmentQuestion: 'q',
        assessmentHint: 'h',
        projectPrompt: 'p',
      },
    ],
  };

  const progress: LearningProgressRecord = {
    id: 'prog1',
    pathId: 'p1',
    completedLessonIds: ['l1', 'nonexistent-id'],
    lessonNotes: {},
    assessmentResponses: {},
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    syncStatus: 'local',
  };

  const result = calculateLearningPathProgress(path, progress);
  assert.equal(result.completedCount, 1);
  assert.equal(result.totalCount, 2);
  assert.equal(result.percentage, 50);
});

test('calculateProjectCompletion computes from tasks when present', () => {
  const project: ProjectRecord = {
    id: 'proj-1',
    title: 'Test Project',
    description: 'Desc',
    status: 'Active',
    priority: 'High',
    deadline: '2026-12-31',
    progress: 10,
    notes: '',
    milestones: [],
    linkedExperimentIds: [],
    linkedResearchIds: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    syncStatus: 'local',
  };

  const tasks: TaskRecord[] = [
    {
      id: 't1',
      projectId: 'proj-1',
      title: 'Task 1',
      priority: 'High',
      dueDate: '2026-12-20',
      completed: true,
      notes: '',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      syncStatus: 'local',
    },
    {
      id: 't2',
      projectId: 'proj-1',
      title: 'Task 2',
      priority: 'Medium',
      dueDate: '2026-12-25',
      completed: false,
      notes: '',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      syncStatus: 'local',
    },
  ];

  assert.equal(calculateProjectCompletion(project, tasks), 50);
  assert.equal(calculateProjectCompletion(project, []), 10);
});

test('filterAndSortModels filters by search, category, freeTier and sorts alphabetically', () => {
  const base = {
    description: 'Model description',
    capabilities: ['Reasoning'],
    contextWindow: '128K',
    apiAvailable: true,
    pricingInfo: 'Free tier available',
    officialWebsite: 'https://example.com',
    documentationUrl: 'https://example.com/docs',
    lastVerifiedDate: '2026-10-01',
    personalNotes: '',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    syncStatus: 'local' as const,
  };

  const models: AIModelRecord[] = [
    {
      ...base,
      id: 'm1',
      name: 'Zeta Reasoning',
      provider: 'OpenLabs',
      category: 'Reasoning Model',
      freeTierAvailable: true,
      isFavorite: true,
    },
    {
      ...base,
      id: 'm2',
      name: 'Alpha Embed',
      provider: 'VectorCo',
      category: 'Embedding',
      freeTierAvailable: false,
      isFavorite: false,
    },
    {
      ...base,
      id: 'm3',
      name: 'Beta Reasoning',
      provider: 'OpenLabs',
      category: 'Reasoning Model',
      freeTierAvailable: true,
      isFavorite: false,
    },
  ];

  const result = filterAndSortModels(models, {
    search: 'openlabs',
    category: 'Reasoning Model',
    freeTierOnly: true,
    favoritesOnly: false,
    sortBy: 'name',
  });

  assert.equal(result.length, 2);
  assert.equal(result[0].name, 'Beta Reasoning');
  assert.equal(result[1].name, 'Zeta Reasoning');
});

test('validateBackupPayload rejects malformed objects and accepts valid payloads', () => {
  assert.equal(validateBackupPayload(null).valid, false);
  assert.equal(validateBackupPayload({ schemaVersion: 1 }).valid, false);

  const valid = validateBackupPayload({
    schemaVersion: 1,
    exportedAt: '2026-12-19T00:00:00Z',
    profile: { id: 'p1', displayName: 'Avi' },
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
  });
  assert.equal(valid.valid, true);
});
