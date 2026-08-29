import { useState, useMemo } from 'react';
import {
  Search,
  AlertCircle,
  Loader2,
  BookOpen,
  Beaker,
  Activity,
  Dna,
  Star,
  Plus,
  Check,
  ExternalLink,
  Users,
  Calendar,
  Building,
  FileText,
  X,
} from 'lucide-react';
import type {
  PubMedArticle,
  DrugFDAResult,
  ClinicalTrialResult,
  UniProtEntry,
  SearchSource,
  ProjectItem,
} from '@/types';
import { useProjectItems, buildItemFromArticle, buildItemFromDrug, buildItemFromTrial, buildItemFromUniProt } from '@/hooks/useProjectItems';
import { useActivity } from '@/hooks/useActivity';
import { useToast } from '@/components/Toast';
import { Pagination } from '@/components/Pagination';

interface Props {
  projectId: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  searchSource: SearchSource;
  setSearchSource: (s: SearchSource) => void;
  onSearch: (query: string, source: SearchSource) => void;
  articles: PubMedArticle[];
  drugs: DrugFDAResult[];
  trials: ClinicalTrialResult[];
  uniprotEntries: UniProtEntry[];
  isLoading: boolean;
  error: string | null;
  totalResults: number;
  currentPage: number;
  totalPages: number;
  resultsPerPage: number;
  sortBy: string;
  onSortChange: (s: string) => void;
  onResultsPerPageChange: (n: number) => void;
  onPageChange: (p: number) => void;
  isPageDisabled?: (page: number) => boolean;
  onArticleSelect: (a: PubMedArticle) => void;
  onDrugSelect: (d: DrugFDAResult) => void;
  onTrialSelect: (t: ClinicalTrialResult) => void;
  onUniprotSelect: (e: UniProtEntry) => void;
  selectedArticle: PubMedArticle | null;
  selectedDrug: DrugFDAResult | null;
  selectedTrial: ClinicalTrialResult | null;
  selectedUniprotEntry: UniProtEntry | null;
  onSaveSearchSet: (name: string) => void;
}

