import React, { useEffect, useState } from 'react';
import { Bot, Copy, Check, AlertTriangle, Loader2 } from 'lucide-react';
import { Modal } from './Modal';
import { useNeuro } from '../../context/NeuroContext';
import {
  isLiveAiBackendConfigured,
  runAiAssistantTask,
  type AiServiceResponse,
  type AiTaskType,
} from '../../services/aiService';

const TASK_LABELS: Record<AiTaskType, string> = {
  explain_concept: 'Explain Concept',
  summarize_research: 'Summarize Research',
  organize_notes: 'Organize Notes',
  generate_exercise: 'Generate Learning Exercise',
  analyze_business_idea: 'Analyze Business Idea',
  assist_project_plan: 'Assist Project Planning',
  answer_knowledge: 'Answer Knowledge Question',
};

export const AiAssistantModal: React.FC = () => {
  const { aiPreset, closeAiAssistant, pushToast } = useNeuro();
  const [task, setTask] = useState<AiTaskType>('explain_concept');
  const [prompt, setPrompt] = useState('');
  const [context, setContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiServiceResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const liveConfigured = isLiveAiBackendConfigured();

  useEffect(() => {
    if (aiPreset) {
      setTask(aiPreset.task);
      setPrompt(aiPreset.prompt);
      setContext(aiPreset.context ?? '');
      setResult(null);
      setError(null);
    }
  }, [aiPreset]);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await runAiAssistantTask({ task, prompt, context });
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.output);
      setCopied(true);
      pushToast('success', 'Copied AI output to clipboard');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast('error', 'Could not access clipboard');
    }
  };

  return (
    <Modal
      open={Boolean(aiPreset)}
      onClose={closeAiAssistant}
      title="NEURO AI Assistant"
      subtitle={aiPreset?.sourceLabel ? `Context: ${aiPreset.sourceLabel}` : 'Server-Side Gemini Service Interface'}
      size="lg"
    >
      <div className="space-y-4">
        <div
          className={`flex items-start gap-3 p-3.5 rounded-lg border text-xs ${
            liveConfigured
              ? 'bg-emerald-500/5 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/5 border-amber-500/30 text-amber-800 dark:text-amber-300'
          }`}
        >
          {liveConfigured ? (
            <Bot className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <div>
            <p className="font-semibold">
              {liveConfigured
                ? 'Live Edge Function Endpoint Configured'
                : 'Local Demo Mode (Gemini Backend Not Connected)'}
            </p>
            <p className="mt-0.5 opacity-90">
              {liveConfigured
                ? 'Requests route through your Supabase Edge Function using server-side GEMINI_API_KEY.'
                : 'No Supabase Edge Function URL is configured. Running in honest local template mode so you can test workflows without paid services or exposed keys.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleRun} className="space-y-3">
          <div>
            <label
              htmlFor="ai-task-select"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Capability
            </label>
            <select
              id="ai-task-select"
              value={task}
              onChange={(e) => setTask(e.target.value as AiTaskType)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {Object.entries(TASK_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="ai-prompt-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Prompt / Request
            </label>
            <textarea
              id="ai-prompt-input"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Enter what you want to explain, summarize, structure, or analyze..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label
              htmlFor="ai-context-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Supplied Workspace Context (Optional)
            </label>
            <textarea
              id="ai-context-input"
              rows={3}
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Paste notes, sources, or constraints..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeAiAssistant}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 sm:py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white transition-colors whitespace-nowrap shrink-0"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{liveConfigured ? 'Run via Edge Function' : 'Run Local Demo Preview'}</span>
            </button>
          </div>
        </form>

        {result && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060A13] p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                {result.mode === 'live_edge_function' ? 'Live Gemini Output' : 'Local Demo Template'} · {result.modelUsed}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-2 -mr-2 text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800 dark:text-slate-200 font-sans">
              {result.output}
            </pre>
          </div>
        )}
      </div>
    </Modal>
  );
};
