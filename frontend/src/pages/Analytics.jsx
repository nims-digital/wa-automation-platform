import { useEffect, useState } from 'react';
import { analyticsApi } from '../api/resources';
import { Card } from '../components/ui';

const PRESETS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7', label: 'Last 7 Days' },
  { key: 'last30', label: 'Last 30 Days' },
];

export default function Analytics() {
  const [preset, setPreset] = useState('last7');
  const [data, setData] = useState(null);

  useEffect(() => {
    analyticsApi.charts({ preset }).then(setData);
  }, [preset]);

  const maxPerDay = data ? Math.max(1, ...data.perDay.map((d) => d.count)) : 1;

  return (
    <div className="h-full overflow-y-auto p-6 space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            onClick={() => setPreset(p.key)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
              preset === p.key ? 'bg-ink-900 text-white border-ink-900' : 'text-ink-600 dark:text-ink-100/60 border-ink-100 dark:border-ink-800 hover:bg-ink-50 dark:hover:bg-ink-800/60'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <Card className="p-5">
        <div className="font-display text-base text-ink-900 dark:text-ink-50 mb-4">Messages per day</div>
        {!data ? (
          <p className="text-sm text-ink-600 dark:text-ink-100/60">Loading…</p>
        ) : data.perDay.length === 0 ? (
          <p className="text-sm text-ink-600 dark:text-ink-100/60">No messages in this range yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <div className="flex items-end gap-2 h-40 min-w-[480px] sm:min-w-0">
              {data.perDay.map((d) => (
                <div key={d._id} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="w-full bg-ink-900 rounded-t-sm" style={{ height: `${(d.count / maxPerDay) * 100}%`, minHeight: 4 }} />
                  <span className="text-[9px] text-ink-600 dark:text-ink-100/60 whitespace-nowrap">{d._id.slice(5)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <BreakdownCard title="Incoming vs Outgoing" data={data?.byDirection} labelMap={{ inbound: 'Incoming', outbound: 'Outgoing' }} />
        <BreakdownCard title="AI vs Human" data={data?.byMode} labelMap={{ ai: 'AI', human: 'Human', system: 'System' }} />
        <BreakdownCard title="Message Types" data={data?.byType} />
      </div>

      <BreakdownCard title="Delivery / Read Status" data={data?.byStatus} horizontal />
    </div>
  );
}

function BreakdownCard({ title, data, labelMap, horizontal }) {
  const total = data?.reduce((s, d) => s + d.count, 0) || 0;
  return (
    <Card className="p-5">
      <div className="font-display text-base text-ink-900 dark:text-ink-50 mb-3">{title}</div>
      {!data || data.length === 0 ? (
        <p className="text-sm text-ink-600 dark:text-ink-100/60">No data yet.</p>
      ) : (
        <div className={horizontal ? 'flex flex-wrap gap-4' : 'space-y-2.5'}>
          {data.map((d) => {
            const pct = total ? Math.round((d.count / total) * 100) : 0;
            const label = labelMap?.[d._id] || d._id || 'Unknown';
            return (
              <div key={d._id} className={horizontal ? 'flex-1 min-w-[100px]' : ''}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-ink-900 dark:text-ink-50 font-medium capitalize">{label}</span>
                  <span className="text-ink-600 dark:text-ink-100/60">{d.count} ({pct}%)</span>
                </div>
                <div className="h-1.5 bg-ink-50 dark:bg-ink-800/60 rounded-full overflow-hidden">
                  <div className="h-full bg-brass-500" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
