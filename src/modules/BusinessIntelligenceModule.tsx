import React, { useState } from 'react';
import { Bot, Briefcase, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import type { BusinessIdea, OpportunityStage } from '../types/neuro';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

const STAGES: OpportunityStage[] = ['Discovery', 'Researching', 'Validating', 'Building', 'Parked'];

export const BusinessIntelligenceModule: React.FC = () => {
  const { workspace, saveEntity, removeEntity, pushToast, openAiAssistant } = useNeuro();
  const [stageFilter, setStageFilter] = useState<'All' | OpportunityStage>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BusinessIdea | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BusinessIdea | null>(null);

  const filteredIdeas = workspace.businessIdeas.filter((idea) =>
    stageFilter === 'All' ? true : idea.stage === stageFilter
  );

  const [title, setTitle] = useState('');
  const [problem, setProblem] = useState('');
  const [targetCustomer, setTargetCustomer] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [existingAlternatives, setExistingAlternatives] = useState('');
  const [feasibility, setFeasibility] = useState<BusinessIdea['feasibility']>('Medium');
  const [risks, setRisks] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [estimatedCosts, setEstimatedCosts] = useState('₹0');
  const [validationEvidence, setValidationEvidence] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [stage, setStage] = useState<OpportunityStage>('Discovery');
  const [formError, setFormError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setProblem('');
    setTargetCustomer('');
    setProposedSolution('');
    setExistingAlternatives('');
    setFeasibility('Medium');
    setRisks('');
    setSkillsText('');
    setEstimatedCosts('₹0');
    setValidationEvidence('');
    setNextAction('');
    setStage('Discovery');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (idea: BusinessIdea) => {
    setEditing(idea);
    setTitle(idea.title);
    setProblem(idea.problem);
    setTargetCustomer(idea.targetCustomer);
    setProposedSolution(idea.proposedSolution);
    setExistingAlternatives(idea.existingAlternatives);
    setFeasibility(idea.feasibility);
    setRisks(idea.risks);
    setSkillsText(idea.requiredSkills.join(', '));
    setEstimatedCosts(idea.estimatedCosts);
    setValidationEvidence(idea.validationEvidence);
    setNextAction(idea.nextAction);
    setStage(idea.stage);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !problem.trim() || !targetCustomer.trim()) {
      setFormError('Title, Problem, and Target Customer are required.');
      return;
    }

    await saveEntity<BusinessIdea>(
      'businessIdeas',
      {
        id: editing?.id,
        createdAt: editing?.createdAt,
        isSample: false,
        title: title.trim(),
        problem: problem.trim(),
        targetCustomer: targetCustomer.trim(),
        proposedSolution: proposedSolution.trim(),
        existingAlternatives: existingAlternatives.trim(),
        feasibility,
        risks: risks.trim(),
        requiredSkills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        estimatedCosts: estimatedCosts.trim() || '₹0',
        validationEvidence: validationEvidence.trim(),
        nextAction: nextAction.trim(),
        stage,
      },
      'business',
      editing ? 'Updated business opportunity' : 'Created business opportunity',
      title.trim()
    );

    setModalOpen(false);
    pushToast('success', editing ? 'Opportunity updated' : 'Opportunity saved');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Business Intelligence
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track problem discovery, alternatives, validation evidence, and ₹0 startup experiments.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium whitespace-nowrap w-full sm:w-auto sm:shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Opportunity</span>
        </button>
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 w-full sm:w-fit">
        {(['All', ...STAGES] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStageFilter(st)}
            className={`px-3 py-1.5 min-h-[38px] sm:min-h-0 rounded-md text-xs font-medium transition-colors whitespace-nowrap flex-1 sm:flex-initial text-center ${
              stageFilter === st
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filteredIdeas.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={stageFilter === 'All' ? 'No business opportunities logged' : `No opportunities in ${stageFilter}`}
          description="Document concrete customer problems, existing alternatives, risks, and validation evidence."
          actionLabel={stageFilter === 'All' ? 'Log Opportunity' : 'Show All Stages'}
          onAction={stageFilter === 'All' ? openCreate : () => setStageFilter('All')}
        />
      ) : (
        <div className="space-y-4">
          {filteredIdeas.map((idea) => (
            <article
              key={idea.id}
              className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white break-words">
                    {idea.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Stage: {idea.stage} · Feasibility: {idea.feasibility} · Est. Cost: {idea.estimatedCosts}
                    {idea.isSample ? ' · Sample' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      openAiAssistant({
                        task: 'analyze_business_idea',
                        prompt: `Stress-test risks and propose a ₹0 validation test for: ${idea.title}`,
                        context: `Problem: ${idea.problem}\nCustomer: ${idea.targetCustomer}\nAlternatives: ${idea.existingAlternatives}`,
                        sourceLabel: idea.title,
                      })
                    }
                    className="inline-flex items-center justify-center gap-1 px-3 py-1.5 min-h-[40px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    <span>Analyze</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(idea)}
                    aria-label={`Edit ${idea.title}`}
                    className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(idea)}
                    aria-label={`Delete ${idea.title}`}
                    className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">Problem & Customer</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{idea.problem}</p>
                  <p className="mt-1 text-xs text-slate-500">Target: {idea.targetCustomer}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">Proposed Solution & Alternatives</p>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{idea.proposedSolution}</p>
                  <p className="mt-1 text-xs text-slate-500">Alternatives: {idea.existingAlternatives}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-300">
                <p><strong>Risks:</strong> {idea.risks || 'None recorded'}</p>
                <p><strong>Validation Evidence:</strong> {idea.validationEvidence || 'Pending'}</p>
                <p><strong>Next Action:</strong> {idea.nextAction || 'TBD'}</p>
              </div>
              {idea.requiredSkills.length > 0 && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <strong>Required Skills:</strong> {idea.requiredSkills.join(' · ')}
                </p>
              )}
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Business Opportunity' : 'New Business Opportunity'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="biz-title" className="block text-xs font-medium mb-1">
                Opportunity Title *
              </label>
              <input
                id="biz-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="biz-stage" className="block text-xs font-medium mb-1">
                Stage
              </label>
              <select
                id="biz-stage"
                value={stage}
                onChange={(e) => setStage(e.target.value as OpportunityStage)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="biz-prob" className="block text-xs font-medium mb-1">
                Problem *
              </label>
              <textarea
                id="biz-prob"
                rows={2}
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="biz-cust" className="block text-xs font-medium mb-1">
                Target Customer *
              </label>
              <textarea
                id="biz-cust"
                rows={2}
                value={targetCustomer}
                onChange={(e) => setTargetCustomer(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="biz-sol" className="block text-xs font-medium mb-1">
                Proposed Solution
              </label>
              <textarea
                id="biz-sol"
                rows={2}
                value={proposedSolution}
                onChange={(e) => setProposedSolution(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="biz-alt" className="block text-xs font-medium mb-1">
                Existing Alternatives
              </label>
              <textarea
                id="biz-alt"
                rows={2}
                value={existingAlternatives}
                onChange={(e) => setExistingAlternatives(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="biz-feas" className="block text-xs font-medium mb-1">
                Feasibility
              </label>
              <select
                id="biz-feas"
                value={feasibility}
                onChange={(e) => setFeasibility(e.target.value as BusinessIdea['feasibility'])}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
            <div>
              <label htmlFor="biz-costs" className="block text-xs font-medium mb-1">
                Estimated Costs
              </label>
              <input
                id="biz-costs"
                type="text"
                value={estimatedCosts}
                onChange={(e) => setEstimatedCosts(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="biz-skills" className="block text-xs font-medium mb-1">
                Required Skills
              </label>
              <input
                id="biz-skills"
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="biz-risks" className="block text-xs font-medium mb-1">
                Risks
              </label>
              <input
                id="biz-risks"
                type="text"
                value={risks}
                onChange={(e) => setRisks(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="biz-evid" className="block text-xs font-medium mb-1">
                Validation Evidence
              </label>
              <input
                id="biz-evid"
                type="text"
                value={validationEvidence}
                onChange={(e) => setValidationEvidence(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="biz-next" className="block text-xs font-medium mb-1">
                Next Action
              </label>
              <input
                id="biz-next"
                type="text"
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Opportunity
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Business Opportunity"
        message={`Remove "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await removeEntity('businessIdeas', deleteTarget.id, 'business', 'Deleted opportunity', deleteTarget.title);
          pushToast('info', 'Opportunity deleted');
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
