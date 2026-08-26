import { useEffect, useState } from 'react';
import { templatesApi } from '../api/resources';
import { Card, Badge, EmptyState } from '../components/ui';
import { FileText, AlertCircle } from 'lucide-react';

const STATUS_TONE = { APPROVED: 'sage', PENDING: 'brass', REJECTED: 'danger' };

export default function Templates() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    templatesApi.list().then((r) => setItems(r.items)).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="h-full overflow-y-auto p-6">
      {error && (
        <Card className="p-5 mb-4 flex items-start gap-2.5 border-danger-500/20">
          <AlertCircle size={16} className="text-danger-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm text-ink-900 dark:text-ink-50 font-medium">Couldn't load templates from Meta</p>
            <p className="text-xs text-ink-600 dark:text-ink-100/60 mt-0.5">{error} — check your WhatsApp settings (WABA ID and Access Token).</p>
          </div>
        </Card>
      )}

      {!error && items === null && <div className="text-sm text-ink-600 dark:text-ink-100/60">Loading templates from Meta…</div>}

      {items?.length === 0 && (
        <EmptyState icon={FileText} title="No templates found" description="Create message templates in Meta Business Manager — they'll appear here once available." />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items?.map((t) => (
          <Card key={t.id} className="p-5">
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="font-display text-base text-ink-900 dark:text-ink-50">{t.name}</div>
                <div className="text-xs text-ink-600 dark:text-ink-100/60">{t.category} · {t.language}</div>
              </div>
              <Badge tone={STATUS_TONE[t.status] || 'ink'}>{t.status}</Badge>
            </div>
            <div className="space-y-1.5">
              {t.components?.map((c, i) => (
                <p key={i} className="text-xs text-ink-600 dark:text-ink-100/60">
                  <span className="font-medium text-ink-900 dark:text-ink-50">{c.type}:</span> {c.text || c.format || '—'}
                </p>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
