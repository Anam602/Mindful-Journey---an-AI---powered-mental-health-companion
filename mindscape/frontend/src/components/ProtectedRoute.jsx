import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-pulse text-sage-700 font-display text-xl">Loading…</div>
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;
  return children;
}
