# API & Gemini Integration — NEURO AI

## 1. Architecture
Frontend components call `runAiAssistantTask()` in `src/services/aiService.ts`.
- **When `VITE_SUPABASE_EDGE_FUNCTION_URL` (or `VITE_SUPABASE_URL`) is configured**: Requests POST JSON `{ task, prompt, context }` to the Supabase Edge Function `neuro-ai-assistant`.
- **When unconfigured**: Runs in an explicitly labeled **Local Demo Mode**, returning deterministic structural templates without simulating live LLM inference.

## 2. Supported Capabilities (`task`)
- `explain_concept`
- `summarize_research`
- `organize_notes`
- `generate_exercise`
- `analyze_business_idea`
- `assist_project_plan`
- `answer_knowledge`

## 3. Edge Function Contract
- **Endpoint**: `POST /functions/v1/neuro-ai-assistant`
- **Request JSON**: `{ "task": string, "prompt": string, "context"?: string }`
- **Success Response (`200`)**: `{ "output": string, "modelUsed": string }`
- **Error Responses**: `400` validation error, `429` rate-limit exceeded, `500`/`502` server or upstream error.
