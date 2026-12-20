import React, { useMemo, useState } from 'react';
import { Bot, CheckCircle2, Circle, GraduationCap, Save } from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import type { LearningPath, LearningProgressRecord } from '../types/neuro';
import { calculateLearningPathProgress } from '../utils/logic';
import { EmptyState } from '../components/ui/EmptyState';

export const LearningAcademyModule: React.FC = () => {
  const { workspace, saveEntity, restoreCurriculum, pushToast, openAiAssistant } = useNeuro();
  const [domainFilter, setDomainFilter] = useState<'All' | LearningPath['domain']>('All');
  const [selectedPathId, setSelectedPathId] = useState<string>('');
  const [selectedLessonIndex, setSelectedLessonIndex] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const lessonPanelRef = React.useRef<HTMLDivElement | null>(null);

  const filteredPaths = useMemo(() => {
    const order = { Foundational: 0, Intermediate: 1, Advanced: 2 };
    const list =
      domainFilter === 'All'
        ? workspace.learningPaths
        : workspace.learningPaths.filter((p) => p.domain === domainFilter);
    return [...list].sort((a, b) => order[a.difficulty] - order[b.difficulty]);
  }, [workspace.learningPaths, domainFilter]);

  const activePath =
    filteredPaths.find((p) => p.id === selectedPathId) ??
    filteredPaths[0] ??
    null;

  const activeLesson = activePath?.lessons[selectedLessonIndex] ?? activePath?.lessons[0];

  const activeProgress = workspace.learningProgress.find(
    (lp) => lp.pathId === activePath?.id
  );

  const [noteDraft, setNoteDraft] = useState('');
  const [assessmentDraft, setAssessmentDraft] = useState('');

  React.useEffect(() => {
    if (!activeLesson) return;
    setNoteDraft(activeProgress?.lessonNotes[activeLesson.id] ?? '');
    setAssessmentDraft(activeProgress?.assessmentResponses[activeLesson.id] ?? '');
    setShowHint(false);
  }, [activePath?.id, activeLesson?.id, activeProgress]);

  const isCompleted = Boolean(
    activeLesson && activeProgress?.completedLessonIds.includes(activeLesson.id)
  );

  const persistProgress = async (updates: Partial<LearningProgressRecord>, actionLabel: string) => {
    if (!activePath) return;
    await saveEntity<LearningProgressRecord>(
      'learningProgress',
      {
        id: activeProgress?.id,
        createdAt: activeProgress?.createdAt,
        pathId: activePath.id,
        completedLessonIds: updates.completedLessonIds ?? activeProgress?.completedLessonIds ?? [],
        lessonNotes: updates.lessonNotes ?? activeProgress?.lessonNotes ?? {},
        assessmentResponses: updates.assessmentResponses ?? activeProgress?.assessmentResponses ?? {},
      },
      'academy',
      actionLabel,
      `${activePath.title}: ${activeLesson?.title ?? ''}`
    );
  };

  const handleToggleLessonComplete = async () => {
    if (!activeLesson) return;
    const current = activeProgress?.completedLessonIds ?? [];
    const nextIds = isCompleted
      ? current.filter((id) => id !== activeLesson.id)
      : [...current, activeLesson.id];

    await persistProgress(
      { completedLessonIds: nextIds },
      isCompleted ? 'Marked lesson incomplete' : 'Completed lesson'
    );
    pushToast(
      'success',
      isCompleted ? 'Lesson marked incomplete' : 'Lesson completed',
      activeLesson.title
    );
  };

  const handleSaveNotesAndAssessment = async () => {
    if (!activeLesson) return;
    const nextNotes = { ...(activeProgress?.lessonNotes ?? {}), [activeLesson.id]: noteDraft };
    const nextAssessments = {
      ...(activeProgress?.assessmentResponses ?? {}),
      [activeLesson.id]: assessmentDraft,
    };

    await persistProgress(
      { lessonNotes: nextNotes, assessmentResponses: nextAssessments },
      'Saved lesson notes & assessment'
    );
    pushToast('success', 'Notes saved', activeLesson.title);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Learning Academy
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            14 structured tracks following Concept → Explanation → Example → Exercise → Assessment → Project.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          {(['All', 'AI Core', 'Engineering', 'Systems & Ops', 'Venture'] as const).map((dom) => (
            <button
              key={dom}
              type="button"
              onClick={() => {
                setDomainFilter(dom);
                setSelectedLessonIndex(0);
              }}
              className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                domainFilter === dom
                  ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {dom}
            </button>
          ))}
        </div>
      </div>

      {filteredPaths.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={
            workspace.learningPaths.length === 0
              ? 'Learning curriculum is empty'
              : 'No paths match this domain filter'
          }
          description={
            workspace.learningPaths.length === 0
              ? 'Restore the 14 built-in structured tracks covering AI, engineering, systems, and entrepreneurship.'
              : 'Switch back to All domains to view the full curriculum.'
          }
          actionLabel={
            workspace.learningPaths.length === 0 ? 'Restore 14 Learning Paths' : 'Show All Tracks'
          }
          onAction={() => {
            if (workspace.learningPaths.length === 0) {
              void restoreCurriculum();
            } else {
              setDomainFilter('All');
            }
          }}
        />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Curriculum Path List */}
        <div className="lg:col-span-4 space-y-2 max-h-60 lg:max-h-[680px] overflow-y-auto pr-1">
          {filteredPaths.map((path) => {
            const prog = workspace.learningProgress.find((lp) => lp.pathId === path.id);
            const stats = calculateLearningPathProgress(path, prog);
            const selected = activePath?.id === path.id;
            return (
              <button
                key={path.id}
                type="button"
                onClick={() => {
                  setSelectedPathId(path.id);
                  setSelectedLessonIndex(0);
                  if (window.innerWidth < 1024) {
                    lessonPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className={`w-full text-left rounded-xl p-3.5 sm:p-4 border transition-colors ${
                  selected
                    ? 'bg-blue-600/10 border-blue-500/40'
                    : 'bg-white dark:bg-[#0B1120] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {path.title}
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400 shrink-0">
                    {stats.percentage}%
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {path.domain} · {path.difficulty} · {path.lessons.length}{' '}
                  {path.lessons.length === 1 ? 'lesson' : 'lessons'}
                </p>
                <div className="mt-2.5 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-cyan-500 rounded-full"
                    style={{ width: `${stats.percentage}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Lesson Workspace */}
        <div ref={lessonPanelRef} className="lg:col-span-8 scroll-mt-16">
          {activePath && activeLesson ? (
            <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-5">
              {/* Path Summary & Lesson Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div className="space-y-1">
                  <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                    {activePath.domain} · {activePath.difficulty}
                  </p>
                  <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                    {activePath.title}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{activePath.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openAiAssistant({
                      task: 'generate_exercise',
                      prompt: `Generate a follow-up exercise for ${activePath.title}: ${activeLesson.title}`,
                      context: activeLesson.explanation,
                      sourceLabel: activePath.title,
                    })
                  }
                  className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap shrink-0"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Generate Practice</span>
                </button>
              </div>

              {activePath.lessons.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {activePath.lessons.map((lesson, idx) => {
                    const done = activeProgress?.completedLessonIds.includes(lesson.id);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setSelectedLessonIndex(idx)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          idx === selectedLessonIndex
                            ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-300'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Circle className="w-3.5 h-3.5" />
                        )}
                        <span>
                          Lesson {idx + 1}: {lesson.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Lesson Title & Completion Button */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h4 className="text-base font-semibold text-slate-900 dark:text-white">
                    {activeLesson.title}
                  </h4>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">
                    Estimated {activeLesson.estimatedMinutes} min
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleLessonComplete}
                  className={`w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isCompleted
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
                </button>
              </div>

              {/* 6-Stage Learning Progression */}
              <div className="space-y-4 text-sm">
                <div>
                  <h5 className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    1. Concept
                  </h5>
                  <p className="mt-1 font-medium text-slate-900 dark:text-slate-100">
                    {activeLesson.concept}
                  </p>
                </div>
                <div>
                  <h5 className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    2. Explanation
                  </h5>
                  <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeLesson.explanation}
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#060A13] border border-slate-200 dark:border-slate-800">
                  <h5 className="text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                    3. Example
                  </h5>
                  <p className="mt-1 text-slate-700 dark:text-slate-300 font-mono text-xs leading-relaxed">
                    {activeLesson.example}
                  </p>
                </div>
                <div>
                  <h5 className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    4. Practical Exercise
                  </h5>
                  <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeLesson.exercise}
                  </p>
                </div>
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <h5 className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      5. Assessment Check
                    </h5>
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="text-xs text-slate-500 hover:text-blue-500 underline"
                    >
                      {showHint ? 'Hide Reference Hint' : 'Reveal Reference Hint'}
                    </button>
                  </div>
                  <p className="text-slate-800 dark:text-slate-200 font-medium">
                    {activeLesson.assessmentQuestion}
                  </p>
                  {showHint && (
                    <p className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2.5">
                      {activeLesson.assessmentHint}
                    </p>
                  )}
                  <textarea
                    rows={2}
                    value={assessmentDraft}
                    onChange={(e) => setAssessmentDraft(e.target.value)}
                    placeholder="Write your assessment answer here..."
                    aria-label="Assessment response"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <h5 className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    6. Applied Project Prompt
                  </h5>
                  <p className="mt-1 text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeLesson.projectPrompt}
                  </p>
                </div>
              </div>

              {/* Personal Lesson Notes */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <label
                  htmlFor="lesson-personal-notes"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Personal Study Notes
                </label>
                <textarea
                  id="lesson-personal-notes"
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Capture key takeaways, code commands, or open questions..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveNotesAndAssessment}
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Notes & Answer</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-8 text-center">
              <GraduationCap className="w-8 h-8 mx-auto text-slate-400 mb-2" />
              <p className="text-sm text-slate-500">Select a learning path to begin.</p>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};
