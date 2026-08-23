import { Wifi, WifiOff, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useNavigate } from 'react-router-dom';

export default function Topbar({ title }) {
  const { logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="h-14 shrink-0 flex items-center justify-between px-6 border-b border-ink-100 bg-white/70 backdrop-blur">
      <h1 className="font-display text-lg text-ink-900">{title}</h1>
      <div className="flex items-center gap-4">
        <div
          className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
            connected ? 'text-sage-700 border-sage-200 bg-sage-50' : 'text-ink-600 border-ink-100 bg-ink-50'
          }`}
          title={connected ? 'Live updates connected' : 'Reconnecting…'}
        >
          {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
          {connected ? 'Live' : 'Reconnecting'}
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-ink-600 hover:text-ink-900 transition-colors"
        >
          <LogOut size={15} />
          Log out
        </button>
      </div>
    </header>
  );
}
