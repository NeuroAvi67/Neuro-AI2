# NEURO AI — Personal AI & Technology Intelligence Operating System

NEURO AI is a local-first personal operating system connecting AI model discovery, structured learning, personal knowledge management, evidence-based research, practical experiments, agent specifications, workflow planning, venture discovery, and project execution.

Built strictly for a **₹0 budget** using open-source frontend tooling (`React`, `TypeScript`, `Vite`, `Tailwind CSS`, `Chart.js`, `IndexedDB`) with optional free-tier cloud persistence and AI inference via **Supabase** (`PostgreSQL` + `Row Level Security` + `Edge Functions` + `Gemini API`). No continuous Node.js server or Cloud Run deployment is required.

## Quick Start (Local Development)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. All workspace data saves locally in browser `IndexedDB` (`neuro_ai_os_db`) with zero external credentials required.

## Production Static Build & Preview (GitHub Pages)

```bash
npm run lint
npm test
npm run build
npm run preview:gh-pages
```

`npm run build` outputs a complete static bundle into `dist/` configured with base path `/neuro-ai/`, including `dist/.nojekyll`. Preview at `http://localhost:4173/neuro-ai/`.

## Documentation Index

- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database Schema & Migrations](docs/DATABASE.md)
- [Security Architecture](docs/SECURITY.md)
- [Deployment (GitHub Pages & Supabase)](docs/DEPLOYMENT.md)
- [Development Guide](docs/DEVELOPMENT.md)
- [API & Gemini Integration](docs/API_INTEGRATION.md)
- [Roadmap](docs/ROADMAP.md)
