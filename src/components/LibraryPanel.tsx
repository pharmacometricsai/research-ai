import { useState, useMemo } from 'react';
import {
  BookOpen,
  Beaker,
  Activity,
  Dna,
  Star,
  Trash2,
  ExternalLink,
  Users,
  Calendar,
  Tag,
  Filter,
  Download,
  GitCompare,
  X,
  FileText,
  Check,
  ChevronRight,
  Hash,
  Globe,
} from 'lucide-react';
import type { ProjectItem, SearchSource, Relevance } from '@/types';
import { useToast } from '@/components/Toast';
import { formatDate } from '@/lib/format';
import { db, uid } from '@/lib/db';

interface Props {
  projectId: string;
  items: ProjectItem[];
  isLoading: boolean;
  onRemove: (id: string) => void;
  onUpdate: (id: string, updates: { tags?: string[]; relevance?: Relevance; notes?: string }) => Promise<boolean>;
}

const sourceConfig: Record<SearchSource, { label: string; icon: typeof BookOpen; badge: string }> = {
  pubmed: { label: 'PubMed', icon: BookOpen, badge: 'bg-blue-100 text-blue-700' },
  drug: { label: 'Drugs@FDA', icon: Beaker, badge: 'bg-emerald-100 text-emerald-700' },
  clinicaltrials: { label: 'ClinicalTrials', icon: Activity, badge: 'bg-purple-100 text-purple-700' },
  uniprot: { label: 'UniProt', icon: Dna, badge: 'bg-teal-100 text-teal-700' },
};

const relevanceConfig: Record<Relevance, { label: string; color: string; dot: string }> = {
  high: { label: 'High', color: 'text-emerald-700 bg-emerald-100', dot: 'bg-emerald-500' },
  medium: { label: 'Medium', color: 'text-amber-700 bg-amber-100', dot: 'bg-amber-500' },
  low: { label: 'Low', color: 'text-slate-600 bg-slate-200', dot: 'bg-slate-400' },
  unrated: { label: 'Unrated', color: 'text-slate-400 bg-slate-50', dot: 'bg-slate-300' },
};

