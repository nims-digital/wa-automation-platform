import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './context/ToastContext';
import { RequireAuth, RequireAdmin, RedirectIfAuthed, RequireSetup } from './components/RouteGuards';
import AppLayout from './components/AppLayout';

import Setup from './pages/Setup';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Inbox from './pages/Inbox';
import Contacts from './pages/Contacts';
import Analytics from './pages/Analytics';
import AIAgentSettings from './pages/AIAgentSettings';
import Templates from './pages/Templates';
import Users from './pages/Users';
import AuditLogs from './pages/AuditLogs';
import Profile from './pages/Profile';
import SettingsLayout from './pages/settings/SettingsLayout';
import WhatsAppSettings from './pages/settings/WhatsAppSettings';
import DatabaseSettings from './pages/settings/DatabaseSettings';
import SecuritySettings from './pages/settings/SecuritySettings';

function withHandle(element, title) {
  return { element, handle: { title } };
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <Routes>
              <Route path="/setup" element={<RequireSetup><Setup /></RequireSetup>} />
              <Route path="/login" element={<RedirectIfAuthed><Login /></RedirectIfAuthed>} />

              <Route
                path="/"
                element={
                  <RequireAuth>
                    <AppLayout />
                  </RequireAuth>
                }
              >
                <Route index {...withHandle(<Dashboard />, 'Dashboard')} />
                <Route path="inbox" {...withHandle(<Inbox />, 'Inbox')} />
                <Route path="contacts" {...withHandle(<Contacts />, 'Contacts')} />
                <Route path="analytics" {...withHandle(<Analytics />, 'Analytics')} />
                <Route
                  path="ai-agent"
                  {...withHandle(
                    <RequireAdmin>
                      <AIAgentSettings />
                    </RequireAdmin>,
                    'AI Agent'
                  )}
                />
                <Route path="templates" {...withHandle(<Templates />, 'Templates')} />
                <Route
                  path="users"
                  {...withHandle(
                    <RequireAdmin>
                      <Users />
                    </RequireAdmin>,
                    'Users'
                  )}
                />
                <Route
                  path="audit-logs"
                  {...withHandle(
                    <RequireAdmin>
                      <AuditLogs />
                    </RequireAdmin>,
                    'Audit Logs'
                  )}
                />
                <Route
                  path="settings"
                  {...withHandle(
                    <RequireAdmin>
                      <SettingsLayout />
                    </RequireAdmin>,
                    'Settings'
                  )}
                >
                  <Route index element={<WhatsAppSettings />} />
                  <Route path="database" element={<DatabaseSettings />} />
                  <Route path="security" element={<SecuritySettings />} />
                </Route>
                <Route path="profile" {...withHandle(<Profile />, 'Profile')} />
              </Route>
            </Routes>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
