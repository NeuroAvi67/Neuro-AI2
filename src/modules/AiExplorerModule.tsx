import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Columns3,
  Cpu,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import type { AIModelRecord, ModelCategory } from '../types/neuro';
import { filterAndSortModels, isValidOptionalUrl, sanitizeExternalUrl } from '../utils/logic';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

const CATEGORIES: Array<'All' | ModelCategory> = [
  'All',
  'Foundation LLM',
  'Reasoning Model',
  'Code & Engineering',
  'Multimodal',
  'Open Weights',
  'Embedding',
  'Agent Framework',
  'Developer Tool',
];

interface ModelFormState {
  name: string;
  provider: string;
  category: ModelCategory;
  description: string;
  capabilitiesText: string;
  contextWindow: string;
  apiAvailable: boolean;
  freeTierAvailable: boolean;
  pricingInfo: string;
  officialWebsite: string;
  documentationUrl: string;
  lastVerifiedDate: string;
  personalNotes: string;
  isFavorite: boolean;
}

const EMPTY_FORM: ModelFormState = {
  name: '',
  provider: '',
  category: 'Foundation LLM',
  description: '',
  capabilitiesText: '',
  contextWindow: 'Unverified',
  apiAvailable: true,
  freeTierAvailable: false,
  pricingInfo: '',
  officialWebsite: '',
  documentationUrl: '',
  lastVerifiedDate: new Date().toISOString().slice(0, 10),
  personalNotes: '',
  isFavorite: false,
};