export function LibraryPanel({ items, isLoading, onRemove, onUpdate }: Props) {
  const { showToast } = useToast();
  const [sourceFilter, setSourceFilter] = useState<SearchSource | 'all'>('all');
  const [relevanceFilter, setRelevanceFilter] = useState<Relevance | 'all'>('all');
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [editingItem, setEditingItem] = useState<ProjectItem | null>(null);
  const [viewingItem, setViewingItem] = useState<ProjectItem | null>(null);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    items.forEach((i) => i.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (sourceFilter !== 'all' && item.source !== sourceFilter) return false;
      if (relevanceFilter !== 'all' && item.relevance !== relevanceFilter) return false;
      if (tagFilter && !item.tags.includes(tagFilter)) return false;
      if (searchText && !item.title.toLowerCase().includes(searchText.toLowerCase()) && !item.authors.some((a) => a.toLowerCase().includes(searchText.toLowerCase()))) return false;
      return true;
    });
  }, [items, sourceFilter, relevanceFilter, tagFilter, searchText]);

  const handleRemove = async (item: ProjectItem) => {
    await onRemove(item.id);
    showToast(`Removed "${item.title.slice(0, 50)}" from library`, 'success', async () => {
      await db.projectItems.add({ ...item, id: uid() });
    });
  };

  const handleExportCSV = () => {
    const headers = ['Title', 'Source', 'External ID', 'Authors', 'URL', 'DOI', 'Date', 'Relevance', 'Tags', 'Notes'];
    const rows = filteredItems.map((item) => [
      `"${item.title.replace(/"/g, '""')}"`,
      item.source,
      item.external_id,
      `"${item.authors.join('; ').replace(/"/g, '""')}"`,
      item.url || '',
      item.doi || '',
      item.publish_date || '',
      item.relevance,
      `"${item.tags.join(', ').replace(/"/g, '""')}"`,
      `"${item.notes.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `library-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredItems.length} items to CSV`, 'success');
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(filteredItems, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `library-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredItems.length} items to JSON`, 'success');
  };

  const toggleCompare = (id: string) => {
    setSelectedForCompare((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const compareItems = items.filter((i) => selectedForCompare.includes(i.id));

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-500 text-sm">Loading library...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
          <Star className="w-8 h-8 text-slate-300" />
        </div>
        <h2 className="text-lg font-semibold text-slate-700 mb-1">Library is empty</h2>
        <p className="text-sm text-slate-400 max-w-sm">
          Use the Search tab to find articles, drugs, trials, and proteins. Click the plus icon on any result to save it here.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-4 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as SearchSource | 'all')}
            className="text-sm border border-slate-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All sources</option>
            <option value="pubmed">PubMed</option>
            <option value="drug">Drugs@FDA</option>
            <option value="clinicaltrials">ClinicalTrials</option>
            <option value="uniprot">UniProt</option>
          </select>
          <select
            value={relevanceFilter}
            onChange={(e) => setRelevanceFilter(e.target.value as Relevance | 'all')}
            className="text-sm border border-slate-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All relevance</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
            <option value="unrated">Unrated</option>
          </select>
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search title or author..."
            className="flex-1 min-w-[150px] text-sm border border-slate-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          <div className="flex items-center gap-1">
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="Export as CSV"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="Export as JSON"
            >
              <Download className="w-4 h-4" />
              JSON
            </button>
          </div>
        </div>

        {/* Tags */}
        {allTags.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <Tag className="w-3.5 h-3.5 text-slate-400" />
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                className={`px-2 py-0.5 rounded text-xs font-medium transition-colors ${
                  tagFilter === tag ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tag}
              </button>
            ))}
            {tagFilter && (
              <button onClick={() => setTagFilter(null)} className="text-xs text-slate-400 hover:text-slate-600">
                Clear
              </button>
            )}
          </div>
        )}

        {/* Compare bar */}
        {selectedForCompare.length > 0 && (
          <div className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 flex-wrap">
            <GitCompare className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <span className="text-sm text-blue-900">
              {selectedForCompare.length} selected for comparison
            </span>
            <button
              onClick={() => setShowCompare(true)}
              disabled={selectedForCompare.length < 2}
              className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              Compare
            </button>
            <button
              onClick={() => setSelectedForCompare([])}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      <p className="text-sm text-slate-500 mb-3">
        {filteredItems.length} of {items.length} items
      </p>

      {/* Items */}
      <div className="space-y-3">
        {filteredItems.map((item) => {
          const cfg = sourceConfig[item.source];
          const Icon = cfg.icon;
          const relCfg = relevanceConfig[item.relevance];
          const isCompareSelected = selectedForCompare.includes(item.id);
          return (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-sm transition-all"
            >
              <div
                className="flex items-start justify-between mb-2 cursor-pointer"
                onClick={() => setViewingItem(item)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${cfg.badge}`}>
                      <Icon className="w-3 h-3" />
                      {cfg.label}
                    </span>
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${relCfg.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${relCfg.dot}`} />
                      {relCfg.label}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-800 leading-tight">{item.title}</h3>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                  <button
                    onClick={() => toggleCompare(item.id)}
                    className={`p-1.5 rounded-lg transition-colors ${
                      isCompareSelected ? 'text-blue-600 bg-blue-50' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                    }`}
                    title="Select for comparison"
                  >
                    {isCompareSelected ? <Check className="w-4 h-4" /> : <GitCompare className="w-4 h-4" />}
                  </button>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 text-slate-400 hover:text-slate-600"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    onClick={() => setEditingItem(item)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
                    title="Edit tags, relevance, notes"
                  >
                    <FileText className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleRemove(item)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                    title="Remove from library"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div
                className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mb-2 cursor-pointer"
                onClick={() => setViewingItem(item)}
              >
                {item.authors.length > 0 && (
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {item.authors.slice(0, 3).join(', ')}
                    {item.authors.length > 3 && ` +${item.authors.length - 3} more`}
                  </span>
                )}
                {item.publish_date && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(item.publish_date)}
                  </span>
                )}
              </div>
              {item.abstract && (
                <p
                  className="text-sm text-slate-500 line-clamp-2 mb-2 cursor-pointer hover:text-slate-700 transition-colors"
                  onClick={() => setViewingItem(item)}
                >
                  {item.abstract}
                </p>
              )}
              <button
                onClick={() => setViewingItem(item)}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-0.5 mb-2"
              >
                View full details
                <ChevronRight className="w-3 h-3" />
              </button>
              {item.tags.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.tags.map((tag) => (
                    <span key={tag} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs font-medium">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
              {item.notes && (
                <div className="mt-2 p-2 bg-amber-50 border border-amber-100 rounded-lg">
                  <p className="text-xs text-amber-800 italic">{item.notes}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Detail modal */}
      {viewingItem && (
        <ItemDetailModal item={viewingItem} onClose={() => setViewingItem(null)} />
      )}

      {/* Edit modal */}
      {editingItem && (
        <EditItemModal
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onSave={async (updates) => {
            await onUpdate(editingItem.id, updates);
            setEditingItem(null);
            showToast('Item updated', 'success');
          }}
        />
      )}

      {/* Compare modal */}
      {showCompare && compareItems.length >= 2 && (
        <CompareModal items={compareItems} onClose={() => setShowCompare(false)} />
      )}
    </div>
  );
}

function EditItemModal({
  item,
  onClose,
  onSave,
}: {
  item: ProjectItem;
  onClose: () => void;
  onSave: (updates: { tags?: string[]; relevance?: Relevance; notes?: string }) => Promise<void>;
}) {
  const [tags, setTags] = useState<string[]>(item.tags);
  const [tagInput, setTagInput] = useState('');
  const [relevance, setRelevance] = useState<Relevance>(item.relevance);
  const [notes, setNotes] = useState(item.notes);

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center px-4" onClick={onClose}>
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-slate-200 p-6 scale-in max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Edit Item</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-slate-500 mb-4 line-clamp-2">{item.title}</p>

        {/* Relevance */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-700 mb-2">Relevance</label>
          <div className="flex gap-2">
            {(['high', 'medium', 'low', 'unrated'] as Relevance[]).map((r) => {
              const cfg = relevanceConfig[r];
              return (
                <button
                  key={r}
                  onClick={() => setRelevance(r)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    relevance === r ? cfg.color : 'bg-slate-50 text-slate-400 hover:bg-slate-100'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tags */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-700 mb-2">Tags</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium"
              >
                {tag}
                <button
                  onClick={() => setTags(tags.filter((t) => t !== tag))}
                  className="text-blue-400 hover:text-blue-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && tagInput.trim()) {
                e.preventDefault();
                if (!tags.includes(tagInput.trim())) {
                  setTags([...tags, tagInput.trim()]);
                }
                setTagInput('');
              }
            }}
            placeholder="Type a tag and press Enter"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Notes */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-700 mb-2">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="Add your notes about this item..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave({ tags, relevance, notes })}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

function CompareModal({ items, onClose }: { items: ProjectItem[]; onClose: () => void }) {
  const fields = [
    { key: 'source', label: 'Source' },
    { key: 'external_id', label: 'ID' },
    { key: 'authors', label: 'Authors' },
    { key: 'publish_date', label: 'Date' },
    { key: 'relevance', label: 'Relevance' },
    { key: 'tags', label: 'Tags' },
    { key: 'doi', label: 'DOI' },
    { key: 'abstract', label: 'Abstract' },
  ] as const;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center px-4" onClick={onClose}>
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full max-w-5xl bg-white rounded-xl shadow-2xl border border-slate-200 p-6 scale-in max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-blue-600" />
            Comparing {items.length} Items
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 pr-4 text-xs font-semibold text-slate-400 uppercase">Field</th>
                {items.map((item) => (
                  <th key={item.id} className="text-left py-2 px-4 min-w-[200px]">
                    <p className="font-semibold text-slate-800 text-sm line-clamp-2">{item.title}</p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fields.map((field) => (
                <tr key={field.key} className="border-b border-slate-100">
                  <td className="py-3 pr-4 text-xs font-semibold text-slate-400 uppercase align-top whitespace-nowrap">{field.label}</td>
                  {items.map((item) => {
                    const value = item[field.key as keyof ProjectItem];
                    let display: string;
                    if (Array.isArray(value)) {
                      display = value.join(', ') || '—';
                    } else if (field.key === 'abstract') {
                      display = value ? (value as string) : '—';
                    } else {
                      display = (value as string) || '—';
                    }
                    return (
                      <td
                        key={item.id}
                        className={`py-3 px-4 text-slate-600 align-top ${
                          field.key === 'abstract' ? 'whitespace-pre-wrap leading-relaxed' : ''
                        }`}
                      >
                        {display}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ItemDetailModal({ item, onClose }: { item: ProjectItem; onClose: () => void }) {
  const cfg = sourceConfig[item.source];
  const Icon = cfg.icon;
  const relCfg = relevanceConfig[item.relevance];

  const metadataEntries = Object.entries(item.metadata || {});

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center px-4" onClick={onClose}>
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-slate-200 scale-in max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 flex items-start justify-between z-10">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${cfg.badge}`}>
                <Icon className="w-3 h-3" />
                {cfg.label}
              </span>
              <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${relCfg.color}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${relCfg.dot}`} />
                {relCfg.label}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 leading-tight pr-4">{item.title}</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 flex-shrink-0 ml-2 mt-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {item.authors.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Authors
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">{item.authors.join(', ')}</p>
            </div>
          )}

          {item.abstract && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                Abstract
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{item.abstract}</p>
            </div>
          )}

          {item.keywords.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                Keywords
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {item.keywords.map((kw, i) => (
                  <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs font-medium">
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase mb-3">Details</h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              <DetailRow icon={<Hash className="w-3.5 h-3.5" />} label="ID" value={item.external_id} mono />
              {item.doi && <DetailRow icon={<Hash className="w-3.5 h-3.5" />} label="DOI" value={item.doi} mono />}
              {item.publish_date && (
                <DetailRow icon={<Calendar className="w-3.5 h-3.5" />} label="Published" value={formatDate(item.publish_date)} />
              )}
              <DetailRow icon={<Globe className="w-3.5 h-3.5" />} label="Source" value={cfg.label} />
              {item.url && (
                <div className="col-span-2">
                  <dt className="text-xs text-slate-400 mb-1 flex items-center gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5" />
                    Link
                  </dt>
                  <dd>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-blue-600 hover:text-blue-700 hover:underline break-all"
                    >
                      {item.url}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {item.tags.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5" />
                Tags
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <span key={tag} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {item.notes && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                Notes
              </h3>
              <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg">
                <p className="text-sm text-amber-800 italic whitespace-pre-wrap">{item.notes}</p>
              </div>
            </div>
          )}

          {metadataEntries.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-400 uppercase mb-3">Additional Metadata</h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                {metadataEntries.map(([key, value]) => (
                  <div key={key}>
                    <dt className="text-xs text-slate-400 mb-0.5 capitalize">{key.replace(/_/g, ' ')}</dt>
                    <dd className="text-sm text-slate-700">
                      {Array.isArray(value)
                        ? value.join(', ')
                        : typeof value === 'object' && value !== null
                          ? JSON.stringify(value)
                          : String(value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
  mono,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs text-slate-400 mb-0.5 flex items-center gap-1.5">
        {icon}
        {label}
      </dt>
      <dd className={`text-sm text-slate-700 ${mono ? 'font-mono' : ''}`}>{value}</dd>
    </div>
  );
}
