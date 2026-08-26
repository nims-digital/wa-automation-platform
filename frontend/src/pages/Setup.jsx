import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GraduationCap } from 'lucide-react';

export default function Setup() {
  const { completeSetup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    setLoading(true);
    try {
      await completeSetup(form);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink-900 px-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-full bg-brass-500 flex items-center justify-center mb-4">
            <GraduationCap size={24} className="text-white" />
          </div>
          <div className="font-display text-3xl text-white">NSK</div>
          <div className="text-brass-400 text-xs tracking-wide mt-1">knowledge • Discipline • Success</div>
        </div>

        <div className="bg-white dark:bg-ink-800 rounded-2xl p-8 shadow-xl">
          <h1 className="font-display text-xl text-ink-900 dark:text-ink-50 mb-1">Create the administrator account</h1>
          <p className="text-sm text-ink-600 dark:text-ink-100/60 mb-6">
            This is a one-time setup. After this account is created, public registration is disabled.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Full name">
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input"
                placeholder="Jordan Blake"
              />
            </Field>
            <Field label="Email">
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="input"
                placeholder="admin@winnersacademy.com"
              />
            </Field>
            <Field label="Password">
              <input
                required
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="input"
                placeholder="At least 8 characters"
              />
            </Field>
            <Field label="Confirm password">
              <input
                required
                type="password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="input"
              />
            </Field>

            {error && <p className="text-sm text-danger-500">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-ink-900 text-white py-2.5 text-sm font-medium hover:bg-ink-800 transition-colors disabled:opacity-60"
            >
              {loading ? 'Creating account…' : 'Create administrator account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-ink-700 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
