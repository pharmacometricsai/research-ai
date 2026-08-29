import { useLiveQuery } from 'dexie-react-hooks';
import type { Project } from '@/types';
import { db, uid } from '@/lib/db';

export function useProjects() {
  const projects = useLiveQuery(
    () => db.projects.orderBy('updated_at').reverse().toArray(),
    [],
    [] as Project[]
  );

  const isLoading = projects === undefined;

  const createProject = async (name: string, description = ''): Promise<Project | null> => {
    const now = new Date().toISOString();
    const project: Project = {
      id: uid(),
      name,
      description,
      created_at: now,
      updated_at: now,
    };
    await db.projects.add(project);
    return project;
  };

  const updateProject = async (id: string, updates: { name?: string; description?: string }): Promise<boolean> => {
    await db.projects.update(id, { ...updates, updated_at: new Date().toISOString() });
    return true;
  };

  const deleteProject = async (id: string): Promise<boolean> => {
    await db.transaction('rw', db.projects, db.searchSets, db.projectItems, db.activityEvents, async () => {
      await db.activityEvents.where('project_id').equals(id).delete();
      await db.projectItems.where('project_id').equals(id).delete();
      await db.searchSets.where('project_id').equals(id).delete();
      await db.projects.delete(id);
    });
    return true;
  };

  return { projects: projects || [], isLoading, createProject, updateProject, deleteProject };
}
