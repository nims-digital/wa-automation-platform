import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RequireAuth({ children }) {
  const { user, loading, needsSetup } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (needsSetup) return <Navigate to="/setup" replace />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export function RequireAdmin({ children }) {
  const { user } = useAuth();
  if (user?.role !== 'administrator') return <Navigate to="/" replace />;
  return children;
}

export function RedirectIfAuthed({ children }) {
  const { user, loading, needsSetup } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (needsSetup) return <Navigate to="/setup" replace />;
  if (user) return <Navigate to="/" replace />;
  return children;
}

// For the /setup route itself: only block it once setup is already done
// (redirect to /login) or the user is already signed in (redirect to /).
// Do NOT redirect to /setup here — that would loop back onto this same route.
export function RequireSetup({ children }) {
  const { user, loading, needsSetup } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) return <Navigate to="/" replace />;
  if (!needsSetup) return <Navigate to="/login" replace />;
  return children;
}

function FullScreenLoader() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-ink-900">
      <div className="font-display text-2xl text-white animate-pulse">NSK</div>
    </div>
  );
}
