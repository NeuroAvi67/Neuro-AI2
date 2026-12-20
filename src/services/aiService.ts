import { getSupabaseStatus } from './supabaseClient';

export type AiTaskType =
  | 'explain_concept'
  | 'summarize_research'
  | 'organize_notes'
  | 'generate_exercise'
  | 'analyze_business_idea'
  | 'assist_project_plan'
  | 'answer_knowledge';

export interface AiServiceRequest {
  task: AiTaskType;
  prompt: string;
  context?: string;
}

export interface AiServiceResponse {
  mode: 'live_edge_function' | 'local_demo';
  output: string;
  notice: string;
  modelUsed: string;
}

export function isLiveAiBackendConfigured(): boolean {
  const status = getSupabaseStatus();
  return Boolean(status.edgeFunctionUrl);
}

function buildLocalDemoResponse(request: AiServiceRequest): AiServiceResponse {
  const snippet = request.prompt.trim().slice(0, 220);
  const ctxHint = request.context ? `Context supplied (${request.context.length} chars).` : 'No external context supplied.';

  const templates: Record<AiTaskType, string> = {
    explain_concept: [
      'Local Demo Output (No live Gemini Edge Function connected):',
      '',
      `1. Concept Summary for "${snippet}":`,
      'Break the topic into its core mechanism, primary inputs/outputs, and operational constraints.',
      '2. Practical Example:',
      'Compare a baseline deterministic implementation against a learned or LLM-backed approach.',
      '3. Next Verification Step:',
      'Add a short personal note and test your understanding with one self-check question in Learning Academy.',
    ].join('\n'),
    summarize_research: [
      'Local Demo Output (No live Gemini Edge Function connected):',
      '',
      'Structured Synthesis Template:',
      `- Research Input: "${snippet}"`,
      `- ${ctxHint}`,
      '- Verified Claims vs Hypotheses: Review each statement in your workspace and tag primary URLs before moving claims to Verified Evidence.',
      '- Recommended Action: Log counterevidence explicitly before finalizing conclusions.',
    ].join('\n'),
    organize_notes: [
      'Local Demo Output (No live Gemini Edge Function connected):',
      '',
      'Suggested Structure:',
      '- Core Thesis: Distill the note into 1–2 sentences.',
      '- Key Facts & Links: Bullet concrete specifications and source URLs.',
      '- Open Questions: List gaps to explore in Research Center.',
      `- Input Preview: "${snippet}"`,
    ].join('\n'),
    generate_exercise: [
      'Local Demo Output (No live Gemini Edge Function connected):',
      '',
      'Practice Exercise Blueprint:',
      `- Topic: "${snippet}"`,
      '- Exercise: Write a 5-step checklist or small prototype script demonstrating the concept under a failure condition.',
      '- Self-Assessment: Explain one tradeoff in latency, cost, or reliability.',
    ].join('\n'),
    analyze_business_idea: [
      'Local Demo Output (No live Gemini Edge Function connected):',
      '',
      'Venture Risk & Validation Checklist:',
      `- Idea Focus: "${snippet}"`,
      '- Customer Pain Check: Confirm existing workarounds people pay for or spend >2 hrs/week managing.',
      '- ₹0 Validation Step: Interview 5 target users before building automation or paid infrastructure.',
    ].join('\n'),
    assist_project_plan: [
      'Local Demo Output (No live Gemini Edge Function connected):',
      '',
      'Suggested Execution Breakdown:',
      `- Goal: "${snippet}"`,
      '- Milestone 1: Define measurable acceptance criteria and storage schema.',
      '- Milestone 2: Implement core vertical slice and verify locally.',
      '- Milestone 3: Review security, edge cases, and documentation.',
    ].join('\n'),
    answer_knowledge: [
      'Local Demo Output (No live Gemini Edge Function connected):',
      '',
      `Question: "${snippet}"`,
      ctxHint,
      'Connect your Supabase Edge Function (neuro-ai-assistant) with server-side GEMINI_API_KEY to synthesize answers directly over your supplied knowledge context.',
    ].join('\n'),
  };

  return {
    mode: 'local_demo',
    output: templates[request.task],
    notice:
      'Demo Mode active: Supabase Edge Function is not configured. Responses below are local structural templates, not live Gemini inference.',
    modelUsed: 'local-template-demo',
  };
}

export async function runAiAssistantTask(request: AiServiceRequest): Promise<AiServiceResponse> {
  if (!request.prompt.trim()) {
    throw new Error('Please enter a prompt or select workspace content first.');
  }

  const status = getSupabaseStatus();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

  if (!status.edgeFunctionUrl) {
    return buildLocalDemoResponse(request);
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (anonKey) {
    headers['Authorization'] = `Bearer ${anonKey}`;
  }

  const response = await fetch(status.edgeFunctionUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      task: request.task,
      prompt: request.prompt.slice(0, 8000),
      context: request.context ? request.context.slice(0, 16000) : undefined,
    }),
  });

  if (!response.ok) {
    let message = `AI backend returned HTTP ${response.status}`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody.error) message = errBody.error;
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }

  const data = (await response.json()) as { output?: string; modelUsed?: string };
  if (!data.output) {
    throw new Error('AI backend returned an empty response.');
  }

  return {
    mode: 'live_edge_function',
    output: data.output,
    notice: 'Connected to Supabase Edge Function (server-side Gemini API).',
    modelUsed: data.modelUsed ?? 'gemini-helium',
  };
}
