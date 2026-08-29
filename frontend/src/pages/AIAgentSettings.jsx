import { useEffect, useState } from 'react';
import { settingsApi } from '../api/resources';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui';

export default function AIAgentSettings() {
  const toast = useToast();
  const [config, setConfig] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    settingsApi.getAI().then((r) => setConfig(r.config));
  }, []);

  const field = (key) => ({
    value: config?.[key] ?? '',
    onChange: (e) => setConfig({ ...config, [key]: e.target.value }),
  });

  const save = async () => {
    setSaving(true);
    try {
      const payload = { ...config };
      if (apiKey) payload.apiKey = apiKey;
      const { config: updated } = await settingsApi.updateAI(payload);
      setConfig(updated);
      setApiKey('');
      toast.success('AI Agent settings saved.');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (!config) return <div className="p-6 text-sm text-ink-600 dark:text-ink-100/60">Loading…</div>;

  return (
    <div className="h-full overflow-y-auto p-6 max-w-3xl space-y-5">
      <Card className="p-5">
        <div className="flex items-center justify-between mb-1">
          <div className="font-display text-lg text-ink-900 dark:text-ink-50">Enable AI Agent</div>
          <Toggle checked={config.enabled} onChange={(v) => setConfig({ ...config, enabled: v })} />
        </div>
        <p className="text-xs text-ink-600 dark:text-ink-100/60">
          When enabled, incoming messages on conversations in AI mode are answered automatically. Human-mode conversations are never touched.
        </p>
      </Card>

      <Card className="p-5 space-y-4">
        <div className="font-display text-base text-ink-900 dark:text-ink-50">Provider & model</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Provider">
            <select {...field('provider')} className="input">
              <option value="anthropic">Anthropic</option>
              <option value="openai">OpenAI</option>
              <option value="groq">Groq</option>
              <option value="gemini">Gemini</option>
              <option value="custom">Custom API</option>
            </select>
          </Field>
          {config.provider !== 'custom' && (
            <Field label="Model">
              <input
                {...field('model')}
                className="input"
                placeholder={
                  config.provider === 'groq'
                    ? 'llama-3.3-70b-versatile'
                    : config.provider === 'gemini'
                    ? 'gemini-2.0-flash'
                    : config.provider === 'openai'
                    ? 'gpt-4o-mini'
                    : 'claude-sonnet-4-6'
                }
              />
            </Field>
          )}
          <Field
            label="API key"
            hint={
              config.apiKeySet
                ? 'A key is currently set — leave blank to keep it.'
                : config.provider === 'groq'
                ? 'Get a free key at console.groq.com/keys'
                : config.provider === 'gemini'
                ? 'Get a free key at aistudio.google.com/apikey'
                : config.provider === 'custom'
                ? 'Only needed if your API requires one — leave blank otherwise.'
                : 'No key set yet.'
            }
          >
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} className="input" placeholder="sk-…" />
          </Field>
          <Field label="Temperature">
            <input type="number" step="0.1" min="0" max="1" {...field('temperature')} className="input" />
          </Field>
          <Field label="Max response length">
            <input type="number" {...field('maxResponseLength')} className="input" />
          </Field>
          <Field label="Language">
            <input {...field('language')} className="input" />
          </Field>
          <Field label="Tone">
            <input {...field('tone')} className="input" />
          </Field>
        </div>
      </Card>

      {config.provider === 'custom' && (
        <Card className="p-5 space-y-4">
          <div className="font-display text-base text-ink-900 dark:text-ink-50">Custom API configuration</div>
          <p className="text-xs text-ink-600 dark:text-ink-100/60">
            For simple GET-based Q&A APIs — one request in, one text reply out. No conversation history or system
            prompt is sent, since these APIs are typically stateless single-turn endpoints.
          </p>
          <Field label="API URL" hint="e.g. https://api-rebix.zone.id/api/gemini — the ?q= parameter is added automatically.">
            <input {...field('customApiUrl')} className="input" placeholder="https://your-api.example.com/endpoint" />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="API key query parameter name" hint="Leave blank if the API doesn't need a key.">
              <input {...field('customApiKeyParam')} className="input" placeholder="apikey" />
            </Field>
            <Field label="Response field name" hint="The JSON key holding the reply text, e.g. message or data.reply">
              <input {...field('customResponseField')} className="input" placeholder="message" />
            </Field>
          </div>
        </Card>
      )}

      <Card className="p-5 space-y-4">
        <div className="font-display text-base text-ink-900 dark:text-ink-50">Prompting</div>
        <Field label="System prompt">
          <textarea {...field('systemPrompt')} rows={4} className="input" />
        </Field>
        <Field label="Business information" hint="Facts the AI can rely on — courses, fees, policies. Never invents beyond this.">
          <textarea {...field('businessInformation')} rows={4} className="input" />
        </Field>
        <Field label="Greeting">
          <input {...field('greeting')} className="input" />
        </Field>
        <Field label="Fallback message">
          <input {...field('fallbackMessage')} className="input" />
        </Field>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="font-display text-base text-ink-900 dark:text-ink-50">Hand off to a human when…</div>
        {Object.entries({
          onHumanRequest: 'Customer explicitly requests a human',
          onComplaint: 'Customer makes a complaint',
          onComplexQuestion: 'Question is complex',
          onAdmissionCounselorRequest: 'Customer requests an admission counselor',
          onUncertainty: 'AI is uncertain of the answer',
        }).map(([key, label]) => (
          <label key={key} className="flex items-center gap-2.5 text-sm text-ink-900 dark:text-ink-50">
            <input
              type="checkbox"
              checked={config.handoffTriggers?.[key] ?? true}
              onChange={(e) =>
                setConfig({ ...config, handoffTriggers: { ...config.handoffTriggers, [key]: e.target.checked } })
              }
              className="accent-brass-600"
            />
            {label}
          </label>
        ))}
      </Card>

      <button onClick={save} disabled={saving} className="btn-primary">
        {saving ? 'Saving…' : 'Save changes'}
      </button>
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

function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`w-10 h-5.5 rounded-full transition-colors relative ${checked ? 'bg-sage-600' : 'bg-ink-100'}`}
      style={{ height: 22, width: 40 }}
    >
      <span
        className="absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white dark:bg-ink-900 shadow transition-transform"
        style={{ height: 18, width: 18, transform: `translateX(${checked ? 20 : 3}px)` }}
      />
    </button>
  );
}
