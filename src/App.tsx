import React from 'react';
import { Loader2, AlertCircle } from 'lucide-react';
import { NeuroProvider, useNeuro } from './context/NeuroContext';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { AiAssistantModal } from './components/ui/AiAssistantModal';
import { OverviewDashboard } from './modules/OverviewDashboard';
import { AiExplorerModule } from './modules/AiExplorerModule';
import { LearningAcademyModule } from './modules/LearningAcademyModule';
import { KnowledgeLibraryModule } from './modules/KnowledgeLibraryModule';
import { ResearchCenterModule } from './modules/ResearchCenterModule';
import { ExperimentStudioModule } from './modules/ExperimentStudioModule';
import { ProjectManagerModule } from './modules/ProjectManagerModule';
import { AgentLaboratoryModule } from './modules/AgentLaboratoryModule';
import { AutomationHubModule } from './modules/AutomationHubModule';
import { BusinessIntelligenceModule } from './modules/BusinessIntelligenceModule';
import { AnalyticsCenterModule } from './modules/AnalyticsCenterModule';
import { SettingsModule } from './modules/SettingsModule';

const ActiveWorkspaceView: React.FC = () => {
  const { loading, error, activeModule, refreshWorkspace } = useNeuro();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#060A13] text-slate-200 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
        <p className="text-sm text-slate-400">Initializing NEURO AI local-first storage...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#060A13] p-6">
        <div className="max-w-md w-full rounded-xl bg-[#0B1120] border border-red-500/30 p-6 space-y-3 text-slate-100">
          <div className="flex items-center gap-2 text-red-400">
            <AlertCircle className="w-5 h-5" />
            <h1 className="font-semibold">Workspace Initialization Error</h1>
          </div>
          <p className="text-sm text-slate-300">{error}</p>
          <button
            type="button"
            onClick={() => void refreshWorkspace()}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'overview':
        return <OverviewDashboard />;
      case 'explorer':
        return <AiExplorerModule />;
      case 'academy':
        return <LearningAcademyModule />;
      case 'knowledge':
        return <KnowledgeLibraryModule />;
      case 'research':
        return <ResearchCenterModule />;
      case 'experiments':
        return <ExperimentStudioModule />;
      case 'projects':
        return <ProjectManagerModule />;
      case 'agents':
        return <AgentLaboratoryModule />;
      case 'automation':
        return <AutomationHubModule />;
      case 'business':
        return <BusinessIntelligenceModule />;
      case 'analytics':
        return <AnalyticsCenterModule />;
      case 'settings':
        return <SettingsModule />;
      default:
        return <OverviewDashboard />;
    }
  };

  return (
    <AppShell>
      {renderModule()}
      <ToastContainer />
      <AiAssistantModal />
    </AppShell>
  );
};

export default function App() {
  return (
    <NeuroProvider>
      <ActiveWorkspaceView />
    </NeuroProvider>
  );
}
