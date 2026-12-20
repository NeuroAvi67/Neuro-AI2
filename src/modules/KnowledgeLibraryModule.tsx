import React, { useMemo, useRef, useState } from 'react';
import {
  Bot,
  Download,
  ExternalLink,
  Library,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNeuro } from '../context/NeuroContext';
import type { KnowledgeCategory, KnowledgeItem } from '../types/neuro';
import { formatShortDate, isValidOptionalUrl, sanitizeExternalUrl } from '../utils/logic';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';

const CATEGORIES: Array<'All' | KnowledgeCategory> = [
  'All',
  'Note',
  'Article',
  'Research Paper',
  'Documentation',
  'Tutorial',
  'Book Note',
  'Code Snippet',
  'Useful Website',
  'Business Case Study',
];

interface KnowledgeFormState {
  title: string;
  category: KnowledgeCategory;
  content: string;
  tagsText: string;
  sourceUrl: string;
  isFavorite: boolean;
  relatedIds: string[];
}

const EMPTY_FORM: KnowledgeFormState = {
  title: '',
  category: 'Note',
  content: '',
  tagsText: '',
  sourceUrl: '',
  isFavorite: false,
  relatedIds: [],
};

export const KnowledgeLibraryModule: React.FC = () => {
  const { workspace, saveEntity, removeEntity, pushToast, openAiAssistant } = useNeuro();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null);
  const [form, setForm] = useState<KnowledgeFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<KnowledgeItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workspace.knowledgeItems.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (favoritesOnly && !item.isFavorite) return false;
      if (q) {
        const hay = `${item.title} ${item.content} ${item.tags.join(' ')} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [workspace.knowledgeItems, search, categoryFilter, favoritesOnly]);

  const openCreate = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEdit = (item: KnowledgeItem) => {
    setEditingItem(item);
    setForm({
      title: item.title,
      category: item.category,
      content: item.content,
      tagsText: item.tags.join(', '),
      sourceUrl: item.sourceUrl,
      isFavorite: item.isFavorite,
      relatedIds: item.relatedIds,
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      setFormError('Title and Content are required.');
      return;
    }
    if (!isValidOptionalUrl(form.sourceUrl)) {
      setFormError('Source URL must start with http:// or https://.');
      return;
    }

    const tags = form.tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    await saveEntity<KnowledgeItem>(
      'knowledgeItems',
      {
        id: editingItem?.id,
        createdAt: editingItem?.createdAt,
        isSample: false,
        title: form.title.trim(),
        category: form.category,
        content: form.content.trim(),
        tags,
        sourceUrl: sanitizeExternalUrl(form.sourceUrl),
        isFavorite: form.isFavorite,
        relatedIds: form.relatedIds,
      },
      'knowledge',
      editingItem ? 'Updated knowledge item' : 'Created knowledge item',
      form.title.trim()
    );

    setEditorOpen(false);
    pushToast('success', editingItem ? 'Knowledge item updated' : 'Knowledge item saved', form.title.trim());
  };

  const handleExportKnowledge = () => {
    const blob = new Blob([JSON.stringify(workspace.knowledgeItems, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neuro-knowledge-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', 'Knowledge Library exported');
  };

  const handleImportKnowledge = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (!Array.isArray(parsed)) {
        throw new Error('Imported file must contain a JSON array of knowledge items.');
      }
      const validCats = new Set(CATEGORIES.filter((c) => c !== 'All'));
      let importedCount = 0;
      for (const raw of parsed) {
        if (raw && typeof raw === 'object' && 'title' in raw && 'content' in raw) {
          const item = raw as Partial<KnowledgeItem>;
          if (!item.title || !item.content) continue;
          const cat = validCats.has(item.category as KnowledgeCategory)
            ? (item.category as KnowledgeCategory)
            : 'Note';
          await saveEntity<KnowledgeItem>(
            'knowledgeItems',
            {
              title: String(item.title),
              category: cat,
              content: String(item.content),
              tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
              sourceUrl: sanitizeExternalUrl(String(item.sourceUrl ?? '')),
              isFavorite: Boolean(item.isFavorite),
              relatedIds: Array.isArray(item.relatedIds) ? item.relatedIds.map(String) : [],
              isSample: false,
            },
            'knowledge',
            'Imported knowledge item',
            String(item.title)
          );
          importedCount += 1;
        }
      }
      if (importedCount === 0) {
        pushToast('info', 'No valid knowledge entries found in JSON');
      } else {
        pushToast('success', `Imported ${importedCount} knowledge items`);
      }
    } catch (err) {
      pushToast('error', 'Import failed', err instanceof Error ? err.message : 'Invalid JSON');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
            Knowledge Library
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Searchable repository for notes, papers, documentation, snippets, and case studies.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImportKnowledge}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap flex-1 sm:flex-initial"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
          <button
            type="button"
            onClick={handleExportKnowledge}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap flex-1 sm:flex-initial"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] sm:min-h-0 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium whitespace-nowrap w-full sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Entry</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-3.5 sm:p-4 flex flex-col md:flex-row gap-3 md:items-center">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search titles, content, tags..."
            aria-label="Search knowledge library"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] text-sm"
          />
        </div>
        <select
          aria-label="Filter knowledge by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] text-sm"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <div className="flex items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 min-h-[36px] text-xs text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={favoritesOnly}
              onChange={(e) => setFavoritesOnly(e.target.checked)}
              className="w-4 h-4"
            />
            <span>Favorites only</span>
          </label>
          {(search || categoryFilter !== 'All' || favoritesOnly) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryFilter('All');
                setFavoritesOnly(false);
              }}
              className="min-h-[36px] px-2 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={Library}
          title="No knowledge entries found"
          description="Capture notes, technical articles, paper summaries, or code snippets into your personal library."
          actionLabel={search || categoryFilter !== 'All' || favoritesOnly ? 'Reset Filters' : 'Add First Entry'}
          onAction={
            search || categoryFilter !== 'All' || favoritesOnly
              ? () => {
                  setSearch('');
                  setCategoryFilter('All');
                  setFavoritesOnly(false);
                }
              : openCreate
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const related = workspace.knowledgeItems.filter((k) => item.relatedIds.includes(k.id));
            return (
              <article
                key={item.id}
                className="rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white break-words">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-words">
                        {item.category}
                        {item.tags.length > 0 ? ` · ${item.tags.join(', ')}` : ''}
                        {item.isSample ? ' · Sample' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          saveEntity<KnowledgeItem>(
                            'knowledgeItems',
                            { ...item, isFavorite: !item.isFavorite },
                            'knowledge',
                            item.isFavorite ? 'Unfavorited entry' : 'Favorited entry',
                            item.title
                          )
                        }
                        aria-label={`Toggle favorite for ${item.title}`}
                        className={`inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg ${item.isFavorite ? 'text-amber-500' : 'text-slate-400'}`}
                      >
                        <Star className="w-4 h-4" fill={item.isFavorite ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        aria-label={`Edit ${item.title}`}
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete ${item.title}`}
                        className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] sm:min-h-[32px] sm:min-w-[32px] p-1.5 rounded-lg text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-line break-words leading-relaxed">
                    {item.content}
                  </p>

                  {related.length > 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                      Related: {related.map((r) => r.title).join(' · ')}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="font-mono text-slate-400">
                    Updated {formatShortDate(item.updatedAt)}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        openAiAssistant({
                          task: 'organize_notes',
                          prompt: `Organize and distill key takeaways from: ${item.title}`,
                          context: item.content,
                          sourceLabel: item.title,
                        })
                      }
                      className="inline-flex items-center gap-1 min-h-[36px] text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>Organize with AI</span>
                    </button>
                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 min-h-[36px] text-cyan-600 dark:text-cyan-400 hover:underline"
                      >
                        <span>Source</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingItem ? 'Edit Knowledge Entry' : 'New Knowledge Entry'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="know-title" className="block text-xs font-medium mb-1">
                Title *
              </label>
              <input
                id="know-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="know-category" className="block text-xs font-medium mb-1">
                Category
              </label>
              <select
                id="know-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as KnowledgeCategory })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              >
                {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="know-content" className="block text-xs font-medium mb-1">
              Content / Notes / Code Snippet *
            </label>
            <textarea
              id="know-content"
              rows={5}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="know-tags" className="block text-xs font-medium mb-1">
                Tags (comma-separated)
              </label>
              <input
                id="know-tags"
                type="text"
                value={form.tagsText}
                onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                placeholder="rag, agents, architecture"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="know-url" className="block text-xs font-medium mb-1">
                Source URL
              </label>
              <input
                id="know-url"
                type="url"
                value={form.sourceUrl}
                onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060A13] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isFavorite}
              onChange={(e) => setForm({ ...form, isFavorite: e.target.checked })}
            />
            <span>Mark as favorite</span>
          </label>

          {workspace.knowledgeItems.some((k) => k.id !== editingItem?.id) && (
            <div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Related Knowledge Resources (Optional)
              </p>
              <div className="max-h-28 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060A13] p-2.5 space-y-1.5">
                {workspace.knowledgeItems
                  .filter((k) => k.id !== editingItem?.id)
                  .map((other) => {
                    const checked = form.relatedIds.includes(other.id);
                    return (
                      <label
                        key={other.id}
                        className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...form.relatedIds, other.id]
                              : form.relatedIds.filter((id) => id !== other.id);
                            setForm({ ...form, relatedIds: next });
                          }}
                        />
                        <span className="truncate">{other.title}</span>
                      </label>
                    );
                  })}
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Entry
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Knowledge Entry"
        message={`Permanently delete "${deleteTarget?.title}" from your local Knowledge Library?`}
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await removeEntity('knowledgeItems', deleteTarget.id, 'knowledge', 'Deleted knowledge item', deleteTarget.title);
          pushToast('info', 'Entry deleted', deleteTarget.title);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
