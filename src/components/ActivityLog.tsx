import {
  FolderPlus,
  Search,
  Star,
  Trash2,
  Edit3,
  Activity as ActivityIcon,
  CheckCircle2,
  Plus,
  Tag,
  FileText,
  Download,
} from 'lucide-react';
import type { ActivityEvent } from '@/types';
import { formatDate } from '@/lib/format';

interface Props {
  events: ActivityEvent[];
  isLoading: boolean;
}

const eventConfig: Record<string, { icon: typeof ActivityIcon; color: string }> = {
  project_created: { icon: FolderPlus, color: 'text-blue-600' },
  project_updated: { icon: Edit3, color: 'text-amber-600' },
  project_deleted: { icon: Trash2, color: 'text-red-600' },
  search_run: { icon: Search, color: 'text-purple-600' },
  search_set_saved: { icon: Search, color: 'text-purple-600' },
  search_set_deleted: { icon: Trash2, color: 'text-red-600' },
  item_saved: { icon: Plus, color: 'text-emerald-600' },
  item_removed: { icon: Trash2, color: 'text-red-600' },
  item_updated: { icon: Edit3, color: 'text-amber-600' },
  item_tagged: { icon: Tag, color: 'text-teal-600' },
  item_rated: { icon: Star, color: 'text-amber-600' },
  notes_added: { icon: FileText, color: 'text-slate-600' },
  export: { icon: Download, color: 'text-slate-600' },
};

export function ActivityLog({ events, isLoading }: Props) {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-4" />
        <p className="text-slate-500 text-sm">Loading activity...</p>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4">
          <ActivityIcon className="w-8 h-8 text-slate-300" />
        </div>
        <h2 className="text-lg font-semibold text-slate-700 mb-1">No activity yet</h2>
        <p className="text-sm text-slate-400 max-w-sm">
          Actions like running searches, saving items, and editing tags will appear here as a timeline.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <p className="text-sm text-slate-500 mb-4">{events.length} event{events.length !== 1 ? 's' : ''}</p>
      <div className="relative">
        <div className="absolute left-4 top-0 bottom-0 w-px bg-slate-200" />
        <div className="space-y-1">
          {events.map((event) => {
            const cfg = eventConfig[event.event_type] || { icon: ActivityIcon, color: 'text-slate-500' };
            const Icon = cfg.icon;
            return (
              <div key={event.id} className="flex items-start gap-4 py-3 relative">
                <div className={`w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center flex-shrink-0 z-10 ${cfg.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 pt-1">
                  <p className="text-sm text-slate-700">{event.description}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{formatDate(event.created_at, { hour: 'numeric', minute: '2-digit' })}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
