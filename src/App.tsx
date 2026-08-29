import { useState, useCallback, useEffect, useMemo } from 'react';
import {
  Search,
  AlertCircle,
  Loader2,
  BookOpen,
  Star,
  Folder,
  FolderOpen,
  ChevronLeft,
  Activity as ActivityIcon,
  Library,
  Settings,
  Plus,
  Command,
  X,
  ExternalLink,
  FileText,
  Quote,
  ChevronDown,
  Users,
  Calendar,
  Beaker,
  Dna,
  TestTube,
  Building,
  Archive,
  FlaskConical,
  ClipboardList,
  ClipboardEdit,
  Route,
  Sparkles,
} from 'lucide-react';
import type {
  PubMedArticle,
  DrugFDAResult,
  ClinicalTrialResult,
  UniProtEntry,
  SearchSource,
  Project,
  SearchSet,
  ActivityEvent,
  ProjectItem,
  Relevance,
} from '@/types';
import {
  searchPubMed,
  searchDrugsFda,
  searchClinicalTrials,
  searchUniProt,
} from '@/lib/search';
import { useSavedArticles } from '@/hooks/useSavedArticles';
import { useProjects } from '@/hooks/useProjects';
import { useSearchSets } from '@/hooks/useSearchSets';
import { useProjectItems } from '@/hooks/useProjectItems';
import { useActivity } from '@/hooks/useActivity';
import { ToastProvider, useToast } from '@/components/Toast';
import { ProjectListView, ProjectFormModal, ConfirmDialog } from '@/components/ProjectListView';
import { SearchResultsPanel } from '@/components/SearchResultsPanel';
import { SearchSetsPanel } from '@/components/SearchSetsPanel';
import { LibraryPanel } from '@/components/LibraryPanel';
import { ActivityLog } from '@/components/ActivityLog';
import { CommandPalette, buildCommandActions, CommandPaletteTrigger } from '@/components/CommandPalette';
import { Pagination } from '@/components/Pagination';
import { PubMedCard } from '@/components/PubMedComponents';
import { AIPanel } from '@/components/AIPanel';
import { SearchDetailPanel } from '@/components/SearchDetailPanel';
import { useSearchDetail } from '@/hooks/useSearchDetail';
import { formatDate, formatLongDate, getLatestSubmissionDate, truncate } from '@/lib/format';

type View = 'projects' | 'workspace' | 'saved';
type Tab = 'overview' | 'search' | 'searchsets' | 'library' | 'activity' | 'ai' | 'settings';

