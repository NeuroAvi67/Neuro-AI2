import React, { useMemo, useState } from 'react';
import { Bot, ExternalLink, Microscope, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import type { EvidenceClassification, ResearchClaim, ResearchProject } from '../types/neuro';
import { generateUuid, isValidOptionalUrl, sanitizeExternalUrl } from '../utils/logic';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

const CLASSIFICATION_LABELS: Record<EvidenceClassification, string> = {
  verified_evidence: 'Verified Evidence',
  hypothesis: 'Hypothesis',
  assumption: 'Assumption',
};

export const ResearchCenterModule: React.FC = () => {
  const { workspace, saveEntity, removeEntity, pushToast, openAiAssistant } = useNeuro();
  const [selectedId, setSelectedId] = useState<string>(
    () => workspace.researchProjects[0]?.id ?? ''
  );

  const activeResearch = useMemo(
    () =>
      workspace.researchProjects.find((r) => r.id === selectedId) ??
      workspace.researchProjects[0] ??
      null,
    [workspace.researchProjects, selectedId]
  );

  // Project create/edit modal
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState<ResearchProject | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projQuestion, setProjQuestion] = useState('');
  const [projObjectives, setProjObjectives] = useState('');
  const [projFindings, setProjFindings] = useState('');
  const [projConclusions, setProjConclusions] = useState('');
  const [projNotes, setProjNotes] = useState('');
  const [projStatus, setProjStatus] = useState<ResearchProject['status']>('Active');
  const [projError, setProjError] = useState<string | null>(null);

  // Claim / source modal
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [editingClaimId, setEditingClaimId] = useState<string | null>(null);
  const [claimStatement, setClaimStatement] = useState('');
  const [claimClass, setClaimClass] = useState<EvidenceClassification>('verified_evidence');
  const [claimSupports, setClaimSupports] = useState<'evidence' | 'counterevidence'>('evidence');
  const [claimSourceTitle, setClaimSourceTitle] = useState('');
  const [claimSourceUrl, setClaimSourceUrl] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<ResearchProject | null>(null);

  const openAddClaim = () => {
    setEditingClaimId(null);
    setClaimClass('verified_evidence');
    setClaimSupports('evidence');
    setClaimStatement('');
    setClaimSourceTitle('');
    setClaimSourceUrl('');
    setClaimError(null);
    setClaimModalOpen(true);
  };

  const openEditClaim = (claim: ResearchClaim) => {
    setEditingClaimId(claim.id);
    setClaimClass(claim.classification);
    setClaimSupports(claim.supports);
    setClaimStatement(claim.statement);
    setClaimSourceTitle(claim.sourceTitle);
    setClaimSourceUrl(claim.sourceUrl);
    setClaimError(null);
    setClaimModalOpen(true);
  };

  const openCreateProject = () => {
    setEditingProj(null);
    setProjTitle('');
    setProjQuestion('');
    setProjObjectives('');
    setProjFindings('');
    setProjConclusions('');
    setProjNotes('');
    setProjStatus('Active');
    setProjError(null);
    setProjModalOpen(true);
  };

  const openEditProject = (proj: ResearchProject) => {
    setEditingProj(proj);
    setProjTitle(proj.title);
    setProjQuestion(proj.researchQuestion);
    setProjObjectives(proj.objectives.join('\n'));
    setProjFindings(proj.findings);
    setProjConclusions(proj.conclusions);
    setProjNotes(proj.notes);
    setProjStatus(proj.status);
    setProjError(null);
    setProjModalOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projTitle.trim() || !projQuestion.trim()) {
      setProjError('Title and Research Question are required.');
      return;
    }

    const saved = await saveEntity<ResearchProject>(
      'researchProjects',
      {
        id: editingProj?.id,
        createdAt: editingProj?.createdAt,
        isSample: false,
        title: projTitle.trim(),
        researchQuestion: projQuestion.trim(),
        objectives: projObjectives
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        claims: editingProj?.claims ?? [],
        findings: projFindings.trim(),
        conclusions: projConclusions.trim(),
        referencesList: editingProj?.referencesList ?? [],
        notes: projNotes.trim(),
        reportSummary: projConclusions.trim() || projFindings.trim(),
        status: projStatus,
      },
      'research',
      editingProj ? 'Updated research workspace' : 'Created research workspace',
      projTitle.trim()
    );

    setSelectedId(saved.id);
    setProjModalOpen(false);
    pushToast('success', editingProj ? 'Research workspace updated' : 'Research workspace created');
  };

  const handleSaveClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeResearch) return;
    if (!claimStatement.trim()) {
      setClaimError('Claim or observation statement is required.');
      return;
    }
    if (!isValidOptionalUrl(claimSourceUrl)) {
      setClaimError('Source URL must start with http:// or https://.');
      return;
    }
    if (claimClass === 'verified_evidence' && !claimSourceTitle.trim()) {
      setClaimError('Verified Evidence requires an explicit source title or citation.');
      return;
    }

    const updatedClaim: ResearchClaim = {
      id: editingClaimId ?? generateUuid(),
      statement: claimStatement.trim(),
      classification: claimClass,
      supports: claimSupports,
      sourceTitle: claimSourceTitle.trim() || 'Internal note',
      sourceUrl: sanitizeExternalUrl(claimSourceUrl),
    };

    const nextClaims = editingClaimId
      ? activeResearch.claims.map((c) => (c.id === editingClaimId ? updatedClaim : c))
      : [...activeResearch.claims, updatedClaim];

    const claimUrls = nextClaims.map((c) => c.sourceUrl).filter(Boolean);
    const nextRefs = Array.from(new Set([...activeResearch.referencesList, ...claimUrls]));

    await saveEntity<ResearchProject>(
      'researchProjects',
      {
        ...activeResearch,
        claims: nextClaims,
        referencesList: nextRefs,
      },
      'research',
      editingClaimId
        ? `Updated ${CLASSIFICATION_LABELS[claimClass]}`
        : `Added ${CLASSIFICATION_LABELS[claimClass]}`,
      activeResearch.title
    );

    setEditingClaimId(null);
    setClaimStatement('');
    setClaimSourceTitle('');
    setClaimSourceUrl('');
    setClaimError(null);
    setClaimModalOpen(false);
    pushToast('success', editingClaimId ? 'Research claim updated' : 'Research claim logged');
  };

  const handleDeleteClaim = async (claimId: string) => {
    if (!activeResearch) return;
    await saveEntity<ResearchProject>(
      'researchProjects',
      {
        ...activeResearch,
        claims: activeResearch.claims.filter((c) => c.id !== claimId),
      },
      'research',
      'Removed research claim',
      activeResearch.title
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Research Center
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Structured workspaces separating Verified Evidence from Hypotheses and Assumptions.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateProject}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium whitespace-nowrap w-full sm:w-auto sm:shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Research Study</span>
        </button>
      </div>

      {workspace.researchProjects.length === 0 ? (
        <EmptyState
          icon={Microscope}
          title="No research workspaces yet"
          description="Create a structured research study to track questions, verified sources, counterevidence, and conclusions."
          actionLabel="Create Research Study"
          onAction={openCreateProject}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Study List */}
          <div className="lg:col-span-4 space-y-2 max-h-56 lg:max-h-none overflow-y-auto pr-0.5">
            {workspace.researchProjects.map((study) => (
              <button
                key={study.id}
                type="button"
                onClick={() => setSelectedId(study.id)}
                className={`w-full text-left rounded-xl p-3.5 sm:p-4 border transition-colors ${
                  activeResearch?.id === study.id
                    ? 'bg-blue-600/10 border-blue-500/40'
                    : 'bg-white dark:bg-[#0B1120] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white break-words">
                  {study.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {study.status} · {study.claims.length} claims
                  {study.isSample ? ' · Sample' : ''}
                </p>
              </button>
            ))}
          </div>

          {/* Active Study Detail */}
          <div className="lg:col-span-8">
            {activeResearch && (
              <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                      Status: {activeResearch.status}
                    </p>
                    <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5">
                      {activeResearch.title}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        openAiAssistant({
                          task: 'summarize_research',
                          prompt: `Summarize findings and counterevidence gaps for: ${activeResearch.researchQuestion}`,
                          context: activeResearch.claims
                            .map((c) => `[${CLASSIFICATION_LABELS[c.classification]}] ${c.statement}`)
                            .join('\n'),
                          sourceLabel: activeResearch.title,
                        })
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 min-h-[40px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Summarize</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditProject(activeResearch)}
                      aria-label={`Edit ${activeResearch.title}`}
                      className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(activeResearch)}
                      aria-label={`Delete ${activeResearch.title}`}
                      className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[34px] sm:min-w-[34px] p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Core Research Question
                  </h4>
                  <p className="mt-1 text-sm text-slate-900 dark:text-slate-100 font-medium">
                    {activeResearch.researchQuestion}
                  </p>
                </div>

                {activeResearch.objectives.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Objectives
                    </h4>
                    <ul className="mt-1.5 list-disc list-inside text-sm text-slate-600 dark:text-slate-300 space-y-1">
                      {activeResearch.objectives.map((obj, idx) => (
                        <li key={idx}>{obj}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Claims: Verified Evidence vs Hypotheses vs Assumptions */}
                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                        Evidence, Counterevidence & Epistemic Log
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                        Verified: {activeResearch.claims.filter((c) => c.classification === 'verified_evidence').length} · Hypotheses: {activeResearch.claims.filter((c) => c.classification === 'hypothesis').length} · Assumptions: {activeResearch.claims.filter((c) => c.classification === 'assumption').length}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openAddClaim}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 sm:py-1.5 min-h-[40px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap w-full sm:w-auto"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Claim / Source</span>
                    </button>
                  </div>

                  {activeResearch.claims.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No claims logged yet. Add verified sources, hypotheses, or assumptions to evaluate.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {activeResearch.claims.map((claim) => (
                        <div key={claim.id} className="py-3 flex items-start justify-between gap-2 sm:gap-3">
                          <div className="space-y-1 min-w-0">
                            <p className="text-xs font-mono">
                              <span
                                className={
                                  claim.classification === 'verified_evidence'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : claim.classification === 'hypothesis'
                                    ? 'text-cyan-600 dark:text-cyan-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }
                              >
                                {CLASSIFICATION_LABELS[claim.classification]}
                              </span>
                              {' · '}
                              <span className="text-slate-500 dark:text-slate-400">
                                {claim.supports === 'counterevidence' ? 'Counterevidence' : 'Supporting'}
                              </span>
                            </p>
                            <p className="text-sm text-slate-800 dark:text-slate-200 break-words">
                              {claim.statement}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="break-words">Source: {claim.sourceTitle}</span>
                              {claim.sourceUrl && (
                                <a
                                  href={claim.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 min-h-[28px] text-blue-600 dark:text-blue-400 hover:underline"
                                >
                                  <span>Link</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditClaim(claim)}
                              aria-label="Edit claim"
                              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClaim(claim.id)}
                              aria-label="Remove claim"
                              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-slate-400 hover:text-red-500"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Findings, Conclusions & Notes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-sm">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Findings
                    </h4>
                    <p className="mt-1 text-slate-700 dark:text-slate-300 whitespace-pre-line">
                      {activeResearch.findings || 'No findings documented yet.'}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Conclusions
                    </h4>
                    <p className="mt-1 text-slate-700 dark:text-slate-300 whitespace-pre-line">
                      {activeResearch.conclusions || 'No conclusions documented yet.'}
                    </p>
                  </div>
                </div>
                {activeResearch.notes && (
                  <div className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#060A13] p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                    <strong>Research Notes:</strong> {activeResearch.notes}
                  </div>
                )}
                {activeResearch.referencesList.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      References ({activeResearch.referencesList.length})
                    </h4>
                    <ul className="space-y-1.5 text-xs">
                      {activeResearch.referencesList.map((refUrl, idx) => (
                        <li key={idx} className="break-all">
                          <a
                            href={sanitizeExternalUrl(refUrl) || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-start gap-1 text-blue-600 dark:text-blue-400 hover:underline font-mono break-all"
                          >
                            <span>{refUrl}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 mt-0.5" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Study Editor Modal */}
      <Modal
        open={projModalOpen}
        onClose={() => setProjModalOpen(false)}
        title={editingProj ? 'Edit Research Study' : 'New Research Study'}
        size="lg"
      >
        <form onSubmit={handleSaveProject} className="space-y-4">
          {projError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {projError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="res-title" className="block text-xs font-medium mb-1">
                Study Title *
              </label>
              <input
                id="res-title"
                type="text"
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="res-status" className="block text-xs font-medium mb-1">
                Status
              </label>
              <select
                id="res-status"
                value={projStatus}
                onChange={(e) => setProjStatus(e.target.value as ResearchProject['status'])}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="Active">Active</option>
                <option value="Review">Review</option>
                <option value="Concluded">Concluded</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="res-question" className="block text-xs font-medium mb-1">
              Research Question *
            </label>
            <textarea
              id="res-question"
              rows={2}
              value={projQuestion}
              onChange={(e) => setProjQuestion(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="res-objectives" className="block text-xs font-medium mb-1">
              Objectives (one per line)
            </label>
            <textarea
              id="res-objectives"
              rows={2}
              value={projObjectives}
              onChange={(e) => setProjObjectives(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="res-findings" className="block text-xs font-medium mb-1">
                Findings
              </label>
              <textarea
                id="res-findings"
                rows={3}
                value={projFindings}
                onChange={(e) => setProjFindings(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="res-conclusions" className="block text-xs font-medium mb-1">
                Conclusions
              </label>
              <textarea
                id="res-conclusions"
                rows={3}
                value={projConclusions}
                onChange={(e) => setProjConclusions(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="res-notes" className="block text-xs font-medium mb-1">
              Notes
            </label>
            <textarea
              id="res-notes"
              rows={2}
              value={projNotes}
              onChange={(e) => setProjNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setProjModalOpen(false)}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Study
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Claim Modal */}
      <Modal
        open={claimModalOpen}
        onClose={() => setClaimModalOpen(false)}
        title={editingClaimId ? 'Edit Claim or Source' : 'Add Evidence, Hypothesis, or Assumption'}
        size="md"
      >
        <form onSubmit={handleSaveClaim} className="space-y-4">
          {claimError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {claimError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="claim-class" className="block text-xs font-medium mb-1">
                Classification
              </label>
              <select
                id="claim-class"
                value={claimClass}
                onChange={(e) => setClaimClass(e.target.value as EvidenceClassification)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="verified_evidence">Verified Evidence</option>
                <option value="hypothesis">Hypothesis</option>
                <option value="assumption">Assumption</option>
              </select>
            </div>
            <div>
              <label htmlFor="claim-supports" className="block text-xs font-medium mb-1">
                Role
              </label>
              <select
                id="claim-supports"
                value={claimSupports}
                onChange={(e) => setClaimSupports(e.target.value as 'evidence' | 'counterevidence')}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                <option value="evidence">Supporting Evidence</option>
                <option value="counterevidence">Counterevidence</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="claim-statement" className="block text-xs font-medium mb-1">
              Statement *
            </label>
            <textarea
              id="claim-statement"
              rows={3}
              value={claimStatement}
              onChange={(e) => setClaimStatement(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="claim-source-title" className="block text-xs font-medium mb-1">
              Source Title {claimClass === 'verified_evidence' ? '*' : '(Optional)'}
            </label>
            <input
              id="claim-source-title"
              type="text"
              value={claimSourceTitle}
              onChange={(e) => setClaimSourceTitle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="claim-source-url" className="block text-xs font-medium mb-1">
              Source URL (Optional)
            </label>
            <input
              id="claim-source-url"
              type="url"
              value={claimSourceUrl}
              onChange={(e) => setClaimSourceUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setClaimModalOpen(false)}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              {editingClaimId ? 'Save Claim' : 'Log Claim'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Research Study"
        message={`Delete "${deleteTarget?.title}" and all its logged claims?`}
        confirmLabel="Delete Study"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await removeEntity('researchProjects', deleteTarget.id, 'research', 'Deleted research study', deleteTarget.title);
          pushToast('info', 'Research study deleted');
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
