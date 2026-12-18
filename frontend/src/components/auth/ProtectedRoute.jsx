import { Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../common/Button';

export default function ProtectedRoute({ children, roles = [] }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-5">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#E9E2D8] border-t-[#171717] rounded-full animate-spin mx-auto" />
          <p className="mt-3 text-sm text-[#77716A]">Verifying your session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user && user.isEmailVerified === false) {
    return (
      <Navigate
        to={`/verify-email?email=${encodeURIComponent(user.email || '')}`}
        state={{ from: location }}
        replace
      />
    );
  }

  const normalizedAllowed = roles.map((r) => String(r).toUpperCase());
  const userRole = String(user?.role || '').toUpperCase();

  if (normalizedAllowed.length > 0 && !normalizedAllowed.includes(userRole)) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20 text-center">
        <p className="text-xs font-medium text-[#77716A]">Access Restricted</p>
        <h1 className="mt-2 font-serif text-3xl text-[#171717]">
          This workspace requires a different role.
        </h1>
        <p className="mt-3 text-sm text-[#77716A] leading-relaxed">
          You are currently signed in as{' '}
          <span className="text-[#171717] font-medium">
            {userRole.replace(/_/g, ' ')}
          </span>
          . Permissions are enforced by the backend for your security.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button to="/profile" variant="primary">
            Go to Profile
          </Button>
          <Link to="/" className="text-sm font-medium text-[#77716A] hover:text-[#171717] px-3 py-2">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
