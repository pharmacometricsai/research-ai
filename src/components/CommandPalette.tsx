import { useState, useEffect, useRef, type ReactNode } from 'react';
import { Search, FolderPlus, FolderOpen, Star, Command } from 'lucide-react';
import type { Project } from '@/types';

export interface CommandAction {
  id: string;
  label: string;
  icon: ReactNode;
  action: () => void;
  group: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  actions: CommandAction[];
}

export function CommandPalette({ isOpen, onClose, actions }: Props) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, filteredActions.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const action = filteredActions[selectedIndex];
        if (action) {
          action.action();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  if (!isOpen) return null;

  const filteredActions = actions.filter((a) =>
    a.label.toLowerCase().includes(query.toLowerCase())
  );

  const groups = Array.from(new Set(filteredActions.map((a) => a.group)));

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center pt-[15vh] px-4" onClick={onClose}>
      <div
        className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Type a command or search..."
            className="flex-1 text-sm bg-transparent outline-none placeholder:text-slate-400"
          />
          <kbd className="text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">ESC</kbd>
        </div>
        <div className="max-h-[50vh] overflow-y-auto py-2">
          {filteredActions.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-slate-400">No matching commands</p>
          )}
          {groups.map((group) => (
            <div key={group}>
              <p className="px-4 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wide">{group}</p>
              {filteredActions
                .filter((a) => a.group === group)
                .map((action) => {
                  const idx = filteredActions.indexOf(action);
                  return (
                    <button
                      key={action.id}
                      onClick={() => {
                        action.action();
                        onClose();
                      }}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm ${
                        idx === selectedIndex ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className={idx === selectedIndex ? 'text-blue-600' : 'text-slate-400'}>
                        {action.icon}
                      </span>
                      {action.label}
                    </button>
                  );
                })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function buildCommandActions(
  projects: Project[],
  onNewProject: () => void,
  onOpenProject: (id: string) => void,
  onShowSaved: () => void
): CommandAction[] {
  const projectActions: CommandAction[] = projects.slice(0, 8).map((p) => ({
    id: `open-${p.id}`,
    label: p.name,
    icon: <FolderOpen className="w-4 h-4" />,
    action: () => onOpenProject(p.id),
    group: 'Open Project',
  }));

  return [
    {
      id: 'new-project',
      label: 'Create new project',
      icon: <FolderPlus className="w-4 h-4" />,
      action: onNewProject,
      group: 'Actions',
    },
    {
      id: 'show-saved',
      label: 'View saved articles',
      icon: <Star className="w-4 h-4" />,
      action: onShowSaved,
      group: 'Actions',
    },
    ...projectActions,
  ];
}

export function CommandPaletteTrigger({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors"
    >
      <Command className="w-4 h-4" />
      <span>Quick actions</span>
      <kbd className="text-xs text-slate-400 bg-white px-1.5 py-0.5 rounded border border-slate-200">⌘K</kbd>
    </button>
  );
}
