import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Protected route (B-09): guests are sent to the sign-up page and come back here after logging in.
export default function RequireAuth({ children }) {
  const { status } = useAuth();
  const location = useLocation();

  // Wait for the session restore, so logged-in users are not redirected on reload
  if (status === 'loading') return null;

  if (status === 'guest') {
    return <Navigate to="/create" state={{ from: location }} replace />;
  }

  return children;
}
