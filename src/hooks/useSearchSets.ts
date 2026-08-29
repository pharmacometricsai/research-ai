import { useLiveQuery } from 'dexie-react-hooks';
import type { SearchSet, SearchSource } from '@/types';
import { db, uid } from '@/lib/db';

export function useSearchSets(projectId: string | null) {
  const searchSets = useLiveQuery(
    () =>
      projectId
        ? db.searchSets.where('project_id').equals(projectId).reverse().sortBy('created_at')
        : Promise.resolve([] as SearchSet[]),
    [projectId],
    [] as SearchSet[]
  );

  const isLoading = searchSets === undefined;

  const createSearchSet = async (
    name: string,
    source: SearchSource,
    query: string,
    filters: Record<string, unknown> = {},
    resultCount = 0
  ): Promise<SearchSet | null> => {
    if (!projectId) return null;
    const set: SearchSet = {
      id: uid(),
      project_id: projectId,
      name,
      source,
      query,
      filters,
      result_count: resultCount,
      created_at: new Date().toISOString(),
      last_run_at: new Date().toISOString(),
    };
    await db.searchSets.add(set);
    return set;
  };

  const updateSearchSet = async (
    id: string,
    updates: Partial<Pick<SearchSet, 'result_count' | 'last_run_at' | 'filters'>>
  ): Promise<boolean> => {
    await db.searchSets.update(id, updates);
    return true;
  };

  const deleteSearchSet = async (id: string): Promise<boolean> => {
    await db.searchSets.delete(id);
    return true;
  };

  return { searchSets: searchSets || [], isLoading, createSearchSet, updateSearchSet, deleteSearchSet };
}
