import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

// Ordered longest-prefix-first so nested paths (e.g. /settings/database)
// still resolve to the right title without needing a data router's useMatches.
const TITLES = [
  { prefix: '/inbox', title: 'Inbox' },
  { prefix: '/contacts', title: 'Contacts' },
  { prefix: '/analytics', title: 'Analytics' },
  { prefix: '/ai-agent', title: 'AI Agent' },
  { prefix: '/templates', title: 'Templates' },
  { prefix: '/users', title: 'Users' },
  { prefix: '/audit-logs', title: 'Audit Logs' },
  { prefix: '/settings', title: 'Settings' },
  { prefix: '/profile', title: 'Profile' },
  { prefix: '/', title: 'Dashboard' },
];

function titleForPath(pathname) {
  if (pathname === '/') return 'Dashboard';
  const match = TITLES.find((t) => t.prefix !== '/' && pathname.startsWith(t.prefix));
  return match?.title || 'NSK';
}

export default function AppLayout() {
  const { pathname } = useLocation();
  const title = titleForPath(pathname);

  return (
    <div className="h-screen w-screen flex bg-paper overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title={title} />
        <main className="flex-1 min-h-0 overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
