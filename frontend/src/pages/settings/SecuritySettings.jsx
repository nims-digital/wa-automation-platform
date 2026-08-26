import { Card } from '../../components/ui';
import { ShieldCheck } from 'lucide-react';

const MEASURES = [
  'Passwords hashed with bcrypt, never stored or logged in plaintext.',
  'Sessions use HTTP-only, secure cookies with expiration.',
  'Login attempts are rate-limited; accounts lock temporarily after repeated failures.',
  'WhatsApp and AI credentials are encrypted at rest and masked in every API response.',
  'Webhook requests are verified against your Meta App Secret signature.',
  'All settings, user, and configuration changes are recorded in the Audit Log.',
  'Server-side authorization is enforced on every request — the frontend is never trusted for permissions.',
];

export default function SecuritySettings() {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 mb-3">
        <ShieldCheck size={18} className="text-sage-600" />
        <div className="font-display text-base text-ink-900 dark:text-ink-50">Security measures in effect</div>
      </div>
      <ul className="space-y-2">
        {MEASURES.map((m) => (
          <li key={m} className="text-sm text-ink-900 dark:text-ink-50 flex gap-2">
            <span className="text-brass-600 mt-0.5">•</span>
            {m}
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-600 dark:text-ink-100/60 mt-4">
        User roles and permissions are managed in <span className="font-medium text-ink-900 dark:text-ink-50">Users</span>. Full activity history is in{' '}
        <span className="font-medium text-ink-900 dark:text-ink-50">Audit Logs</span>.
      </p>
    </Card>
  );
}
