import { useState } from 'react';
import {
  Search,
  Trash2,
  Play,
  Calendar,
  BookOpen,
  Beaker,
  Activity,
  Dna,
  Plus,
  X,
  RotateCw,
} from 'lucide-react';
import type { SearchSet, SearchSource } from '@/types';
import { formatDate } from '@/lib/format';
import { useToast } from '@/components/Toast';

interface Props {
  searchSets: SearchSet[];
  isLoading: boolean;
  onRunSearch: (query: string, source: SearchSource) => void;
  onDelete: (id: string) => void;
  onRerun: (searchSet: SearchSet) => void;
  onCreateNew: () => void;
}

const sourceConfig: Record<SearchSource, { label: string; icon: typeof BookOpen; badge: string }> = {
  pubmed: { label: 'PubMed', icon: BookOpen, badge: 'bg-blue-100 text-blue-700' },
  drug: { label: 'Drugs@FDA', icon: Beaker, badge: 'bg-emerald-100 text-emerald-700' },
  clinicaltrials: { label: 'ClinicalTrials', icon: Activity, badge: 'bg-purple-100 text-purple-700' },
  uniprot: { label: 'UniProt', icon: Dna, badge: 'bg-teal-100 text-teal-700' },
};

export function SearchSetsPanel({ searchSets, isLoading, onRunSearch, onDelete, onRerun, onCreateNew }: Props) {
  const { showToast } = useToast();

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-500 text-sm">Loading search sets...</p>
      </div>
    );
  }

  if (searchSets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
          <Search className="w-8 h-8 text-slate-300" />
        </div>
        <h2 className="text-lg font-semibold text-slate-700 mb-1">No saved searches</h2>
        <p className="text-sm text-slate-400 max-w-sm mb-6">
          Run a search from the Search tab, then save it as a set. You can re-run saved searches anytime to get the latest results.
        </p>
        <button
          onClick={onCreateNew}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm"
        >
          <Plus className="w-4 h-4" />
          Go to Search
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-500">{searchSets.length} saved search{searchSets.length !== 1 ? 'es' : ''}</p>
        <button
          onClick={onCreateNew}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          New search
        </button>
      </div>
      <div className="space-y-3">
        {searchSets.map((set) => {
          const cfg = sourceConfig[set.source];
          const Icon = cfg.icon;
          return (
            <div key={set.id} className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-sm transition-all">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${cfg.badge}`}>
                      <Icon className="w-3 h-3" />
                      {cfg.label}
                    </span>
                    <span className="text-xs text-slate-400">
                      {set.result_count.toLocaleString()} results
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-800 text-sm mb-1">{set.name}</h3>
                  <p className="text-sm text-slate-500 font-mono bg-slate-50 px-2 py-1 rounded inline-block">
                    {set.query}
                  </p>
                  <div className="flex items-center gap-3 mt-2 text-xs text-slate-400">
                    {set.last_run_at && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Last run {formatDate(set.last_run_at)}
                      </span>
                    )}
                    <span>Created {formatDate(set.created_at)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0 ml-4">
                  <button
                    onClick={() => onRunSearch(set.query, set.source)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                    title="Run this search"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Run
                  </button>
                  <button
                    onClick={() => {
                      onRerun(set);
                      showToast(`Re-running "${set.name}"...`, 'info');
                    }}
                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
                    title="Re-run and update result count"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onDelete(set.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                    title="Delete search set"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
