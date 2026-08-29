import { useLiveQuery } from 'dexie-react-hooks';
import type { ActivityEvent } from '@/types';
import { db, uid } from '@/lib/db';

export function useActivity(projectId: string | null) {
  const events = useLiveQuery(
    () =>
      projectId
        ? db.activityEvents.where('project_id').equals(projectId).reverse().sortBy('created_at')
        : Promise.resolve([] as ActivityEvent[]),
    [projectId],
    [] as ActivityEvent[]
  );

  const isLoading = events === undefined;

  const logActivity = async (
    eventType: string,
    description: string,
    metadata: Record<string, unknown> = {}
  ): Promise<void> => {
    if (!projectId) return;
    const event: ActivityEvent = {
      id: uid(),
      project_id: projectId,
      event_type: eventType,
      description,
      metadata,
      created_at: new Date().toISOString(),
    };
    await db.activityEvents.add(event);
  };

  return { events: (events || []).slice(0, 100), isLoading, logActivity };
}
