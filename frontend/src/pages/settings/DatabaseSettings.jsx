import { useEffect, useState } from 'react';
import { settingsApi } from '../../api/resources';
import { useToast } from '../../context/ToastContext';
import { Card, Badge } from '../../components/ui';

export default function DatabaseSettings() {
  const toast = useToast();
  const [status, setStatus] = useState(null);
  const [testing, setTesting] = useState(false);

  const load = () => settingsApi.getDatabase().then(setStatus);
  useEffect(() => {
    load();
  }, []);

  const test = async () => {
    setTesting(true);
    try {
      const res = await settingsApi.testDatabase();
      toast.success(res.message);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setTesting(false);
      load();
    }
  };

  if (!status) return <div className="text-sm text-ink-600 dark:text-ink-100/60">Loading…</div>;

  return (
    <div className="space-y-5">
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="font-display text-base text-ink-900 dark:text-ink-50">Connection status</div>
          <p className="text-xs text-ink-600 dark:text-ink-100/60 mt-0.5">
            {status.name ? `Database: ${status.name}` : 'No database name available'} {status.host ? `· Host: ${status.host}` : ''}
          </p>
        </div>
        <Badge tone={status.connected ? 'sage' : 'danger'}>{status.connected ? 'Connected' : 'Disconnected'}</Badge>
      </Card>

      {status.stats && !status.stats.error && (
        <Card className="p-5">
          <div className="font-display text-base text-ink-900 dark:text-ink-50 mb-3">Collection statistics</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <Stat label="Collections" value={status.stats.collections} />
            <Stat label="Documents" value={status.stats.objects} />
            <Stat label="Data size" value={`${status.stats.dataSizeMB} MB`} />
            <Stat label="Storage size" value={`${status.stats.storageSizeMB} MB`} />
          </div>
        </Card>
      )}

      {status.lastError && (
        <Card className="p-5">
          <p className="text-xs text-danger-500">Last error: {status.lastError}</p>
        </Card>
      )}

      <button onClick={test} disabled={testing} className="btn-primary">
        {testing ? 'Testing…' : 'Test connection'}
      </button>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <div className="font-display text-2xl text-ink-900 dark:text-ink-50">{value}</div>
      <div className="text-[11px] text-ink-600 dark:text-ink-100/60">{label}</div>
    </div>
  );
}