export const AiExplorerModule: React.FC = () => {
  const { workspace, saveEntity, removeEntity, pushToast } = useNeuro();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [freeTierOnly, setFreeTierOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'provider' | 'recent' | 'verified'>('recent');

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingModel, setEditingModel] = useState<AIModelRecord | null>(null);
  const [form, setForm] = useState<ModelFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AIModelRecord | null>(null);

  const filteredModels = useMemo(
    () =>
      filterAndSortModels(workspace.aiModels, {
        search,
        category,
        freeTierOnly,
        favoritesOnly,
        sortBy,
      }),
    [workspace.aiModels, search, category, freeTierOnly, favoritesOnly, sortBy]
  );

  const compareModels = useMemo(
    () => workspace.aiModels.filter((m) => compareIds.includes(m.id)),
    [workspace.aiModels, compareIds]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        pushToast('info', 'Comparison limit reached', 'Select up to 3 models to compare side by side.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const openCreateModal = () => {
    setEditingModel(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (model: AIModelRecord) => {
    setEditingModel(model);
    setForm({
      name: model.name,
      provider: model.provider,
      category: model.category,
      description: model.description,
      capabilitiesText: model.capabilities.join(', '),
      contextWindow: model.contextWindow,
      apiAvailable: model.apiAvailable,
      freeTierAvailable: model.freeTierAvailable,
      pricingInfo: model.pricingInfo,
      officialWebsite: model.officialWebsite,
      documentationUrl: model.documentationUrl,
      lastVerifiedDate: model.lastVerifiedDate,
      personalNotes: model.personalNotes,
      isFavorite: model.isFavorite,
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.provider.trim() || !form.description.trim()) {
      setFormError('Model Name, Provider, and Description are required.');
      return;
    }
    if (!isValidOptionalUrl(form.officialWebsite) || !isValidOptionalUrl(form.documentationUrl)) {
      setFormError('Website and Documentation URLs must start with http:// or https://.');
      return;
    }

    const capabilities = form.capabilitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await saveEntity<AIModelRecord>(
      'aiModels',
      {
        id: editingModel?.id,
        createdAt: editingModel?.createdAt,
        isSample: false,
        name: form.name.trim(),
        provider: form.provider.trim(),
        category: form.category,
        description: form.description.trim(),
        capabilities,
        contextWindow: form.contextWindow.trim() || 'Unverified',
        apiAvailable: form.apiAvailable,
        freeTierAvailable: form.freeTierAvailable,
        pricingInfo: form.pricingInfo.trim() || 'Verify official pricing page',
        officialWebsite: sanitizeExternalUrl(form.officialWebsite),
        documentationUrl: sanitizeExternalUrl(form.documentationUrl),
        lastVerifiedDate: form.lastVerifiedDate || new Date().toISOString().slice(0, 10),
        personalNotes: form.personalNotes.trim(),
        isFavorite: form.isFavorite,
      },
      'explorer',
      editingModel ? 'Updated AI model entry' : 'Added AI model entry',
      form.name.trim()
    );

    setEditorOpen(false);
    pushToast('success', editingModel ? 'Model updated' : 'Model added', form.name.trim());
  };

  const handleToggleFavorite = async (model: AIModelRecord) => {
    await saveEntity<AIModelRecord>(
      'aiModels',
      {
        ...model,
        isFavorite: !model.isFavorite,
      },
      'explorer',
      model.isFavorite ? 'Removed model from favorites' : 'Marked model as favorite',
      model.name
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await removeEntity('aiModels', deleteTarget.id, 'explorer', 'Deleted AI model entry', deleteTarget.name);
    setCompareIds((prev) => prev.filter((id) => id !== deleteTarget.id));
    pushToast('info', 'Model removed', deleteTarget.name);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            AI Model & Tool Explorer
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Verified discovery catalog. Track context windows, free-tier limits, docs, and personal evaluations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="min-h-[44px] sm:min-h-0 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Clear ({compareIds.length})
            </button>
          )}
          {compareIds.length >= 2 && (
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 text-xs font-medium whitespace-nowrap shrink-0"
            >
              <Columns3 className="w-4 h-4" />
              <span>Compare ({compareIds.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Model</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search models, providers, capabilities..."
              aria-label="Search AI models"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4 flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              aria-label="Sort models"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="recent">Sort: Recently Updated</option>
              <option value="name">Sort: Name (A–Z)</option>
              <option value="provider">Sort: Provider</option>
              <option value="verified">Sort: Last Verified</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300 pt-1">
          <label className="inline-flex items-center gap-2 min-h-[36px] cursor-pointer">
            <input
              type="checkbox"
              checked={freeTierOnly}
              onChange={(e) => setFreeTierOnly(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
            />
            <span>Free tier available</span>
          </label>
          <label className="inline-flex items-center gap-2 min-h-[36px] cursor-pointer">
            <input
              type="checkbox"
              checked={favoritesOnly}
              onChange={(e) => setFavoritesOnly(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
            />
            <span>Favorites only</span>
          </label>
          {(search || category !== 'All' || freeTierOnly || favoritesOnly) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setFreeTierOnly(false);
                setFavoritesOnly(false);
              }}
              className="min-h-[36px] text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Reset filters
            </button>
          )}
          <span className="ml-auto font-mono text-slate-400 tabular-nums">
            Showing {filteredModels.length} of {workspace.aiModels.length}
          </span>
        </div>
      </div>

      {/* Results Grid */}
      {filteredModels.length === 0 ? (
        <EmptyState
          icon={Cpu}
          title="No matching AI models"
          description="Adjust your filters or add a new verified model or AI developer tool to your personal catalog."
          actionLabel={
            search || category !== 'All' || freeTierOnly || favoritesOnly
              ? 'Reset Filters'
              : 'Add AI Model'
          }
          onAction={
            search || category !== 'All' || freeTierOnly || favoritesOnly
              ? () => {
                  setSearch('');
                  setCategory('All');
                  setFreeTierOnly(false);
                  setFavoritesOnly(false);
                }
              : openCreateModal
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredModels.map((model) => {
            const isSelectedForCompare = compareIds.includes(model.id);
            return (
              <article
                key={model.id}
                className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white break-words">
                        {model.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {model.provider} · {model.category}
                        {model.isSample ? ' · Sample' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0 -mr-1.5 -mt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(model)}
                        aria-label={`Toggle favorite for ${model.name}`}
                        className={`min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center rounded-lg transition-colors ${
                          model.isFavorite
                            ? 'text-amber-500 bg-amber-500/10'
                            : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <Star className="w-4 h-4" fill={model.isFavorite ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(model)}
                        aria-label={`Edit ${model.name}`}
                        className="min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(model)}
                        aria-label={`Delete ${model.name}`}
                        className="min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {model.description}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <div>
                      <span className="text-slate-400 block">Context Window</span>
                      <span className="font-mono text-slate-800 dark:text-slate-200">
                        {model.contextWindow}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">API & Free Tier</span>
                      <span className="text-slate-800 dark:text-slate-200">
                        {model.apiAvailable ? 'API Ready' : 'No Public API'} ·{' '}
                        {model.freeTierAvailable ? 'Free Tier' : 'Paid / Self-Host'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                    <strong className="font-medium text-slate-700 dark:text-slate-300">Pricing:</strong>{' '}
                    {model.pricingInfo}
                  </p>

                  {model.capabilities.length > 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                      <strong className="font-medium text-slate-700 dark:text-slate-300">Capabilities:</strong>{' '}
                      {model.capabilities.join(' · ')}
                    </p>
                  )}

                  {model.personalNotes && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#060A13] rounded-lg p-2.5 border border-slate-200/60 dark:border-slate-800 break-words">
                      {model.personalNotes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="font-mono text-slate-400">
                    Verified {model.lastVerifiedDate}
                  </span>
                  <div className="flex items-center gap-3">
                    {model.officialWebsite && (
                      <a
                        href={model.officialWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 min-h-[36px] text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <span>Site</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {model.documentationUrl && (
                      <a
                        href={model.documentationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 min-h-[36px] text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        <span>Docs</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleCompare(model.id)}
                      className={`min-h-[36px] sm:min-h-0 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isSelectedForCompare
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isSelectedForCompare ? 'Selected' : 'Compare'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Model Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingModel ? `Edit ${editingModel.name}` : 'Add AI Model or Tool'}
        subtitle="Record only verified specifications, pricing constraints, and official links."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="model-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Model / Tool Name *
              </label>
              <input
                id="model-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
                placeholder="e.g., Gemini 2.5 Flash"
              />
            </div>
            <div>
              <label htmlFor="model-provider" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Provider *
              </label>
              <input
                id="model-provider"
                type="text"
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
                placeholder="e.g., Google DeepMind"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="model-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                id="model-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ModelCategory })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="model-context" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Context Window (if verified)
              </label>
              <input
                id="model-context"
                type="text"
                value={form.contextWindow}
                onChange={(e) => setForm({ ...form, contextWindow: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="model-verified" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Last Verification Date
              </label>
              <input
                id="model-verified"
                type="date"
                value={form.lastVerifiedDate}
                onChange={(e) => setForm({ ...form, lastVerifiedDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="model-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description *
            </label>
            <textarea
              id="model-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="model-caps" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Capabilities (comma-separated)
              </label>
              <input
                id="model-caps"
                type="text"
                value={form.capabilitiesText}
                onChange={(e) => setForm({ ...form, capabilitiesText: e.target.value })}
                placeholder="Structured JSON, Vision, Tool use"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="model-pricing" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Pricing Information
              </label>
              <input
                id="model-pricing"
                type="text"
                value={form.pricingInfo}
                onChange={(e) => setForm({ ...form, pricingInfo: e.target.value })}
                placeholder="Rate-limited free tier; metered API"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="model-site" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Official Website URL
              </label>
              <input
                id="model-site"
                type="url"
                value={form.officialWebsite}
                onChange={(e) => setForm({ ...form, officialWebsite: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="model-docs" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Documentation URL
              </label>
              <input
                id="model-docs"
                type="url"
                value={form.documentationUrl}
                onChange={(e) => setForm({ ...form, documentationUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="model-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Personal Notes
            </label>
            <textarea
              id="model-notes"
              rows={2}
              value={form.personalNotes}
              onChange={(e) => setForm({ ...form, personalNotes: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.apiAvailable}
                onChange={(e) => setForm({ ...form, apiAvailable: e.target.checked })}
              />
              <span>API Available</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.freeTierAvailable}
                onChange={(e) => setForm({ ...form, freeTierAvailable: e.target.checked })}
              />
              <span>Free Tier Available</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFavorite}
                onChange={(e) => setForm({ ...form, isFavorite: e.target.checked })}
              />
              <span>Favorite</span>
            </label>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 sm:py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 sm:py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              {editingModel ? 'Save Changes' : 'Save Model'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Side-by-Side Comparison Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Model Comparison Matrix"
        subtitle="Side-by-side comparison of selected models."
        size="xl"
      >
        {compareModels.length < 2 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            Select at least 2 models from the explorer cards to compare specifications side by side.
          </p>
        ) : (
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[460px] text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="py-2.5 pr-4 font-semibold text-slate-500 min-w-[110px]">Attribute</th>
                {compareModels.map((m) => (
                  <th key={m.id} className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white min-w-[130px]">
                    {m.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              <tr>
                <td className="py-2.5 pr-4 text-slate-500">Provider</td>
                {compareModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3">{m.provider}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-500">Category</td>
                {compareModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3">{m.category}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-500">Context Window</td>
                {compareModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3 font-mono">{m.contextWindow}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-500">Free Tier</td>
                {compareModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3">
                    {m.freeTierAvailable ? 'Yes (rate-limited)' : 'No / Paid'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-500">Pricing</td>
                {compareModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3">{m.pricingInfo}</td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-slate-500">Last Verified</td>
                {compareModels.map((m) => (
                  <td key={m.id} className="py-2.5 px-3 font-mono">{m.lastVerifiedDate}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete AI Model"
        message={`Remove "${deleteTarget?.name}" from your local AI Explorer catalog?`}
        confirmLabel="Delete Model"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
