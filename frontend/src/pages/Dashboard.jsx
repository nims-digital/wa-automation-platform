import { useEffect, useState } from 'react';
import { analyticsApi } from '../api/resources';
import { Card, Skeleton } from '../components/ui';
import {
  MessagesSquare, Activity, MailOpen, Bot, UserRound,
  Send, CalendarDays, TrendingUp, Timer,
} from 'lucide-react';

const CARD_DEFS = [
  { key: 'totalConversations', label: 'Total Conversations', icon: MessagesSquare },
  { key: 'activeConversations', label: 'Active Conversations', icon: Activity },
  { key: 'unreadMessages', label: 'Unread Messages', icon: MailOpen },
  { key: 'aiConversations', label: 'AI Conversations', icon: Bot, tone: 'sage' },
  { key: 'humanConversations', label: 'Human Conversations', icon: UserRound, tone: 'brass' },
  { key: 'messagesToday', label: 'Messages Today', icon: CalendarDays },
  { key: 'messagesThisWeek', label: 'Messages This Week', icon: Send },
  { key: 'responseRate', label: 'Response Rate', icon: TrendingUp, suffix: '%' },
  { key: 'avgResponseTimeSeconds', label: 'Avg. Response Time', icon: Timer, format: formatSeconds },
];

function formatSeconds(s) {
  if (s === null || s === undefined) return '—';
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  return `${(m / 60).toFixed(1)}h`;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    analyticsApi.dashboard().then(setData).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {CARD_DEFS.map(({ key, label, icon: Icon, suffix, format, tone }) => (
          <Card key={key} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-medium text-ink-600 dark:text-ink-100/60">{label}</div>
                {!data ? (
                  <Skeleton className="h-8 w-16 mt-2" />
                ) : (
                  <div className="font-display text-3xl text-ink-900 dark:text-ink-50 mt-1">
                    {format ? format(data[key]) : `${data[key] ?? 0}${suffix || ''}`}
                  </div>
                )}
              </div>
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                  tone === 'sage' ? 'bg-sage-50 text-sage-600' : tone === 'brass' ? 'bg-brass-50 text-brass-600' : 'bg-ink-50 dark:bg-ink-800/60 text-ink-600 dark:text-ink-100/60'
                }`}
              >
                <Icon size={17} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {error && <p className="text-sm text-danger-500 mt-4">{error}</p>}

      <div className="mt-6 text-xs text-ink-600 dark:text-ink-100/60">
        All figures are calculated from real stored data. Head to{' '}
        <span className="text-ink-900 dark:text-ink-50 font-medium">Analytics</span> for message volume charts and breakdowns.
      </div>
    </div>
  );
}
