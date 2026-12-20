# Product Requirements — NEURO AI

## 1. Vision & Scope
NEURO AI serves a single primary personal operator with a unified workspace across:
- Artificial Intelligence research, learning, and model evaluation
- Practical technical experiments and project execution
- Knowledge management and venture discovery

## 2. Budget & Hosting Constraints
- **Budget**: Strictly ₹0. Zero paid SaaS dependencies.
- **Static Frontend**: Builds into `dist/` via Vite and runs cleanly on GitHub Pages (`/neuro-ai/`) without a continuously running Node.js server.
- **Offline-First**: IndexedDB stores structured records locally; LocalStorage stores lightweight UI preferences.

## 3. Core Modules
1. **Overview Dashboard**: Real KPIs, Chart.js inventory/mastery visuals, active projects, activity audit log, honest system status.
2. **AI Explorer**: Verified model/tool catalog with search, filtering, sorting, side-by-side comparison, and CRUD.
3. **Learning Academy**: 14 structured paths (`Concept -> Explanation -> Example -> Exercise -> Assessment -> Project`) with personal notes and completion tracking.
4. **Knowledge Library**: Multi-category knowledge repository with tags, favorites, related links, and JSON import/export.
5. **Research Center**: Workspaces separating Verified Evidence from Hypotheses, Assumptions, and Counterevidence.
6. **Experiment Studio**: Reproducible experiment logs (Objective, Hypothesis, Tools, Setup, Procedure, Observations, Results, Conclusion, Lessons Learned).
7. **Project Manager**: Projects, tasks, priorities, deadlines, completion auto-calculation, and links to research/experiments.
8. **Agent Laboratory**: Agent profiles, system instructions, tool permissions, and manual prompt testing.
9. **Automation Hub**: Trigger/condition/action definitions with explicit manual approval gates.
10. **Business Intelligence**: Problem discovery, alternatives, feasibility, risks, validation evidence, and next actions.
11. **Analytics Center**: Real Chart.js telemetry derived strictly from stored IndexedDB records.
12. **Settings**: Profile, dark/light theme, full JSON backup/restore, sample cleanup, reset, and integration status.
