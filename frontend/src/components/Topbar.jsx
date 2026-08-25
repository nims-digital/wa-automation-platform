import { Wifi, WifiOff, LogOut, Menu, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';

export default function Topbar({ title, onMenuClick }) {
  const { logout } = useAuth();
  const { connected } = useSocket();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="h-14 shrink-0 flex items-center justify-between px-3 sm:px-6 border-b border-ink-100 dark:border-ink-800 bg-white/70 dark:bg-ink-950/70 backdrop-blur">
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={onMenuClick}
          className="md:hidden shrink-0 w-9 h-9 -ml-1 rounded-lg flex items-center justify-center text-ink-700 dark:text-ink-100 hover:bg-ink-50 dark:hover:bg-ink-800/60"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <h1 className="font-display text-lg text-ink-900 dark:text-ink-50 truncate">{title}</h1>
      </div>
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <div
          className={`hidden sm:flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
            connected
              ? 'text-sage-700 border-sage-200 bg-sage-50 dark:text-sage-400 dark:border-sage-700 dark:bg-sage-900/30'
              : 'text-ink-600 border-ink-100 bg-ink-50 dark:text-ink-100/70 dark:border-ink-800 dark:bg-ink-800/40'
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
          onClick={toggleTheme}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-600 dark:text-ink-100/80 hover:bg-ink-50 dark:hover:bg-ink-800/60 transition-colors"
          aria-label="Toggle dark mode"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-ink-600 dark:text-ink-100/80 hover:text-ink-900 dark:hover:text-white transition-colors"
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">Log out</span>
        </button>
      </div>
    </header>
  );
}
