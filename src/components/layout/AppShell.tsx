import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FlaskConical,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Library,
  Menu,
  Microscope,
  Moon,
  Search,
  Settings,
  Sun,
  User,
  Workflow,
  X,
} from 'lucide-react';
import { useNeuro } from '../../context/NeuroContext';
import type { ModuleId } from '../../types/neuro';
import { Modal } from '../ui/Modal';
import { formatShortDate } from '../../utils/logic';

interface NavItem {
  id: ModuleId;
  label: string;
  group: 'Core' | 'Build' | 'System';
  icon: React.FC<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', group: 'Core', icon: LayoutDashboard },
  { id: 'explorer', label: 'AI Explorer', group: 'Core', icon: Cpu },
  { id: 'academy', label: 'Learning Academy', group: 'Core', icon: GraduationCap },
  { id: 'knowledge', label: 'Knowledge Library', group: 'Core', icon: Library },
  { id: 'research', label: 'Research Center', group: 'Core', icon: Microscope },
  { id: 'experiments', label: 'Experiment Studio', group: 'Build', icon: FlaskConical },
  { id: 'projects', label: 'Project Manager', group: 'Build', icon: FolderKanban },
  { id: 'agents', label: 'Agent Laboratory', group: 'Build', icon: Bot },
  { id: 'automation', label: 'Automation Hub', group: 'Build', icon: Workflow },
  { id: 'business', label: 'Business Intelligence', group: 'System', icon: Briefcase },
  { id: 'analytics', label: 'Analytics Center', group: 'System', icon: Activity },
  { id: 'settings', label: 'Settings', group: 'System', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { workspace, activeModule, setActiveModule, toggleTheme, openAiAssistant } = useNeuro();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement | null>(null);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setNotificationsOpen(false);
        setMobileDrawerOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(e.target as Node)
      ) {
        setNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ id: string; title: string; subtitle: string; module: ModuleId }> = [];

    for (const m of workspace.aiModels) {
      if (`${m.name} ${m.provider} ${m.category}`.toLowerCase().includes(q)) {
        results.push({ id: m.id, title: m.name, subtitle: `AI Explorer · ${m.provider}`, module: 'explorer' });
      }
    }
    for (const p of workspace.learningPaths) {
      if (`${p.title} ${p.domain} ${p.summary}`.toLowerCase().includes(q)) {
        results.push({ id: p.id, title: p.title, subtitle: `Learning Academy · ${p.domain}`, module: 'academy' });
      }
    }
    for (const k of workspace.knowledgeItems) {
      if (`${k.title} ${k.category} ${k.tags.join(' ')}`.toLowerCase().includes(q)) {
        results.push({ id: k.id, title: k.title, subtitle: `Knowledge · ${k.category}`, module: 'knowledge' });
      }
    }
    for (const r of workspace.researchProjects) {
      if (`${r.title} ${r.researchQuestion}`.toLowerCase().includes(q)) {
        results.push({ id: r.id, title: r.title, subtitle: `Research Center · ${r.status}`, module: 'research' });
      }
    }
    for (const e of workspace.experiments) {
      if (`${e.title} ${e.objective}`.toLowerCase().includes(q)) {
        results.push({ id: e.id, title: e.title, subtitle: `Experiment Studio · ${e.status}`, module: 'experiments' });
      }
    }
    for (const proj of workspace.projects) {
      if (`${proj.title} ${proj.description}`.toLowerCase().includes(q)) {
        results.push({ id: proj.id, title: proj.title, subtitle: `Project Manager · ${proj.status}`, module: 'projects' });
      }
    }
    for (const t of workspace.tasks) {
      if (t.title.toLowerCase().includes(q)) {
        results.push({ id: t.id, title: t.title, subtitle: `Task · ${t.priority}`, module: 'projects' });
      }
    }
    for (const a of workspace.agents) {
      if (`${a.name} ${a.description}`.toLowerCase().includes(q)) {
        results.push({ id: a.id, title: a.name, subtitle: `Agent Laboratory · ${a.roleType}`, module: 'agents' });
      }
    }
    for (const w of workspace.workflows) {
      if (`${w.name} ${w.trigger} ${w.description}`.toLowerCase().includes(q)) {
        results.push({ id: w.id, title: w.name, subtitle: `Automation Hub · ${w.status}`, module: 'automation' });
      }
    }
    for (const b of workspace.businessIdeas) {
      if (`${b.title} ${b.problem}`.toLowerCase().includes(q)) {
        results.push({ id: b.id, title: b.title, subtitle: `Business Intelligence · ${b.stage}`, module: 'business' });
      }
    }

