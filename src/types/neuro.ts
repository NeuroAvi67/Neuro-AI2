export type ModuleId =
  | 'overview'
  | 'explorer'
  | 'academy'
  | 'knowledge'
  | 'research'
  | 'experiments'
  | 'projects'
  | 'agents'
  | 'automation'
  | 'business'
  | 'analytics'
  | 'settings';

export type SyncStatus = 'local' | 'pending_sync' | 'synced';

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  syncStatus: SyncStatus;
  isSample?: boolean;
}

export interface UserProfile {
  id: string;
  displayName: string;
  roleTitle: string;
  email: string;
  focusAreas: string[];
  theme: 'dark' | 'light';
  storageMode: 'local-first' | 'hybrid-supabase';
  notificationsEnabled: boolean;
  updatedAt: string;
}

export type ModelCategory =
  | 'Foundation LLM'
  | 'Reasoning Model'
  | 'Code & Engineering'
  | 'Multimodal'
  | 'Open Weights'
  | 'Embedding'
  | 'Agent Framework'
  | 'Developer Tool';

export interface AIModelRecord extends BaseEntity {
  name: string;
  provider: string;
  category: ModelCategory;
  description: string;
  capabilities: string[];
  contextWindow: string; // e.g., "1M tokens (verified)" or "Unverified"
  apiAvailable: boolean;
  freeTierAvailable: boolean;
  pricingInfo: string;
  officialWebsite: string;
  documentationUrl: string;
  lastVerifiedDate: string;
  personalNotes: string;
  isFavorite: boolean;
}

export interface LearningLesson {
  id: string;
  title: string;
  estimatedMinutes: number;
  concept: string;
  explanation: string;
  example: string;
  exercise: string;
  assessmentQuestion: string;
  assessmentHint: string;
  projectPrompt: string;
}

export interface LearningPath extends BaseEntity {
  slug: string;
  title: string;
  domain: 'AI Core' | 'Engineering' | 'Systems & Ops' | 'Venture';
  difficulty: 'Foundational' | 'Intermediate' | 'Advanced';
  summary: string;
  lessons: LearningLesson[];
}

export interface LearningProgressRecord extends BaseEntity {
  pathId: string;
  completedLessonIds: string[];
  lessonNotes: Record<string, string>;
  assessmentResponses: Record<string, string>;
}

export type KnowledgeCategory =
  | 'Note'
  | 'Article'
  | 'Research Paper'
  | 'Documentation'
  | 'Tutorial'
  | 'Book Note'
  | 'Code Snippet'
  | 'Useful Website'
  | 'Business Case Study';

export interface KnowledgeItem extends BaseEntity {
  title: string;
  category: KnowledgeCategory;
  content: string;
  tags: string[];
  sourceUrl: string;
  isFavorite: boolean;
  relatedIds: string[];
}

export type EvidenceClassification = 'verified_evidence' | 'hypothesis' | 'assumption';

export interface ResearchClaim {
  id: string;
  statement: string;
  classification: EvidenceClassification;
  sourceTitle: string;
  sourceUrl: string;
  supports: 'evidence' | 'counterevidence';
}

export interface ResearchProject extends BaseEntity {
  title: string;
  researchQuestion: string;
  objectives: string[];
  claims: ResearchClaim[];
  findings: string;
  conclusions: string;
  referencesList: string[];
  notes: string;
  reportSummary: string;
  status: 'Active' | 'Review' | 'Concluded';
}

export type ExperimentStatus = 'Planned' | 'Running' | 'Completed' | 'Archived';

export interface ExperimentRecord extends BaseEntity {
  title: string;
  objective: string;
  hypothesis: string;
  tools: string[];
  setup: string;
  procedure: string;
  observations: string;
  results: string;
  conclusion: string;
  lessonsLearned: string;
  status: ExperimentStatus;
}

export type ProjectStatus = 'Planning' | 'Active' | 'On Hold' | 'Completed';
export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface ProjectMilestone {
  id: string;
  title: string;
  completed: boolean;
  dueDate: string;
}

export interface ProjectRecord extends BaseEntity {
  title: string;
  description: string;
  status: ProjectStatus;
  priority: PriorityLevel;
  deadline: string;
  progress: number;
  notes: string;
  milestones: ProjectMilestone[];
  linkedExperimentIds: string[];
  linkedResearchIds: string[];
}

export interface TaskRecord extends BaseEntity {
  projectId: string;
  title: string;
  priority: PriorityLevel;
  dueDate: string;
  completed: boolean;
  notes: string;
}

export interface AgentExecutionLog {
  id: string;
  timestamp: string;
  inputSummary: string;
  outputSummary: string;
  mode: 'demo' | 'gemini-edge';
  status: 'completed' | 'error';
}

export interface AgentProfile extends BaseEntity {
  name: string;
  roleType: 'Research' | 'Learning' | 'Business' | 'AI Explorer' | 'Content' | 'Project';
  description: string;
  objective: string;
  systemInstructions: string;
  modelConfig: string;
  tools: string[];
  memorySettings: string;
  permissions: string[];
  status: 'Configured' | 'Paused' | 'Draft';
  executionHistory: AgentExecutionLog[];
}

export interface WorkflowExecutionLog {
  id: string;
  timestamp: string;
  status: 'approved_dry_run' | 'error' | 'awaiting_approval';
  message: string;
}

export interface WorkflowDefinition extends BaseEntity {
  name: string;
  description: string;
  trigger: string;
  conditions: string;
  actions: string[];
  schedule: string;
  requiresManualApproval: boolean;
  status: 'Draft' | 'Ready' | 'Paused';
  executionHistory: WorkflowExecutionLog[];
  errorLogs: string[];
}

export type OpportunityStage = 'Discovery' | 'Researching' | 'Validating' | 'Building' | 'Parked';

export interface BusinessIdea extends BaseEntity {
  title: string;
  problem: string;
  targetCustomer: string;
  proposedSolution: string;
  existingAlternatives: string;
  feasibility: 'Low' | 'Medium' | 'High';
  risks: string;
  requiredSkills: string[];
  estimatedCosts: string;
  validationEvidence: string;
  nextAction: string;
  stage: OpportunityStage;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  module: ModuleId;
  action: string;
  entityTitle: string;
}

export interface NeuroBackupPayload {
  schemaVersion: number;
  exportedAt: string;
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
