import { NavLink, Outlet } from 'react-router-dom';

const TABS = [
  { to: '/settings', label: 'WhatsApp', end: true },
  { to: '/settings/database', label: 'Database' },
  { to: '/settings/security', label: 'Security' },
];

export default function SettingsLayout() {
  return (
    <div className="h-full overflow-y-auto p-6 max-w-3xl">
      <div className="flex gap-1 border-b border-ink-100 mb-5">
        {TABS.map((t) => (
          <NavLink
            key={t.to}
            to={t.to}
            end={t.end}
            className={({ isActive }) =>
              `px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                isActive ? 'border-brass-600 text-ink-900' : 'border-transparent text-ink-600 hover:text-ink-900'
              }`
            }
          >
            {t.label}
          </NavLink>
        ))}
      </div>
      <Outlet />
    </div>
  );
}
