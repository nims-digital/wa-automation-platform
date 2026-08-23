import { Wifi, WifiOff, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useNavigate } from 'react-router-dom';

export default function Topbar({ title, onMenuClick }) {
  const { logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="h-14 shrink-0 flex items-center justify-between px-3 sm:px-6 border-b border-ink-100 bg-white/70 backdrop-blur">
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={onMenuClick}
          className="md:hidden shrink-0 w-9 h-9 -ml-1 rounded-lg flex items-center justify-center text-ink-700 hover:bg-ink-50"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <h1 className="font-display text-lg text-ink-900 truncate">{title}</h1>
      </div>
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <div
          className={`hidden sm:flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
            connected ? 'text-sage-700 border-sage-200 bg-sage-50' : 'text-ink-600 border-ink-100 bg-ink-50'
          }`}
          title={connected ? 'Live updates connected' : 'Reconnecting…'}
        >
          {connected ? <Wifi size={13} /> : <WifiOff size={13} />}
          {connected ? 'Live' : 'Reconnecting'}
        </div>
        <div
          className={`sm:hidden w-2 h-2 rounded-full ${connected ? 'bg-sage-500' : 'bg-ink-300'}`}
          title={connected ? 'Live' : 'Reconnecting'}
        />
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-ink-600 hover:text-ink-900 transition-colors"
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    </header>
  );
}