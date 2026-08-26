import { useEffect, useState } from 'react';
import { usersApi } from '../api/resources';
import { useToast } from '../context/ToastContext';
import { Card, Badge } from '../components/ui';
import { Plus, Trash2, ShieldAlert } from 'lucide-react';

export default function Users() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'agent' });

  const load = () => usersApi.list().then((r) => setUsers(r.items));
  useEffect(() => {
    load();
  }, []);

  const createUser = async (e) => {
    e.preventDefault();
    try {
      await usersApi.create(form);
      toast.success('User created.');
      setForm({ name: '', email: '', password: '', role: 'agent' });
      setShowCreate(false);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleActive = async (u) => {
    try {
      await usersApi.update(u._id, { isActive: !u.isActive });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async (u) => {
    if (!confirm(`Delete ${u.name}? This cannot be undone.`)) return;
    try {
      await usersApi.remove(u._id);
      toast.success('User deleted.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4">
        <p className="text-sm text-ink-600 dark:text-ink-100/60">Administrators can manage agent access. Agents never see credentials or secrets.</p>
        <button onClick={() => setShowCreate((s) => !s)} className="btn-primary flex items-center justify-center gap-1.5 shrink-0">
          <Plus size={15} /> Add user
        </button>
      </div>

      {showCreate && (
        <Card className="p-5 mb-5">
          <form onSubmit={createUser} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
            <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" />
            <input required type="password" placeholder="Password (8+ characters)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input" />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="input">
              <option value="agent">Agent</option>
              <option value="administrator">Administrator</option>
            </select>
            <button type="submit" className="btn-primary col-span-2">Create user</button>
          </form>
        </Card>
      )}

      <Card>
        <div className="overflow-x-auto"><table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wide text-ink-600 dark:text-ink-100/60 border-b border-ink-100 dark:border-ink-800">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Last login</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-ink-50">
                <td className="px-4 py-3">
                  <div className="font-medium text-ink-900 dark:text-ink-50">{u.name}</div>
                  <div className="text-xs text-ink-600 dark:text-ink-100/60">{u.email}</div>
                </td>
                <td className="px-4 py-3 capitalize text-ink-600 dark:text-ink-100/60">{u.role}</td>
                <td className="px-4 py-3">
                  <button onClick={() => toggleActive(u)}>
                    <Badge tone={u.isActive ? 'sage' : 'danger'}>{u.isActive ? 'Active' : 'Disabled'}</Badge>
                  </button>
                </td>
                <td className="px-4 py-3 text-ink-600 dark:text-ink-100/60">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : 'Never'}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => remove(u)} className="text-ink-600 dark:text-ink-100/60 hover:text-danger-500">
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </Card>

      <div className="flex items-start gap-2 mt-4 text-xs text-ink-600 dark:text-ink-100/60">
        <ShieldAlert size={14} className="mt-0.5 shrink-0" />
        The only remaining administrator can't be disabled or deleted, to prevent lockout.
      </div>
    </div>
  );
}
