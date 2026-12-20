import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Circle,
  FolderKanban,
  Pencil,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import type { PriorityLevel, ProjectMilestone, ProjectRecord, ProjectStatus, TaskRecord } from '../types/neuro';
import { calculateProjectCompletion, generateUuid } from '../utils/logic';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

export const ProjectManagerModule: React.FC = () => {
  const { workspace, saveEntity, removeEntity, pushToast } = useNeuro();
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    () => workspace.projects[0]?.id ?? ''
  );

  const activeProject = useMemo(
    () =>
      workspace.projects.find((p) => p.id === selectedProjectId) ??
      workspace.projects[0] ??
      null,
    [workspace.projects, selectedProjectId]
  );

  const projectTasks = useMemo(
    () =>
      activeProject
        ? workspace.tasks.filter((t) => t.projectId === activeProject.id)
        : [],
    [workspace.tasks, activeProject]
  );

  // Project modal
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState<ProjectRecord | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('Active');
  const [projPriority, setProjPriority] = useState<PriorityLevel>('High');
  const [projDeadline, setProjDeadline] = useState('');
  const [projNotes, setProjNotes] = useState('');
  const [projLinkedRes, setProjLinkedRes] = useState<string[]>([]);
  const [projLinkedExp, setProjLinkedExp] = useState<string[]>([]);
  const [projError, setProjError] = useState<string | null>(null);

  // Task inline creation & editing
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<PriorityLevel>('Medium');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [taskError, setTaskError] = useState<string | null>(null);

  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskPriority, setEditTaskPriority] = useState<PriorityLevel>('Medium');
  const [editTaskDue, setEditTaskDue] = useState('');
  const [editTaskNotes, setEditTaskNotes] = useState('');
  const [editTaskError, setEditTaskError] = useState<string | null>(null);

  // Milestone inline creation
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDue, setNewMilestoneDue] = useState('');
  const [milestoneError, setMilestoneError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ProjectRecord | null>(null);

  const openCreateProject = () => {
    setEditingProj(null);
    setProjTitle('');
    setProjDesc('');
    setProjStatus('Active');
    setProjPriority('High');
    setProjDeadline('');
    setProjNotes('');
    setProjLinkedRes([]);
    setProjLinkedExp([]);
    setProjError(null);
    setProjModalOpen(true);
  };

  const openEditProject = (proj: ProjectRecord) => {
    setEditingProj(proj);
    setProjTitle(proj.title);
    setProjDesc(proj.description);
    setProjStatus(proj.status);
    setProjPriority(proj.priority);
    setProjDeadline(proj.deadline);
    setProjNotes(proj.notes);
    setProjLinkedRes(proj.linkedResearchIds);
    setProjLinkedExp(proj.linkedExperimentIds);
    setProjError(null);
    setProjModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim()) {
      setProjError('Project Title is required.');
      return;
    }

    const saved = await saveEntity<ProjectRecord>(
      'projects',
      {
        id: editingProj?.id,
        createdAt: editingProj?.createdAt,
        isSample: false,
        title: projTitle.trim(),
        description: projDesc.trim(),
        status: projStatus,
        priority: projPriority,
        deadline: projDeadline,
        progress: editingProj?.progress ?? 0,
        notes: projNotes.trim(),
        milestones: editingProj?.milestones ?? [],
        linkedExperimentIds: projLinkedExp,
        linkedResearchIds: projLinkedRes,
      },
      'projects',
      editingProj ? 'Updated project' : 'Created project',
      projTitle.trim()
    );

    setSelectedProjectId(saved.id);
    setProjModalOpen(false);
    pushToast('success', editingProj ? 'Project updated' : 'Project created');
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    if (!newTaskTitle.trim()) {
      setTaskError('Enter a task title before adding.');
      return;
    }
    setTaskError(null);

    await saveEntity<TaskRecord>(
      'tasks',
      {
        projectId: activeProject.id,
        title: newTaskTitle.trim(),
        priority: newTaskPriority,
        dueDate: newTaskDue,
        completed: false,
        notes: '',
        isSample: false,
      },
      'projects',
      'Added task',
      newTaskTitle.trim()
    );

    setNewTaskTitle('');
    setNewTaskDue('');
    pushToast('success', 'Task added');
  };

  const openEditTask = (task: TaskRecord) => {
    setEditingTask(task);
    setEditTaskTitle(task.title);
    setEditTaskPriority(task.priority);
    setEditTaskDue(task.dueDate);
    setEditTaskNotes(task.notes);
    setEditTaskError(null);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    if (!editTaskTitle.trim()) {
      setEditTaskError('Task title is required.');
      return;
    }

    await saveEntity<TaskRecord>(
      'tasks',
      {
        ...editingTask,
        title: editTaskTitle.trim(),
        priority: editTaskPriority,
        dueDate: editTaskDue,
        notes: editTaskNotes.trim(),
      },
      'projects',
      'Updated task',
      editTaskTitle.trim()
    );
    setEditingTask(null);
    pushToast('success', 'Task updated');
  };

  const handleToggleTask = async (task: TaskRecord) => {
    await saveEntity<TaskRecord>(
      'tasks',
      { ...task, completed: !task.completed },
      'projects',
      task.completed ? 'Reopened task' : 'Completed task',
      task.title
    );
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    if (!newMilestoneTitle.trim()) {
      setMilestoneError('Enter a milestone title.');
      return;
    }
    setMilestoneError(null);
    const nextMilestone: ProjectMilestone = {
      id: generateUuid(),
      title: newMilestoneTitle.trim(),
      completed: false,
      dueDate: newMilestoneDue,
    };
    await saveEntity<ProjectRecord>(
      'projects',
      {
        ...activeProject,
        milestones: [...activeProject.milestones, nextMilestone],
      },
      'projects',
      'Added milestone',
      `${activeProject.title}: ${nextMilestone.title}`
    );
    setNewMilestoneTitle('');
    setNewMilestoneDue('');
    pushToast('success', 'Milestone added');
  };

  const handleToggleMilestone = async (milestoneId: string) => {
    if (!activeProject) return;
    const nextMilestones = activeProject.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    await saveEntity<ProjectRecord>(
      'projects',
      { ...activeProject, milestones: nextMilestones },
      'projects',
      'Updated milestone status',
      activeProject.title
    );
  };

  const handleDeleteMilestone = async (milestoneId: string) => {
    if (!activeProject) return;
    await saveEntity<ProjectRecord>(
      'projects',
      {
        ...activeProject,
        milestones: activeProject.milestones.filter((m) => m.id !== milestoneId),
      },
      'projects',
      'Removed milestone',
      activeProject.title
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Project Manager
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Execute milestones and tasks linked directly to your Research Studies and Experiments.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateProject}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium whitespace-nowrap w-full sm:w-auto sm:shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {workspace.projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects created"
          description="Organize your AI engineering builds, learning goals, and venture experiments into trackable projects."
          actionLabel="Create First Project"
          onAction={openCreateProject}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Project List */}
          <div className="lg:col-span-4 space-y-2 max-h-56 lg:max-h-none overflow-y-auto pr-0.5">
            {workspace.projects.map((proj) => {
              const pct = calculateProjectCompletion(proj, workspace.tasks);
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setSelectedProjectId(proj.id)}
                  className={`w-full text-left rounded-xl p-3.5 sm:p-4 border transition-colors ${
                    activeProject?.id === proj.id
                      ? 'bg-blue-600/10 border-blue-500/40'
                      : 'bg-white dark:bg-[#0B1120] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {proj.title}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400">
                      {pct}%
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {proj.status} · {proj.priority} · Due {proj.deadline || 'TBD'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Project & Tasks */}
          <div className="lg:col-span-8">
            {activeProject && (
              <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-5">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="min-w-0">
                    <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                      {activeProject.status} · {activeProject.priority} Priority
                    </p>
                    <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5 break-words">
                      {activeProject.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 break-words">
                      {activeProject.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditProject(activeProject)}
                      aria-label={`Edit ${activeProject.title}`}
                      className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(activeProject)}
                      aria-label={`Delete ${activeProject.title}`}
                      className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Project Notes & Linked Research / Experiments */}
                {activeProject.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#060A13] p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <strong>Project Notes:</strong> {activeProject.notes}
                  </p>
                )}

                {(activeProject.linkedResearchIds.length > 0 ||
                  activeProject.linkedExperimentIds.length > 0) && (
                  <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    {activeProject.linkedResearchIds.length > 0 && (
                      <p>
                        <strong>Linked Research:</strong>{' '}
                        {workspace.researchProjects
                          .filter((r) => activeProject.linkedResearchIds.includes(r.id))
                          .map((r) => r.title)
                          .join(', ')}
                      </p>
                    )}
                    {activeProject.linkedExperimentIds.length > 0 && (
                      <p>
                        <strong>Linked Experiments:</strong>{' '}
                        {workspace.experiments
                          .filter((e) => activeProject.linkedExperimentIds.includes(e.id))
                          .map((e) => e.title)
                          .join(', ')}
                      </p>
                    )}
                  </div>
                )}

                {/* Milestones */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Milestones ({activeProject.milestones.filter((m) => m.completed).length}/{activeProject.milestones.length})
                  </h4>
                  <form onSubmit={handleAddMilestone} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={newMilestoneTitle}
                      onChange={(e) => {
                        setNewMilestoneTitle(e.target.value);
                        if (milestoneError) setMilestoneError(null);
                      }}
                      placeholder="Add milestone..."
                      aria-label="New milestone title"
                      className="sm:col-span-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] px-3 py-1.5 text-xs"
                    />
                    <input
                      type="date"
                      value={newMilestoneDue}
                      onChange={(e) => setNewMilestoneDue(e.target.value)}
                      aria-label="New milestone due date"
                      className="sm:col-span-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] px-2 py-1.5 text-xs"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 px-3 py-2 sm:py-1.5 min-h-[42px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap"
                    >
                      Add
                    </button>
                  </form>
                  {milestoneError && (
                    <p className="text-xs text-red-600 dark:text-red-400">{milestoneError}</p>
                  )}
                  {activeProject.milestones.length > 0 && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {activeProject.milestones.map((ms) => (
                        <div key={ms.id} className="py-2.5 sm:py-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => handleToggleMilestone(ms.id)}
                            className="flex items-start sm:items-center gap-2 text-left min-w-0 flex-1 min-h-[36px] py-1 sm:min-h-0 sm:py-0"
                          >
                            {ms.completed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5 sm:mt-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
                            )}
                            <span
                              className={
                                ms.completed
                                  ? 'line-through text-slate-400 break-words sm:truncate'
                                  : 'text-slate-800 dark:text-slate-200 break-words sm:truncate'
                              }
                            >
                              {ms.title}
                            </span>
                          </button>
                          <div className="flex items-center justify-between sm:justify-end gap-2 pl-6 sm:pl-0 shrink-0 text-slate-400">
                            <span className="font-mono">{ms.dueDate || 'No date'}</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteMilestone(ms.id)}
                              aria-label={`Delete milestone ${ms.title}`}
                              className="inline-flex items-center justify-center min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 p-1 rounded-lg hover:text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Task Add Form */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Tasks ({projectTasks.filter((t) => t.completed).length}/{projectTasks.length})
                  </h4>
                  <form onSubmit={handleCreateTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => {
                        setNewTaskTitle(e.target.value);
                        if (taskError) setTaskError(null);
                      }}
                      placeholder="Add new task..."
                      aria-label="New task title"
                      className="sm:col-span-6 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] px-3 py-2 text-sm"
                    />
                    <select
                      aria-label="New task priority"
                      value={newTaskPriority}
                      onChange={(e) => setNewTaskPriority(e.target.value as PriorityLevel)}
                      className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] px-2 py-2 text-xs"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                    <input
                      type="date"
                      aria-label="New task due date"
                      value={newTaskDue}
                      onChange={(e) => setNewTaskDue(e.target.value)}
                      className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] px-2 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 px-3 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap"
                    >
                      Add Task
                    </button>
                  </form>
                  {taskError && (
                    <p className="text-xs text-red-600 dark:text-red-400">{taskError}</p>
                  )}
                </div>

                {/* Task List */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {projectTasks.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      No tasks in this project yet.
                    </p>
                  ) : (
                    projectTasks.map((task) => (
                      <div key={task.id} className="py-3 sm:py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task)}
                          className="flex items-start sm:items-center gap-2.5 text-left min-w-0 flex-1 min-h-[40px] py-1 sm:min-h-0 sm:py-0"
                        >
                          {task.completed ? (
                            <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5 sm:mt-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5 sm:mt-0" />
                          )}
                          <span
                            className={`text-sm break-words sm:truncate ${
                              task.completed
                                ? 'line-through text-slate-400'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {task.title}
                          </span>
                        </button>
                        <div className="flex items-center justify-between sm:justify-end gap-2 pl-6 sm:pl-0 text-xs text-slate-500 shrink-0">
                          <span className="font-mono">
                            {task.priority} · {task.dueDate || 'No date'}
                          </span>
                          <div className="flex items-center gap-0.5 sm:gap-1">
                            <button
                              type="button"
                              onClick={() => openEditTask(task)}
                              aria-label={`Edit task ${task.title}`}
                              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[30px] sm:min-w-[30px] p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                removeEntity('tasks', task.id, 'projects', 'Deleted task', task.title)
                              }
                              aria-label={`Delete task ${task.title}`}
                              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[30px] sm:min-w-[30px] p-1 rounded-lg text-slate-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <Modal
        open={projModalOpen}
        onClose={() => setProjModalOpen(false)}
        title={editingProj ? 'Edit Project' : 'New Project'}
        size="lg"
      >
        <form onSubmit={handleSaveProject} className="space-y-4">
          {projError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {projError}
            </p>
          )}
          <div>
            <label htmlFor="proj-title" className="block text-xs font-medium mb-1">
              Project Title *
            </label>
            <input
              id="proj-title"
              type="text"
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="proj-desc" className="block text-xs font-medium mb-1">
              Description
            </label>
            <textarea
              id="proj-desc"
              rows={2}
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="proj-status" className="block text-xs font-medium mb-1">
                Status
              </label>
              <select
                id="proj-status"
                value={projStatus}
                onChange={(e) => setProjStatus(e.target.value as ProjectStatus)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="Planning">Planning</option>
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div>
              <label htmlFor="proj-priority" className="block text-xs font-medium mb-1">
                Priority
              </label>
              <select
                id="proj-priority"
                value={projPriority}
                onChange={(e) => setProjPriority(e.target.value as PriorityLevel)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label htmlFor="proj-deadline" className="block text-xs font-medium mb-1">
                Deadline
              </label>
              <input
                id="proj-deadline"
                type="date"
                value={projDeadline}
                onChange={(e) => setProjDeadline(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="proj-notes" className="block text-xs font-medium mb-1">
              Notes
            </label>
            <textarea
              id="proj-notes"
              rows={2}
              value={projNotes}
              onChange={(e) => setProjNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-medium mb-1">Linked Research Studies</p>
              <div className="max-h-24 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] p-2 space-y-1">
                {workspace.researchProjects.length === 0 ? (
                  <p className="text-xs text-slate-400">No research studies available.</p>
                ) : (
                  workspace.researchProjects.map((r) => (
                    <label key={r.id} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={projLinkedRes.includes(r.id)}
                        onChange={(e) =>
                          setProjLinkedRes((prev) =>
                            e.target.checked ? [...prev, r.id] : prev.filter((id) => id !== r.id)
                          )
                        }
                      />
                      <span className="truncate">{r.title}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium mb-1">Linked Experiments</p>
              <div className="max-h-24 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] p-2 space-y-1">
                {workspace.experiments.length === 0 ? (
                  <p className="text-xs text-slate-400">No experiments available.</p>
                ) : (
                  workspace.experiments.map((exp) => (
                    <label key={exp.id} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={projLinkedExp.includes(exp.id)}
                        onChange={(e) =>
                          setProjLinkedExp((prev) =>
                            e.target.checked ? [...prev, exp.id] : prev.filter((id) => id !== exp.id)
                          )
                        }
                      />
                      <span className="truncate">{exp.title}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setProjModalOpen(false)}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Project
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingTask)}
        onClose={() => setEditingTask(null)}
        title="Edit Task"
        size="md"
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          {editTaskError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {editTaskError}
            </p>
          )}
          <div>
            <label htmlFor="edit-task-title" className="block text-xs font-medium mb-1">
              Task Title *
            </label>
            <input
              id="edit-task-title"
              type="text"
              value={editTaskTitle}
              onChange={(e) => setEditTaskTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-task-priority" className="block text-xs font-medium mb-1">
                Priority
              </label>
              <select
                id="edit-task-priority"
                value={editTaskPriority}
                onChange={(e) => setEditTaskPriority(e.target.value as PriorityLevel)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label htmlFor="edit-task-due" className="block text-xs font-medium mb-1">
                Due Date
              </label>
              <input
                id="edit-task-due"
                type="date"
                value={editTaskDue}
                onChange={(e) => setEditTaskDue(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="edit-task-notes" className="block text-xs font-medium mb-1">
              Notes
            </label>
            <textarea
              id="edit-task-notes"
              rows={2}
              value={editTaskNotes}
              onChange={(e) => setEditTaskNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setEditingTask(null)}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Task
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Delete "${deleteTarget?.title}" and its associated tasks?`}
        confirmLabel="Delete Project"
        onConfirm={async () => {
          if (!deleteTarget) return;
          const targetId = deleteTarget.id;
          const orphanTasks = workspace.tasks.filter((t) => t.projectId === targetId);
          for (const task of orphanTasks) {
            await removeEntity('tasks', task.id, 'projects', 'Removed task with project', task.title);
          }
          await removeEntity('projects', targetId, 'projects', 'Deleted project', deleteTarget.title);
          const nextProj = workspace.projects.find((p) => p.id !== targetId);
          setSelectedProjectId(nextProj?.id ?? '');
          pushToast('info', 'Project deleted');
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
