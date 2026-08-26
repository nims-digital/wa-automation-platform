import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/resources';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui';

export default function Profile() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const payload = { name };
      if (newPassword) {
        payload.newPassword = newPassword;
        payload.currentPassword = currentPassword;
      }
      await authApi.updateMe(payload);
      setNewPassword('');
      setCurrentPassword('');
      await refresh();
      toast.success('Profile updated.');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-md">
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-ink-900 text-white flex items-center justify-center font-display text-lg">
            {user?.name?.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="font-display text-lg text-ink-900 dark:text-ink-50">{user?.name}</div>
            <div className="text-xs text-ink-600 dark:text-ink-100/60 capitalize">{user?.role} · {user?.email}</div>
          </div>
        </div>

        <label className="block">
          <span className="block text-xs font-medium text-ink-700 mb-1.5">Full name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
        </label>

        <div className="border-t border-ink-100 dark:border-ink-800 pt-4 space-y-3">
          <label className="block">
            <span className="block text-xs font-medium text-ink-700 mb-1.5">Current password</span>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Required only when changing your password"
              className="input"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-ink-700 mb-1.5">New password</span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current password"
              className="input"
            />
          </label>
        </div>

        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </Card>
    </div>
  );
}
