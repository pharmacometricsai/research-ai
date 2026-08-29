import Dexie, { type Table } from 'dexie';
import type { Project, SearchSet, ProjectItem, ActivityEvent, SavedArticle } from '@/types';

export interface SavedArticleRow extends SavedArticle {
  id: string;
}

export class AppDB extends Dexie {
  projects!: Table<Project, string>;
  searchSets!: Table<SearchSet, string>;
  projectItems!: Table<ProjectItem, string>;
  activityEvents!: Table<ActivityEvent, string>;
  savedArticles!: Table<SavedArticleRow, string>;

  constructor() {
    super('research-workspace');
    this.version(1).stores({
      projects: 'id, updated_at',
      searchSets: 'id, project_id, created_at',
      projectItems: 'id, project_id, [project_id+source+external_id], created_at',
      activityEvents: 'id, project_id, created_at',
      savedArticles: 'id, pmid, created_at',
    });
  }
}

export const db = new AppDB();

export function uid(): string {
  return crypto.randomUUID();
}
