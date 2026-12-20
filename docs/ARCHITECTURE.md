# System Architecture — NEURO AI

## 1. High-Level Layers
```
[ React UI Modules (src/modules/*) ]
               │
               ▼
[ NeuroContext State Provider (src/context/NeuroContext.tsx) ]
               │
       ┌───────┴────────┐
       ▼                ▼
[ NeuroRepository ]  [ AiService ]
 (IndexedDB + LS)     (Supabase Edge Function or Honest Local Demo Mode)
       │                │
       ▼                ▼
[ Optional Supabase ] [ Gemini API (Server-Side Secret Only) ]
```

## 2. Repository Pattern
All UI modules read and mutate state through `NeuroRepository` (`src/services/storage/repository.ts`):
- **LocalStorage**: User profile, theme (`dark`/`light`), seed status, and last backup timestamp.
- **IndexedDB (`neuro_ai_os_db`)**: 12 object stores (`aiModels`, `learningPaths`, `learningProgress`, `knowledgeItems`, `researchProjects`, `experiments`, `projects`, `tasks`, `agents`, `workflows`, `businessIdeas`, `activityLogs`).
- **Sync Metadata**: Every entity maintains `id` (UUID), `createdAt`, `updatedAt`, and `syncStatus` (`local` | `pending_sync` | `synced`).

## 3. Static Deployment Compatibility
- Navigation uses client state synchronized with `window.location.hash` (`#/explorer`, `#/academy`, etc.), preventing HTTP 404s on GitHub Pages refreshes.
- `vite.config.ts` applies `base: '/neuro-ai/'` when `GITHUB_PAGES=true`.
