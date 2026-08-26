import { useEffect, useState } from 'react';
import { settingsApi } from '../../api/resources';
import { useToast } from '../../context/ToastContext';
import { Card, Badge } from '../../components/ui';
import { CheckCircle2, XCircle } from 'lucide-react';

export default function WhatsAppSettings() {
  const toast = useToast();
  const [config, setConfig] = useState(null);
  const [secrets, setSecrets] = useState({ accessToken: '', verifyToken: '', appSecret: '' });
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const load = () => settingsApi.getWhatsApp().then((r) => setConfig(r.config));
  useEffect(() => {
    load();
  }, []);

  const field = (key) => ({
    value: config?.[key] ?? '',
    onChange: (e) => setConfig({ ...config, [key]: e.target.value }),
  });

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...config };
      Object.entries(secrets).forEach(([k, v]) => {
        if (v) payload[k] = v;
      });
      const { config: updated } = await settingsApi.updateWhatsApp(payload);
      setConfig(updated);
      setSecrets({ accessToken: '', verifyToken: '', appSecret: '' });
      toast.success('WhatsApp settings saved.');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    try {
      const res = await settingsApi.testWhatsApp();
      toast.success(`Connected: ${res.data?.display_phone_number || 'OK'}`);
      load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setTesting(false);
    }
  };

  if (!config) return <div className="text-sm text-ink-600 dark:text-ink-100/60">Loading…</div>;

  return (
    <div className="space-y-5">
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="font-display text-base text-ink-900 dark:text-ink-50">Webhook verification</div>
          <p className="text-xs text-ink-600 dark:text-ink-100/60 mt-0.5">
            Point your Meta app's webhook at <code className="bg-ink-50 dark:bg-ink-800/60 px-1 rounded">/webhook</code> using the Verify Token below.
          </p>
        </div>
        {config.webhookVerified ? (
          <Badge tone="sage"><CheckCircle2 size={11} className="inline mr-1" />Verified</Badge>
        ) : (
          <Badge tone="danger"><XCircle size={11} className="inline mr-1" />Not verified</Badge>
        )}
      </Card>

      <Card className="p-5 space-y-4">
        <div className="font-display text-base text-ink-900 dark:text-ink-50">Credentials</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Access Token" hint={`Currently: ${config.accessTokenMasked || 'not set'}`}>
            <input
              type="password"
              value={secrets.accessToken}
              onChange={(e) => setSecrets({ ...secrets, accessToken: e.target.value })}
              className="input"
              placeholder="Leave blank to keep current"
            />
          </Field>
          <Field label="Verify Token" hint={config.verifyTokenSet ? 'Currently set' : 'Not set'}>
            <input
              type="password"
              value={secrets.verifyToken}
              onChange={(e) => setSecrets({ ...secrets, verifyToken: e.target.value })}
              className="input"
              placeholder="Leave blank to keep current"
            />
          </Field>
          <Field label="Phone Number ID">
            <input {...field('phoneNumberId')} className="input" />
          </Field>
          <Field label="WABA ID">
            <input {...field('wabaId')} className="input" />
          </Field>
          <Field label="App ID">
            <input {...field('appId')} className="input" />
          </Field>
          <Field label="App Secret" hint={config.appSecretSet ? 'Currently set' : 'Not set'}>
            <input
              type="password"
              value={secrets.appSecret}
              onChange={(e) => setSecrets({ ...secrets, appSecret: e.target.value })}
              className="input"
              placeholder="Leave blank to keep current"
            />
          </Field>
          <Field label="API Version">
            <input {...field('apiVersion')} className="input" />
          </Field>
          <Field label="Webhook URL">
            <input {...field('webhookUrl')} className="input" placeholder="https://your-domain.com/webhook" />
          </Field>
        </div>
        {config.lastTestResult && (
          <p className={`text-xs ${config.lastTestResult.success ? 'text-sage-700' : 'text-danger-500'}`}>
            Last test: {config.lastTestResult.message}
          </p>
        )}
        <div className="flex gap-2">
          <button onClick={save} disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : 'Save changes'}
          </button>
          <button
            onClick={test}
            disabled={testing}
            className="text-sm border border-ink-100 dark:border-ink-800 px-4 py-2 rounded-lg hover:bg-ink-50 dark:hover:bg-ink-800/60"
          >
            {testing ? 'Testing…' : 'Test connection'}
          </button>
        </div>
      </Card>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-ink-700 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-ink-600 dark:text-ink-100/60 mt-1">{hint}</span>}
    </label>
  );
}