const sourceConfig: Record<SearchSource, { label: string; icon: typeof BookOpen; color: string; bg: string; badge: string }> = {
  pubmed: { label: 'PubMed', icon: BookOpen, color: 'text-blue-600', bg: 'bg-blue-50', badge: 'bg-blue-100 text-blue-700' },
  drug: { label: 'Drugs@FDA', icon: Beaker, color: 'text-emerald-600', bg: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700' },
  clinicaltrials: { label: 'ClinicalTrials', icon: Activity, color: 'text-purple-600', bg: 'bg-purple-50', badge: 'bg-purple-100 text-purple-700' },
  uniprot: { label: 'UniProt', icon: Dna, color: 'text-teal-600', bg: 'bg-teal-50', badge: 'bg-teal-100 text-teal-700' },
};

export function SearchResultsPanel(props: Props) {
  const { items, isSaved, addItem, removeItem } = useProjectItems(props.projectId);
  const { logActivity } = useActivity(props.projectId);
  const { showToast } = useToast();
  const [saveSetName, setSaveSetName] = useState('');
  const [showSaveSearchBar, setShowSaveSearchBar] = useState(false);

  const handleSaveItem = async (
    source: SearchSource,
    externalId: string,
    buildItem: () => Omit<ProjectItem, 'id' | 'created_at'>,
    title: string
  ) => {
    if (isSaved(source, externalId)) {
      const existing = items.find((i) => i.source === source && i.external_id === externalId);
      if (existing) {
        await removeItem(existing.id);
        showToast('Removed from library', 'success');
      }
      return;
    }
    const item = buildItem();
    await addItem(item);
    await logActivity('item_saved', `Saved "${title}" to library`, { source, external_id: externalId });
    showToast(`Added "${title.slice(0, 50)}" to library`, 'success');
  };

  const savedCount = useMemo(() => {
    return items.length;
  }, [items]);

  return (
    <div>
      {/* Search bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            props.onSearch(props.searchQuery, props.searchSource);
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <select
              value={props.searchSource}
              onChange={(e) => props.setSearchSource(e.target.value as SearchSource)}
              className="px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="pubmed">PubMed</option>
              <option value="drug">Drugs@FDA</option>
              <option value="clinicaltrials">ClinicalTrials.gov</option>
              <option value="uniprot">UniProt</option>
            </select>
            <div className="flex-1 relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={props.searchQuery}
                onChange={(e) => props.setSearchQuery(e.target.value)}
                placeholder={getPlaceholder(props.searchSource)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={props.isLoading}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Search
            </button>
          </div>
        </form>

        {/* Save as search set */}
        {props.totalResults > 0 && !props.isLoading && (
          <div className="mt-3">
            {!showSaveSearchBar ? (
              <button
                onClick={() => setShowSaveSearchBar(true)}
                className="text-xs font-medium text-slate-500 hover:text-slate-700 flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Save this search as a set
              </button>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <input
                  type="text"
                  value={saveSetName}
                  onChange={(e) => setSaveSetName(e.target.value)}
                  placeholder="Search set name (e.g. 'Key PubMed results')"
                  autoFocus
                  className="flex-1 px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => {
                    if (saveSetName.trim()) {
                      props.onSaveSearchSet(saveSetName.trim());
                      setSaveSetName('');
                      setShowSaveSearchBar(false);
                    }
                  }}
                  disabled={!saveSetName.trim()}
                  className="px-3 py-1.5 bg-slate-700 text-white rounded-lg text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setShowSaveSearchBar(false);
                    setSaveSetName('');
                  }}
                  className="px-2 py-1.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Error */}
      {props.error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700">{props.error}</p>
        </div>
      )}

      {/* Results header */}
      {props.totalResults > 0 && !props.isLoading && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between flex-wrap gap-2 mb-4">
          <p className="text-sm text-slate-600">
            Showing{' '}
            <span className="font-semibold">
              {Math.min((props.currentPage - 1) * props.resultsPerPage + 1, props.totalResults)} -{' '}
              {Math.min(props.currentPage * props.resultsPerPage, props.totalResults)}
            </span>{' '}
            of <span className="font-semibold">{props.totalResults.toLocaleString()}</span> results
            {savedCount > 0 && <span className="text-slate-400"> · {savedCount} in library</span>}
          </p>
          <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
            {props.searchSource === 'pubmed' && (
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-slate-600">Sort:</label>
                <select
                  value={props.sortBy}
                  onChange={(e) => props.onSortChange(e.target.value)}
                  className="text-sm border border-slate-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="pubdate">Newest</option>
                  <option value="relevance">Relevance</option>
                </select>
              </div>
            )}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-600 hidden sm:inline">Per page:</label>
              <select
                value={props.resultsPerPage}
                onChange={(e) => props.onResultsPerPageChange(parseInt(e.target.value, 10))}
                className="text-sm border border-slate-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {props.isLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-4" />
          <p className="text-slate-500 text-sm">Searching...</p>
        </div>
      ) : props.totalResults === 0 && props.searchQuery && !props.error ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <BookOpen className="w-12 h-12 text-slate-300 mb-4" />
          <p className="text-slate-500 text-lg font-medium">No results found</p>
          <p className="text-slate-400 text-sm mt-1">Try a different search term or source.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {props.searchSource === 'pubmed' &&
            props.articles.map((article) => {
              const saved = isSaved('pubmed', article.pmid);
              const isSelected = props.selectedArticle?.pmid === article.pmid;
              return (
                <div
                  key={article.pmid}
                  onClick={() => props.onArticleSelect(article)}
                  className={`bg-white border rounded-xl p-4 cursor-pointer transition-all ${
                    isSelected ? 'border-blue-500 ring-1 ring-blue-200' : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-slate-800 leading-tight flex-1 pr-4">{article.title}</h3>
                    <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                      <SourceBadge source="pubmed" />
                      <SaveButton
                        saved={saved}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSaveItem('pubmed', article.pmid, () => buildItemFromArticle(props.projectId, article), article.title);
                        }}
                      />
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="p-1.5 text-slate-400 hover:text-slate-600"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {article.authors.slice(0, 2).join(', ')}
                      {article.authors.length > 2 && ' et al.'}
                    </span>
                    <span className="flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      {article.journal}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {article.publishDate}
                    </span>
                  </div>
                </div>
              );
            })}

          {props.searchSource === 'drug' &&
            props.drugs.map((drug, i) => {
              const saved = isSaved('drug', drug.application_number);
              const isSelected = props.selectedDrug?.application_number === drug.application_number;
              return (
                <div
                  key={drug.application_number + '-' + i}
                  onClick={() => props.onDrugSelect(drug)}
                  className={`bg-white border rounded-xl p-4 cursor-pointer transition-all ${
                    isSelected ? 'border-blue-500 ring-1 ring-blue-200' : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-slate-800 leading-tight flex-1 pr-4">
                      {drug.openfda?.brand_name?.[0] || drug.openfda?.generic_name?.[0] || 'Unknown Drug'}
                    </h3>
                    <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                      <SourceBadge source="drug" />
                      <SaveButton
                        saved={saved}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSaveItem('drug', drug.application_number, () => buildItemFromDrug(props.projectId, drug), drug.openfda?.brand_name?.[0] || drug.application_number);
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Building className="w-3.5 h-3.5" />
                      {drug.sponsor_name}
                    </span>
                    <span className="flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" />
                      {drug.application_number}
                    </span>
                  </div>
                </div>
              );
            })}

          {props.searchSource === 'clinicaltrials' &&
            props.trials.map((trial) => {
              const nctId = trial.protocolSection.identificationModule.nctId;
              const saved = isSaved('clinicaltrials', nctId);
              const isSelected = props.selectedTrial?.protocolSection.identificationModule.nctId === nctId;
              return (
                <div
                  key={nctId}
                  onClick={() => props.onTrialSelect(trial)}
                  className={`bg-white border rounded-xl p-4 cursor-pointer transition-all ${
                    isSelected ? 'border-blue-500 ring-1 ring-blue-200' : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-slate-800 leading-tight flex-1 pr-4">
                      {trial.protocolSection.identificationModule.briefTitle}
                    </h3>
                    <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                      <SourceBadge source="clinicaltrials" />
                      <SaveButton
                        saved={saved}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSaveItem('clinicaltrials', nctId, () => buildItemFromTrial(props.projectId, trial), trial.protocolSection.identificationModule.briefTitle);
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="font-mono bg-slate-100 px-2 py-0.5 rounded">{nctId}</span>
                    <span className="flex items-center gap-1">
                      <Building className="w-3.5 h-3.5" />
                      {trial.protocolSection.sponsorCollaboratorsModule?.leadSponsor.name}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {trial.protocolSection.statusModule.overallStatus}
                    </span>
                  </div>
                </div>
              );
            })}

          {props.searchSource === 'uniprot' &&
            props.uniprotEntries.map((entry) => {
              const saved = isSaved('uniprot', entry.primaryAccession);
              const isSelected = props.selectedUniprotEntry?.primaryAccession === entry.primaryAccession;
              return (
                <div
                  key={entry.primaryAccession}
                  onClick={() => props.onUniprotSelect(entry)}
                  className={`bg-white border rounded-xl p-4 cursor-pointer transition-all ${
                    isSelected ? 'border-blue-500 ring-1 ring-blue-200' : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-slate-800 leading-tight flex-1 pr-4">
                      {entry.proteinDescription?.recommendedName?.fullName?.value || entry.uniProtkbId}
                    </h3>
                    <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                      <SourceBadge source="uniprot" />
                      <SaveButton
                        saved={saved}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSaveItem('uniprot', entry.primaryAccession, () => buildItemFromUniProt(props.projectId, entry), entry.proteinDescription?.recommendedName?.fullName?.value || entry.uniProtkbId);
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="font-mono bg-slate-100 px-2 py-0.5 rounded">{entry.primaryAccession}</span>
                    {entry.genes?.[0]?.geneName?.value && (
                      <span className="flex items-center gap-1">
                        <Dna className="w-3.5 h-3.5" />
                        <span className="italic">{entry.genes[0].geneName.value}</span>
                      </span>
                    )}
                    <span>{entry.organism?.scientificName}</span>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Pagination */}
      {!props.isLoading && props.totalPages > 1 && (
        <Pagination
          currentPage={props.currentPage}
          totalPages={props.totalPages}
          onPageChange={props.onPageChange}
          isPageDisabled={props.isPageDisabled}
        />
      )}
    </div>
  );
}

function SourceBadge({ source }: { source: SearchSource }) {
  const cfg = sourceConfig[source];
  const Icon = cfg.icon;
  return (
    <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${cfg.badge}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

function SaveButton({ saved, onClick }: { saved: boolean; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      onClick={onClick}
      className={`p-1.5 rounded-lg transition-colors ${saved ? 'text-blue-600 hover:bg-blue-50' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'}`}
      title={saved ? 'In library - click to remove' : 'Save to library'}
    >
      {saved ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
    </button>
  );
}

function getPlaceholder(source: SearchSource): string {
  switch (source) {
    case 'pubmed': return 'Search for articles, authors, keywords...';
    case 'drug': return 'Search for brand name, generic name, sponsor...';
    case 'clinicaltrials': return 'Search for conditions, interventions, NCT numbers...';
    case 'uniprot': return 'Search for protein, gene name, organism...';
  }
}
