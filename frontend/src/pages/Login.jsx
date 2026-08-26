import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { GraduationCap } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-ink-900 px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 rounded-full bg-brass-500 flex items-center justify-center mb-4">
            <GraduationCap size={24} className="text-white" />
          </div>
          <div className="font-display text-3xl text-white">NSK</div>
          <div className="text-brass-400 text-xs tracking-wide mt-1">knowledge • Discipline • Success</div>
        </div>

        <div className="bg-white dark:bg-ink-800 rounded-2xl p-8 shadow-xl">
          <h1 className="font-display text-xl text-ink-900 dark:text-ink-50 mb-6">Sign in</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block">
              <span className="block text-xs font-medium text-ink-700 mb-1.5">Email</span>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-ink-700 mb-1.5">Password</span>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
              />
            </label>
            {error && <p className="text-sm text-danger-500">{error}</p>}
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
