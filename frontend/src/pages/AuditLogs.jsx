import { useEffect, useState } from 'react';
import { auditLogsApi } from '../api/resources';
import { Card, EmptyState } from '../components/ui';
import { ScrollText } from 'lucide-react';
import { format } from 'date-fns';

export default function AuditLogs() {
  const [items, setItems] = useState([]);
  const [filterAction, setFilterAction] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    auditLogsApi.list({ action: filterAction }).then((r) => setItems(r.items)).finally(() => setLoading(false));
  }, [filterAction]);

  return (
    <div className="h-full overflow-y-auto p-6">
      <input
        value={filterAction}
        onChange={(e) => setFilterAction(e.target.value)}
        placeholder="Filter by action (e.g. login, settings, message)…"
        className="input max-w-md mb-4 text-sm"
      />
      <Card>
        {loading ? (
          <div className="p-6 text-sm text-ink-600 dark:text-ink-100/60">Loading…</div>
        ) : items.length === 0 ? (
          <EmptyState icon={ScrollText} title="No audit entries" description="Activity like logins, settings changes, and message sends will appear here." />
        ) : (
          <div className="overflow-x-auto"><table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-ink-600 dark:text-ink-100/60 border-b border-ink-100 dark:border-ink-800">
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Target</th>
                <th className="px-4 py-3 font-medium">When</th>
              </tr>
            </thead>
            <tbody>
              {items.map((log) => (
                <tr key={log._id} className="border-b border-ink-50">
                  <td className="px-4 py-3 font-mono text-xs text-ink-900 dark:text-ink-50">{log.action}</td>
                  <td className="px-4 py-3 text-ink-600 dark:text-ink-100/60">{log.actor?.name || log.actorEmail || 'System'}</td>
                  <td className="px-4 py-3 text-ink-600 dark:text-ink-100/60">{log.targetType ? `${log.targetType} · ${log.targetId?.slice(-6)}` : '—'}</td>
                  <td className="px-4 py-3 text-ink-600 dark:text-ink-100/60">{format(new Date(log.createdAt), 'MMM d, h:mm a')}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Card>
    </div>
  );
}
