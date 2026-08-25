import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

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
];

function titleForPath(pathname) {
  if (pathname === '/') return 'Dashboard';
  const match = TITLES.find((t) => pathname.startsWith(t.prefix));
  return match?.title || 'NSK';
}

export default function AppLayout() {
  const { pathname } = useLocation();
  const title = titleForPath(pathname);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="h-screen w-screen flex bg-paper dark:bg-ink-950 overflow-hidden relative">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Backdrop for mobile drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-ink-950/40 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <Topbar title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 min-h-0 overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
