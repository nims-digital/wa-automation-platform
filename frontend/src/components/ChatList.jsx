import { formatDistanceToNowStrict } from 'date-fns';
import { Search, MessageSquarePlus } from 'lucide-react';
import ModeSwitcher from './ModeSwitcher';
import { Badge } from './ui';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'ai', label: 'AI' },
  { key: 'human', label: 'Human' },
  { key: 'assigned_to_me', label: 'Assigned to me' },
  { key: 'unassigned', label: 'Unassigned' },
  { key: 'archived', label: 'Archived' },
];

export default function ChatList({ items, activeId, onSelect, filter, onFilterChange, search, onSearchChange, loading, onNewChat }) {
  return (
    <div className="w-full md:w-80 shrink-0 border-r border-ink-100 dark:border-ink-800 flex flex-col h-full bg-white dark:bg-ink-900">
      <div className="p-3 border-b border-ink-100 dark:border-ink-800 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-600 dark:text-ink-100/60" />
            <input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search name, phone, message…"
              className="input pl-8 py-2 text-sm"
            />
          </div>
          <button
            onClick={onNewChat}
            className="shrink-0 w-9 h-9 rounded-lg bg-ink-900 text-white flex items-center justify-center hover:bg-ink-800"
            title="Start a new chat"
          >
            <MessageSquarePlus size={17} />
          </button>
        </div>
        <div className="flex flex-wrap gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => onFilterChange(f.key)}
              className={`text-[11px] px-2 py-1 rounded-full border transition-colors ${
                filter === f.key ? 'bg-ink-900 text-white border-ink-900' : 'text-ink-600 dark:text-ink-100/60 border-ink-100 dark:border-ink-800 hover:bg-ink-50 dark:hover:bg-ink-800/60'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading && <div className="p-4 text-sm text-ink-600 dark:text-ink-100/60">Loading conversations…</div>}
        {!loading && items.length === 0 && (
          <div className="p-6 text-center text-sm text-ink-600 dark:text-ink-100/60">No conversations match this view.</div>
        )}
        {items.map((c) => {
          const contact = c.contact || {};
          const name = contact.displayName || contact.phoneNumber || 'Unknown';
          return (
            <button
              key={c._id}
              onClick={() => onSelect(c)}
              className={`w-full text-left px-3.5 py-3 border-b border-ink-50 flex flex-col gap-1.5 transition-colors ${
                activeId === c._id ? 'bg-brass-50' : 'hover:bg-ink-50 dark:hover:bg-ink-800/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-ink-900 text-white flex items-center justify-center text-xs font-medium shrink-0">
                    {name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink-900 dark:text-ink-50 truncate">{name}</div>
                    <div className="text-[11px] text-ink-600 dark:text-ink-100/60 truncate">{contact.phoneNumber}</div>
                  </div>
                </div>
                <div className="text-[10px] text-ink-600 dark:text-ink-100/60 shrink-0">
                  {c.lastMessageAt ? formatDistanceToNowStrict(new Date(c.lastMessageAt), { addSuffix: false }) : ''}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 pl-10">
                <p className="text-xs text-ink-600 dark:text-ink-100/60 truncate flex-1">{c.lastMessagePreview || 'No messages yet'}</p>
                {c.unreadCount > 0 && (
                  <span className="bg-brass-600 text-white text-[10px] rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                    {c.unreadCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 pl-10">
                <ModeSwitcher mode={c.mode} size="sm" disabled />
                {c.assignedAgent && <Badge tone="ink">{c.assignedAgent.name}</Badge>}
                {c.humanRequired && <Badge tone="danger">Human requested</Badge>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