    return results.slice(0, 14);
  }, [searchQuery, workspace]);

  const upcomingTasks = useMemo(
    () => workspace.tasks.filter((t) => !t.completed).slice(0, 4),
    [workspace.tasks]
  );

  const handleSelectNav = (id: ModuleId) => {
    setActiveModule(id);
    setMobileDrawerOpen(false);
  };

  const renderSidebarLinks = (collapsed: boolean) => {
    const groups: Array<{ key: NavItem['group']; label: string }> = [
      { key: 'Core', label: 'Core Workspace' },
      { key: 'Build', label: 'Build & Execute' },
      { key: 'System', label: 'Venture & System' },
    ];

    return (
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((grp) => (
          <div key={grp.key} className="space-y-1">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                {grp.label}
              </p>
            )}
            {NAV_ITEMS.filter((item) => item.group === grp.key).map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  title={collapsed ? item.label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 min-h-[44px] lg:min-h-0 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-600/12 text-blue-600 dark:text-blue-400 border border-blue-500/25'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-transparent'
                  } ${collapsed ? 'justify-center' : ''}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#060A13] text-slate-900 dark:text-slate-100 overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#080D1A] transition-all duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90">
          <button
            type="button"
            onClick={() => handleSelectNav('overview')}
            className="flex items-center gap-2.5 min-w-0 text-left focus:outline-none"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white font-display font-bold text-sm shrink-0">
              N
            </div>
            {!sidebarCollapsed && (
              <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                NEURO AI
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderSidebarLinks(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside
            aria-label="Mobile Navigation Drawer"
            className="relative w-72 max-w-[85vw] bg-white dark:bg-[#080D1A] border-r border-slate-200 dark:border-slate-800 flex flex-col h-full z-10 pb-safe"
          >
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white font-display font-bold text-sm">
                  N
                </div>
                <span className="font-display font-bold text-base text-slate-900 dark:text-white">
                  NEURO AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks(false)}
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {workspace.profile.theme === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4" />
                    <span>Light Theme</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4" />
                    <span>Dark Theme</span>
                  </>
                )}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (Single row, clean 3-zone SaaS contract) */}
        <header className="sticky top-0 z-30 h-13 lg:h-14 bg-white/90 dark:bg-[#080D1A]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90 px-2 sm:px-4 lg:px-6 flex items-center justify-between gap-1 sm:gap-2">
          {/* Left: Mobile Trigger + Breadcrumb */}
          <div className="flex items-center gap-1 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-1 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline font-display font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                NEURO AI
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate text-sm">
                {currentNav.label}
              </h1>
            </div>
          </div>

          {/* Right: Global Search + Notifications + AI Assistant + Profile */}
          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Global workspace search"
              className="flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:px-3 sm:py-1.5 rounded-lg sm:border sm:border-slate-200 sm:dark:border-slate-800 sm:bg-slate-50 sm:dark:bg-[#0B1120] text-xs text-slate-600 dark:text-slate-300 sm:text-slate-500 sm:dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 sm:hover:border-slate-300 sm:dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Search workspace...</span>
              <kbd className="hidden md:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() =>
                openAiAssistant({
                  task: 'explain_concept',
                  prompt: '',
                  sourceLabel: currentNav.label,
                })
              }
              aria-label="Open AI Assistant"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:px-3 sm:py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <Bot className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">AI Assist</span>
            </button>

            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                onClick={() => setNotificationsOpen((o) => !o)}
                aria-label="View workspace notifications"
                aria-expanded={notificationsOpen}
                className="relative inline-flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {workspace.profile.notificationsEnabled && upcomingTasks.length > 0 && (
                  <span className="text-[10px] font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                    {upcomingTasks.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="fixed sm:absolute inset-x-3 sm:inset-x-auto top-14 sm:top-auto sm:right-0 sm:mt-2 sm:w-80 rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 shadow-xl p-4 z-40 space-y-3 max-h-[75dvh] overflow-y-auto">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Notifications & Queue
                    </h2>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      aria-label="Close notifications"
                      className="min-h-[36px] min-w-[36px] -mr-1.5 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {!workspace.profile.notificationsEnabled ? (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-900/70 p-3 text-xs text-slate-500 dark:text-slate-400 space-y-2">
                      <p>Task queue alerts are paused in your profile settings.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setNotificationsOpen(false);
                          setActiveModule('settings');
                        }}
                        className="text-blue-600 dark:text-blue-400 hover:underline font-medium min-h-[36px] inline-flex items-center"
                      >
                        Manage in Settings
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Open Tasks ({upcomingTasks.length})
                      </p>
                      {upcomingTasks.length === 0 ? (
                        <p className="text-xs text-slate-500">All tasks completed.</p>
                      ) : (
                        upcomingTasks.map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => {
                              setNotificationsOpen(false);
                              setActiveModule('projects');
                            }}
                            className="w-full text-left p-2.5 min-h-[44px] rounded-lg bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                              {task.title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                              {task.priority} · Due {task.dueDate || 'Unscheduled'}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Recent Activity
                    </p>
                    {workspace.activityLogs.length === 0 ? (
                      <p className="text-xs text-slate-500">No recent activity logged.</p>
                    ) : (
                      workspace.activityLogs.slice(0, 3).map((log) => (
                        <div key={log.id} className="text-xs text-slate-600 dark:text-slate-300">
                          <span className="font-medium break-words">{log.entityTitle}</span> — {log.action}
                          <span className="block text-[11px] text-slate-400 font-mono">
                            {formatShortDate(log.timestamp)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${workspace.profile.theme === 'dark' ? 'light' : 'dark'} theme`}
              className="hidden sm:inline-flex p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {workspace.profile.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelectNav('settings')}
              aria-label="Open profile and settings"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:pl-1.5 sm:pr-2.5 sm:py-1 rounded-lg sm:border sm:border-slate-200 sm:dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="w-7 h-7 sm:w-6 sm:h-6 rounded-md bg-blue-600/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <User className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </span>
              <span className="hidden md:inline text-xs font-medium text-slate-700 dark:text-slate-200 max-w-[110px] truncate">
                {workspace.profile.displayName}
              </span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-3.5 sm:p-4 lg:p-6 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Compact <= 56px + safe-area) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 pb-safe bg-white/95 dark:bg-[#080D1A]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
      >
        {(
          [
            { id: 'overview', label: 'Home', icon: LayoutDashboard },
            { id: 'explorer', label: 'Models', icon: Cpu },
            { id: 'academy', label: 'Learn', icon: BookOpen },
            { id: 'projects', label: 'Projects', icon: FolderKanban },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium border-t-2 transition-colors ${
                active
                  ? 'border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5 sm:w-4 sm:h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          aria-label="Open all modules drawer"
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium border-t-2 transition-colors ${
            !(['overview', 'explorer', 'academy', 'projects'] as string[]).includes(activeModule)
              ? 'border-blue-600 dark:border-blue-400 text-blue-600 dark:text-blue-400'
              : 'border-transparent text-slate-500 dark:text-slate-400'
          }`}
        >
          <Menu className="w-5 h-5 sm:w-4 sm:h-4" />
          <span>Modules</span>
        </button>
      </nav>

      {/* Global Search Modal */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Global Workspace Search"
        subtitle="Search across models, learning paths, knowledge, research, experiments, projects, and business ideas."
        size="md"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type a keyword (e.g., Gemini, JSON, RLS, Agent)..."
              aria-label="Global search query"
              className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {!searchQuery.trim() ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              Start typing to search all IndexedDB workspace records instantly.
            </p>
          ) : searchResults.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
              No records matched "{searchQuery}".
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {searchResults.map((hit) => (
                <button
                  key={`${hit.module}-${hit.id}`}
                  type="button"
                  onClick={() => {
                    setActiveModule(hit.module);
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="w-full text-left py-2.5 px-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg transition-colors"
                >
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{hit.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{hit.subtitle}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};
