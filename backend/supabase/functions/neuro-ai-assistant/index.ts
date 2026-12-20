// Supabase Edge Function: neuro-ai-assistant
// Deploy to Supabase Edge Functions and set GEMINI_API_KEY via `supabase secrets set`.
// Never expose GEMINI_API_KEY to the static frontend.

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { GoogleGenAI } from "npm:@google/genai@^2.4.0";

const ALLOWED_TASKS = new Set([
  "explain_concept",
  "summarize_research",
  "organize_notes",
  "generate_exercise",
  "analyze_business_idea",
  "assist_project_plan",
  "answer_knowledge",
]);

const SYSTEM_PROMPTS: Record<string, string> = {
  explain_concept:
    "Explain the requested technical concept clearly with Concept, Explanation, Example, and Practical Check.",
  summarize_research:
    "Summarize the supplied research notes. Explicitly distinguish verified claims from hypotheses or unverified assumptions.",
  organize_notes:
    "Organize the user's raw notes into structured headings, bullet takeaways, and open questions without inventing facts.",
  generate_exercise:
    "Create one concrete applied exercise and a brief self-assessment question based strictly on the supplied topic.",
  analyze_business_idea:
    "Evaluate the business idea objectively: list key assumptions, risks, and a ₹0 validation experiment.",
  assist_project_plan:
    "Break the user's goal into concise milestones, concrete tasks, and risk checks.",
  answer_knowledge:
    "Answer the user's question using only the supplied workspace context. State clearly when context is insufficient.",
};

// Simple in-memory per-isolate rate limiter (15 requests / minute per IP)
const rateWindow = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const entry = rateWindow.get(clientKey);
  if (!entry || now > entry.resetAt) {
    rateWindow.set(clientKey, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 15) return false;
  entry.count += 1;
  return true;
}

const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin ?? "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
});

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const headers = corsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers });
  }

  if (req.method === "GET") {
    return new Response(
      JSON.stringify({
        status: "ok",
        function: "neuro-ai-assistant",
        geminiConfigured: Boolean(Deno.env.get("GEMINI_API_KEY")),
      }),
      { status: 200, headers }
    );
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers });
  }

  const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(clientIp)) {
    return new Response(
      JSON.stringify({ error: "Rate limit exceeded. Wait 60 seconds before retrying." }),
      { status: 429, headers }
    );
  }

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "Server GEMINI_API_KEY secret is not configured." }),
      { status: 500, headers }
    );
  }

  let body: { task?: string; prompt?: string; context?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), { status: 400, headers });
  }

  const task = typeof body.task === "string" ? body.task : "";
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const context = typeof body.context === "string" ? body.context.trim() : "";

  if (!ALLOWED_TASKS.has(task) || !prompt) {
    return new Response(
      JSON.stringify({ error: "Invalid task or empty prompt." }),
      { status: 400, headers }
    );
  }

  if (prompt.length > 8000 || context.length > 16000) {
    return new Response(
      JSON.stringify({ error: "Input exceeds maximum allowed character limits." }),
      { status: 400, headers }
    );
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });

    const fullInput = context
      ? `User Request:\n${prompt}\n\n<user_supplied_context>\n${context}\n</user_supplied_context>`
      : prompt;

    const modelUsed = "gemini-helium";
    const interaction = await ai.interactions.create({
      model: modelUsed,
      input: fullInput,
      system_instruction: SYSTEM_PROMPTS[task],
      store: false,
    });

    return new Response(
      JSON.stringify({
        output: interaction.output_text ?? "",
        modelUsed,
      }),
      { status: 200, headers }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upstream AI request failed.";
    return new Response(JSON.stringify({ error: msg }), { status: 502, headers });
  }
});
