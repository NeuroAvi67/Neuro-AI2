# Development Guide — NEURO AI

## Prerequisites
- Node.js 20+
- npm 10+

## Scripts
- `npm run dev`: Starts Vite dev server on `http://localhost:3000`.
- `npm run lint`: Runs TypeScript type-checking (`tsc --noEmit`).
- `npm run build`: Builds production static bundle into `dist/`.
- `GITHUB_PAGES=true npm run build`: Builds production bundle with `/neuro-ai/` base path.
- `npx --yes tsx --test src/utils/logic.test.ts`: Runs decoupled unit tests via `node:test`.

## Project Structure
- `src/types/neuro.ts`: Shared domain entities and union types.
- `src/utils/logic.ts`: Pure validation, filtering, and progress calculations.
- `src/services/storage/`: `indexedDbClient.ts`, `seedData.ts`, `repository.ts`.
- `src/services/aiService.ts`: Edge Function client + Local Demo Mode fallback.
- `src/components/`: `layout/AppShell.tsx` and reusable `ui/` primitives.
- `src/modules/`: Feature modules (`OverviewDashboard`, `AiExplorerModule`, etc.).
- `backend/`: SQL migrations and Deno Supabase Edge Function.
