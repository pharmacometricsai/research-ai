import { useLiveQuery } from 'dexie-react-hooks';
import type { PubMedArticle, SavedArticle } from '@/types';
import { db, uid } from '@/lib/db';

export function useSavedArticles() {
  const savedArticles = useLiveQuery(
    () => db.savedArticles.orderBy('created_at').reverse().toArray(),
    [],
    [] as SavedArticle[]
  );

  const isLoading = savedArticles === undefined;

  const savedPmids = new Set((savedArticles || []).map((a) => a.pmid));

  const isSaved = (pmid: string) => savedPmids.has(pmid);

  const saveArticle = async (article: PubMedArticle): Promise<void> => {
    const existing = await db.savedArticles.where('pmid').equals(article.pmid).first();
    if (existing) return;
    const row: SavedArticle = {
      ...article,
      id: uid(),
      created_at: new Date().toISOString(),
    };
    await db.savedArticles.add(row);
  };

  const removeArticle = async (pmid: string): Promise<void> => {
    await db.savedArticles.where('pmid').equals(pmid).delete();
  };

  const toggleSave = async (article: PubMedArticle): Promise<void> => {
    if (savedPmids.has(article.pmid)) {
      await removeArticle(article.pmid);
    } else {
      await saveArticle(article);
    }
  };

  return {
    savedArticles: savedArticles || [],
    savedPmids,
    isLoading,
    isSaved,
    saveArticle,
    removeArticle,
    toggleSave,
  };
}