function AppContent() {
  const { showToast } = useToast();
  const { savedArticles, savedPmids, toggleSave } = useSavedArticles();
  const { projects, isLoading: projectsLoading, createProject, updateProject, deleteProject } = useProjects();

  const [view, setView] = useState<View>('projects');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [commandOpen, setCommandOpen] = useState(false);

  // Project form modal
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSource, setSearchSource] = useState<SearchSource>('pubmed');
  const [articles, setArticles] = useState<PubMedArticle[]>([]);
  const [drugs, setDrugs] = useState<DrugFDAResult[]>([]);
  const [trials, setTrials] = useState<ClinicalTrialResult[]>([]);
  const [uniprotEntries, setUniprotEntries] = useState<UniProtEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [resultsPerPage, setResultsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState('pubdate');
  const [trialPageTokens, setTrialPageTokens] = useState<Record<number, string>>({ 1: '' });

  const activeProject = useMemo(() => projects.find((p) => p.id === activeProjectId) || null, [projects, activeProjectId]);

  const { searchSets, isLoading: setsLoading, createSearchSet, deleteSearchSet, updateSearchSet } = useSearchSets(activeProjectId);
  const { items: projectItems, isLoading: itemsLoading, isSaved, addItem, removeItem, updateItem } = useProjectItems(activeProjectId);
  const { events: activityEvents, isLoading: activityLoading, logActivity } = useActivity(activeProjectId);
  const {
    selectedArticle,
    selectedDrug,
    selectedTrial,
    selectedUniprotEntry,
    isDetailLoading,
    anySelection,
    handleArticleSelect,
    handleDrugSelect,
    handleTrialSelect,
    handleUniprotSelect,
    handleCloseDetail,
    handleToggleSave,
  } = useSearchDetail(toggleSave);

  // Keyboard shortcut for command palette
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleOpenProject = useCallback((id: string) => {
    setActiveProjectId(id);
    setView('workspace');
    setActiveTab('overview');
    setSearchQuery('');
    setArticles([]);
    setDrugs([]);
    setTrials([]);
    setUniprotEntries([]);
    setTotalResults(0);
    setError(null);
    handleCloseDetail();
  }, []);

  const handleNewProject = useCallback(() => {
    setEditingProject(null);
    setShowProjectModal(true);
  }, []);

  const handleSaveProject = useCallback(
    async (name: string, description: string) => {
      if (editingProject) {
        await updateProject(editingProject.id, { name, description });
        showToast('Project updated', 'success');
      } else {
        const project = await createProject(name, description);
        if (project) {
          showToast('Project created', 'success');
          handleOpenProject(project.id);
          // Log activity
          if (activeProjectId === project.id) {
            logActivity('project_created', `Created project "${name}"`);
          }
        }
      }
      setShowProjectModal(false);
      setEditingProject(null);
    },
    [editingProject, updateProject, createProject, showToast, handleOpenProject, logActivity, activeProjectId]
  );

  const handleEditProject = useCallback((project: Project) => {
    setEditingProject(project);
    setShowProjectModal(true);
  }, []);

  const handleDeleteProject = useCallback(
    async (project: Project) => {
      const success = await deleteProject(project.id);
      if (success) {
        showToast(`Deleted project "${project.name}"`, 'success');
        if (activeProjectId === project.id) {
          setView('projects');
          setActiveProjectId(null);
        }
      } else {
        showToast('Failed to delete project', 'error');
      }
    },
    [deleteProject, showToast, activeProjectId]
  );

  const totalPages = Math.ceil(totalResults / resultsPerPage);

  const clearAllResults = useCallback(() => {
    setArticles([]);
    setDrugs([]);
    setTrials([]);
    setUniprotEntries([]);
    setTotalResults(0);
    setError(null);
    setCurrentPage(1);
  }, []);

  const doSearch = useCallback(
    async (query: string, source: SearchSource, page = 1) => {
      if (!query.trim()) {
        clearAllResults();
        return;
      }
      setIsLoading(true);
      setError(null);
      if (page === 1) clearAllResults();

      try {
        if (source === 'pubmed') {
          const { articles, total } = await searchPubMed(query, page, resultsPerPage, sortBy);
          setArticles(articles);
          setTotalResults(total);
          setCurrentPage(page);
        } else if (source === 'drug') {
          const { drugs, total } = await searchDrugsFda(query, page, resultsPerPage);
          setDrugs(drugs);
          setTotalResults(total);
          setCurrentPage(page);
        } else if (source === 'clinicaltrials') {
          if (page === 1) setTrialPageTokens({ 1: '' });
          const token = page > 1 ? trialPageTokens[page] : undefined;
          if (page > 1 && !token) return;
          const { trials, total, nextPageToken } = await searchClinicalTrials(query, page, resultsPerPage, token);
          setTrials(trials);
          setTotalResults(total);
          setCurrentPage(page);
          if (nextPageToken) {
            setTrialPageTokens((prev) => ({ ...prev, [page + 1]: nextPageToken }));
          }
        } else if (source === 'uniprot') {
          const { entries, total } = await searchUniProt(query, page, resultsPerPage);
          setUniprotEntries(entries);
          setTotalResults(total);
          setCurrentPage(page);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Search failed. Please try again.');
        console.error('Search error:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [resultsPerPage, sortBy, clearAllResults, trialPageTokens]
  );

  const handleSearch = useCallback(
    (query: string, source: SearchSource) => {
      setSearchQuery(query);
      setSearchSource(source);
      doSearch(query, source, 1);
      if (activeProjectId) {
        logActivity('search_run', `Searched ${source} for "${query}"`, { query, source });
      }
    },
    [doSearch, activeProjectId, logActivity]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      if (newPage < 1 || newPage > totalPages) return;
      doSearch(searchQuery, searchSource, newPage);
    },
    [doSearch, searchQuery, searchSource, totalPages]
  );

  const handleSaveSearchSet = useCallback(
    async (name: string) => {
      if (!activeProjectId) return;
      await createSearchSet(name, searchSource, searchQuery, { sortBy, resultsPerPage }, totalResults);
      await logActivity('search_set_saved', `Saved search set "${name}"`, { query: searchQuery, source: searchSource });
      showToast('Search set saved', 'success');
    },
    [activeProjectId, createSearchSet, logActivity, searchSource, searchQuery, sortBy, resultsPerPage, totalResults, showToast]
  );

  const handleRerunSearchSet = useCallback(
    async (searchSet: SearchSet) => {
      setSearchQuery(searchSet.query);
      setSearchSource(searchSet.source);
      setActiveTab('search');
      await doSearch(searchSet.query, searchSet.source, 1);
      await logActivity('search_run', `Re-ran search "${searchSet.name}"`, { query: searchSet.query });
    },
    [doSearch, logActivity]
  );

  const handleDeleteSearchSet = useCallback(
    async (id: string) => {
      await deleteSearchSet(id);
      showToast('Search set deleted', 'success');
    },
    [deleteSearchSet, showToast]
  );

  const handleRemoveItem = useCallback(
    async (id: string) => {
      await removeItem(id);
      if (activeProjectId) await logActivity('item_removed', 'Removed item from library', { item_id: id });
    },
    [removeItem, activeProjectId, logActivity]
  );

  const handleUpdateItem = useCallback(
    async (id: string, updates: { tags?: string[]; relevance?: Relevance; notes?: string }): Promise<boolean> => {
      await updateItem(id, updates);
      if (activeProjectId) await logActivity('item_updated', 'Updated library item', { item_id: id, ...updates });
      return true;
    },
    [updateItem, activeProjectId, logActivity]
  );

  const commandActions = useMemo(
    () => buildCommandActions(projects, handleNewProject, handleOpenProject, () => setView('saved')),
    [projects, handleNewProject, handleOpenProject]
  );

  // ---- Saved articles view ----
  if (view === 'saved') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Header
          title="Saved Articles"
          onBack={() => setView('projects')}
          onCommand={() => setCommandOpen(true)}
        />
        <div className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
          {savedArticles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Star className="w-12 h-12 text-slate-300 mb-4" />
              <p className="text-slate-500 text-lg font-medium">No saved articles yet</p>
              <p className="text-slate-400 text-sm mt-1">Star articles from PubMed searches to save them for later.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedArticles.map((article) => (
                <PubMedCard
                  key={article.pmid}
                  article={article}
                  isSelected={false}
                  onSelect={() => {}}
                  isSaved={savedPmids.has(article.pmid)}
                  onToggleSave={() => handleToggleSave(article)}
                />
              ))}
            </div>
          )}
        </div>
        <CommandPalette isOpen={commandOpen} onClose={() => setCommandOpen(false)} actions={commandActions} />
      </div>
    );
  }

  // ---- Projects list view ----
  if (view === 'projects' || !activeProject) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Header
          title="Pharmacometrics AI Research Workspace"
          onCommand={() => setCommandOpen(true)}
        />
        <ProjectListView
          projects={projects}
          isLoading={projectsLoading}
          onNewProject={handleNewProject}
          onOpenProject={handleOpenProject}
          onEditProject={handleEditProject}
          onDeleteProject={(p) => setDeletingProject(p)}
          onShowSaved={() => setView('saved')}
          savedCount={savedArticles.length}
        />
        <ProjectFormModal
          isOpen={showProjectModal}
          onClose={() => { setShowProjectModal(false); setEditingProject(null); }}
          onSave={handleSaveProject}
          initialName={editingProject?.name}
          initialDescription={editingProject?.description}
          title={editingProject ? 'Edit Project' : 'New Project'}
        />
        <ConfirmDialog
          isOpen={!!deletingProject}
          onClose={() => setDeletingProject(null)}
          onConfirm={() => deletingProject && handleDeleteProject(deletingProject)}
          title="Delete Project?"
          message={`This will permanently delete "${deletingProject?.name}" and all its search sets, saved items, and activity. This cannot be undone.`}
        />
        <CommandPalette isOpen={commandOpen} onClose={() => setCommandOpen(false)} actions={commandActions} />
      </div>
    );
  }

  // ---- Project workspace view ----
  const tabs: { id: Tab; label: string; icon: typeof Search; count?: number }[] = [
    { id: 'ai', label: 'Ask Paul', icon: Sparkles },
    { id: 'overview', label: 'Overview', icon: BookOpen },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'searchsets', label: 'Search Sets', icon: Archive, count: searchSets.length },
    { id: 'library', label: 'Library', icon: Library, count: projectItems.length },
    { id: 'activity', label: 'Activity', icon: ActivityIcon, count: activityEvents.length },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header
        title={activeProject.name}
        onBack={() => { setView('projects'); setActiveProjectId(null); }}
        onCommand={() => setCommandOpen(true)}
      />

      {/* Tab bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto scrollbar-thin">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className={`px-1.5 py-0.5 rounded text-xs font-semibold ${
                    isActive ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className={`flex ${anySelection && activeTab === 'search' ? 'flex-col lg:flex-row gap-4 lg:gap-6' : ''} w-full h-full`}>
            <div className={anySelection && activeTab === 'search' ? 'w-full lg:w-[60%]' : 'w-full'}>
              {activeTab === 'overview' && (
                <OverviewTab
                  project={activeProject}
                  searchSets={searchSets}
                  items={projectItems}
                  events={activityEvents}
                  onGoToTab={(t) => setActiveTab(t)}
                />
              )}

              {activeTab === 'search' && (
                <SearchResultsPanel
                  projectId={activeProject.id}
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  searchSource={searchSource}
                  setSearchSource={setSearchSource}
                  onSearch={handleSearch}
                  articles={articles}
                  drugs={drugs}
                  trials={trials}
                  uniprotEntries={uniprotEntries}
                  isLoading={isLoading}
                  error={error}
                  totalResults={totalResults}
                  currentPage={currentPage}
                  totalPages={totalPages}
                  resultsPerPage={resultsPerPage}
                  sortBy={sortBy}
                  onSortChange={(s) => { setSortBy(s); if (searchQuery.trim()) doSearch(searchQuery, searchSource, 1); }}
                  onResultsPerPageChange={(n) => { setResultsPerPage(n); if (searchQuery.trim()) doSearch(searchQuery, searchSource, 1); }}
                  onPageChange={handlePageChange}
                  isPageDisabled={searchSource === 'clinicaltrials' ? (page) => page > 1 && !trialPageTokens[page] : undefined}
                  onArticleSelect={handleArticleSelect}
                  onDrugSelect={handleDrugSelect}
                  onTrialSelect={handleTrialSelect}
                  onUniprotSelect={handleUniprotSelect}
                  selectedArticle={selectedArticle}
                  selectedDrug={selectedDrug}
                  selectedTrial={selectedTrial}
                  selectedUniprotEntry={selectedUniprotEntry}
                  onSaveSearchSet={handleSaveSearchSet}
                />
              )}

              {activeTab === 'searchsets' && (
                <SearchSetsPanel
                  searchSets={searchSets}
                  isLoading={setsLoading}
                  onRunSearch={(q, s) => { setSearchQuery(q); setSearchSource(s); setActiveTab('search'); doSearch(q, s, 1); }}
                  onDelete={handleDeleteSearchSet}
                  onRerun={handleRerunSearchSet}
                  onCreateNew={() => setActiveTab('search')}
                />
              )}

              {activeTab === 'library' && (
                <LibraryPanel
                  projectId={activeProject.id}
                  items={projectItems}
                  isLoading={itemsLoading}
                  onRemove={handleRemoveItem}
                  onUpdate={handleUpdateItem}
                />
              )}

              {activeTab === 'activity' && (
                <ActivityLog events={activityEvents} isLoading={activityLoading} />
              )}

              {activeTab === 'ai' && (
                <AIPanel projectId={activeProject.id} items={projectItems} />
              )}

              {activeTab === 'settings' && (
                <SettingsTab
                  project={activeProject}
                  onUpdate={(name, desc) => updateProject(activeProject.id, { name, description: desc })}
                  onDelete={() => setDeletingProject(activeProject)}
                />
              )}
            </div>

            {anySelection && activeTab === 'search' && (
              <SearchDetailPanel
                selectedArticle={selectedArticle}
                selectedDrug={selectedDrug}
                selectedTrial={selectedTrial}
                selectedUniprotEntry={selectedUniprotEntry}
                isDetailLoading={isDetailLoading}
                isArticleSaved={selectedArticle ? savedPmids.has(selectedArticle.pmid) : false}
                onClose={handleCloseDetail}
                onToggleSave={handleToggleSave}
              />
            )}
          </div>
        </div>
      </div>

      <ProjectFormModal
        isOpen={showProjectModal}
        onClose={() => { setShowProjectModal(false); setEditingProject(null); }}
        onSave={handleSaveProject}
        initialName={editingProject?.name}
        initialDescription={editingProject?.description}
        title={editingProject ? 'Edit Project' : 'New Project'}
      />
      <ConfirmDialog
        isOpen={!!deletingProject}
        onClose={() => setDeletingProject(null)}
        onConfirm={() => deletingProject && handleDeleteProject(deletingProject)}
        title="Delete Project?"
        message={`This will permanently delete "${deletingProject?.name}" and all its search sets, saved items, and activity. This cannot be undone.`}
      />
      <CommandPalette isOpen={commandOpen} onClose={() => setCommandOpen(false)} actions={commandActions} />
    </div>
  );
}

function Header({ title, onBack, onCommand }: { title: string; onBack?: () => void; onCommand: () => void }) {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button onClick={onBack} className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors flex-shrink-0">
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">{title}</h1>
          </div>
        </div>
        <CommandPaletteTrigger onClick={onCommand} />
      </div>
    </header>
  );
}

function OverviewTab({
  project,
  searchSets,
  items,
  events,
  onGoToTab,
}: {
  project: Project;
  searchSets: SearchSet[];
  items: ProjectItem[];
  events: ActivityEvent[];
  onGoToTab: (t: Tab) => void;
}) {
  const sourceCounts = items.reduce((acc, item) => {
    acc[item.source] = (acc[item.source] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="max-w-4xl space-y-6">
      {project.description && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
          <h2 className="text-sm font-semibold text-slate-400 uppercase mb-2">Description</h2>
          <p className="text-slate-700 leading-relaxed">{project.description}</p>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Search Sets" value={searchSets.length} icon={Archive} color="text-purple-600 bg-purple-50" onClick={() => onGoToTab('searchsets')} />
        <StatCard label="Library Items" value={items.length} icon={Library} color="text-emerald-600 bg-emerald-50" onClick={() => onGoToTab('library')} />
        <StatCard label="Activity Events" value={events.length} icon={ActivityIcon} color="text-blue-600 bg-blue-50" onClick={() => onGoToTab('activity')} />
        <StatCard label="Days Active" value={Math.max(1, Math.ceil((Date.now() - new Date(project.created_at).getTime()) / 86400000))} icon={Calendar} color="text-amber-600 bg-amber-50" />
      </div>

      {items.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
          <h2 className="text-sm font-semibold text-slate-400 uppercase mb-4">Library by Source</h2>
          <div className="space-y-3">
            {Object.entries(sourceCounts).map(([source, count]) => (
              <div key={source} className="flex items-center justify-between">
                <span className="text-sm text-slate-600 capitalize">{source}</span>
                <div className="flex items-center gap-3 flex-1 max-w-[60%] ml-4">
                  <div className="flex-1 bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-blue-500 h-2 rounded-full transition-all"
                      style={{ width: `${(count / items.length) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-slate-700 w-8 text-right">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {events.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
          <h2 className="text-sm font-semibold text-slate-400 uppercase mb-4">Recent Activity</h2>
          <div className="space-y-2">
            {events.slice(0, 5).map((event) => (
              <div key={event.id} className="flex items-start gap-3 text-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 flex-shrink-0" />
                <div>
                  <p className="text-slate-700">{event.description}</p>
                  <p className="text-xs text-slate-400">{formatDate(event.created_at, { hour: 'numeric', minute: '2-digit' })}</p>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={() => onGoToTab('activity')}
            className="mt-4 text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            View all activity →
          </button>
        </div>
      )}

      {searchSets.length === 0 && items.length === 0 && events.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-center">
          <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Search className="w-7 h-7 text-blue-400" />
          </div>
          <h2 className="text-lg font-semibold text-slate-700 mb-1">Ready to start researching</h2>
          <p className="text-sm text-slate-400 max-w-sm mx-auto mb-6">
            Head to the Search tab to query PubMed, Drugs@FDA, ClinicalTrials.gov, or UniProt. Save results to your library and track your progress.
          </p>
          <button
            onClick={() => onGoToTab('search')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm"
          >
            <Search className="w-4 h-4" />
            Start searching
          </button>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color, onClick }: { label: string; value: number; icon: typeof Search; color: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`bg-white border border-slate-200 rounded-xl p-4 ${onClick ? 'cursor-pointer hover:shadow-sm hover:border-slate-300 transition-all' : ''}`}
    >
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500 mt-0.5">{label}</p>
    </div>
  );
}

function SettingsTab({ project, onUpdate, onDelete }: { project: Project; onUpdate: (name: string, desc: string) => void; onDelete: () => void }) {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);

  return (
    <div className="max-w-2xl space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Project Settings</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Project name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none"
            />
          </div>
          <button
            onClick={() => onUpdate(name, description)}
            disabled={!name.trim() || (name === project.name && description === project.description)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
          >
            Save Changes
          </button>
        </div>
      </div>

      <div className="bg-white border border-red-200 rounded-xl p-4 sm:p-6">
        <h2 className="text-lg font-bold text-red-900 mb-2">Danger Zone</h2>
        <p className="text-sm text-slate-500 mb-4">
          Deleting this project will permanently remove all search sets, library items, and activity. This cannot be undone.
        </p>
        <button
          onClick={onDelete}
          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
        >
          Delete Project
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
