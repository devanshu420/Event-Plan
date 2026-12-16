import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout';
import Button from '../components/common/Button';
import { authService } from '../services/authService';
import { useApp } from '../context/AppContext';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useApp();

  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.resetPassword({ token, password, confirmPassword });
      showToast(res.message || 'Password updated');
      navigate('/login', { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Set New Password"
      subtitle="Updating your password will invalidate prior active sessions and send security alerts."
    >
      {errorMsg && (
        <div role="alert" className="mb-4 p-3 rounded-lg bg-[#8A2C2C]/10 border border-[#8A2C2C]/30 text-xs text-[#8A2C2C]">
          {errorMsg}
        </div>
      )}

      {!token ? (
        <div className="space-y-4 text-center">
          <p className="text-sm text-[#77716A]">Missing or invalid reset token.</p>
          <Button to="/forgot-password" variant="primary" className="w-full">
            Request New Reset Link
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="rp-pass" className="block text-xs font-medium text-[#171717] mb-1">
              New Password
            </label>
            <input
              id="rp-pass"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
            />
            <p className="mt-1 text-[11px] text-[#77716A]">
              At least 8 chars, including uppercase, lowercase, and a number.
            </p>
          </div>
          <div>
            <label htmlFor="rp-confirm" className="block text-xs font-medium text-[#171717] mb-1">
              Confirm New Password
            </label>
            <input
              id="rp-confirm"
              type="password"
              autoComplete="new-password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
            />
          </div>
          <Button type="submit" variant="primary" disabled={loading} className="w-full">
            {loading ? 'Updating Password...' : 'Update Password'}
          </Button>
          <div className="text-center pt-2">
            <Link to="/login" className="text-xs text-[#77716A] underline">
              Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
