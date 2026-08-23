import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Inbox, Users2, BarChart3, Bot, FileText,
  ShieldCheck, ScrollText, Settings, UserCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/inbox', label: 'Inbox', icon: Inbox },
  { to: '/contacts', label: 'Contacts', icon: Users2 },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/ai-agent', label: 'AI Agent', icon: Bot, adminOnly: true },
  { to: '/templates', label: 'Templates', icon: FileText },
  { to: '/users', label: 'Users', icon: ShieldCheck, adminOnly: true },
  { to: '/audit-logs', label: 'Audit Logs', icon: ScrollText, adminOnly: true },
  { to: '/settings', label: 'Settings', icon: Settings, adminOnly: true },
];

export default function Sidebar() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'administrator';

  return (
    <aside className="w-60 shrink-0 h-full bg-ink-900 text-ink-50 flex flex-col">
      <div className="px-5 py-6 border-b border-ink-800">
        <div className="font-display text-2xl tracking-tight">NSK</div>
        <div className="text-[11px] text-ink-100/70 mt-0.5 leading-snug">
          The Winner's Academy
          <br />
          <span className="text-brass-400 tracking-wide">knowledge • Discipline • Success</span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {NAV.filter((item) => !item.adminOnly || isAdmin).map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive ? 'bg-ink-800 text-white' : 'text-ink-100/80 hover:bg-ink-800/60 hover:text-white'
              }`
            }
          >
            <Icon size={17} strokeWidth={1.75} />
            {label}
          </NavLink>
        ))}
      </nav>

      <NavLink
        to="/profile"
        className={({ isActive }) =>
          `mx-2 mb-3 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm border-t border-ink-800 pt-4 ${
            isActive ? 'bg-ink-800' : 'hover:bg-ink-800/60'
          }`
        }
      >
        <UserCircle size={20} className="text-brass-400" />
        <div className="min-w-0">
          <div className="truncate font-medium">{user?.name}</div>
          <div className="text-[11px] capitalize text-ink-100/60">{user?.role}</div>
        </div>
      </NavLink>
    </aside>
  );
}
