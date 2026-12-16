import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import AuthLayout from '../components/auth/AuthLayout';
import Button from '../components/common/Button';

export default function AdminSetup() {
  const { claimInitialAdmin } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState({ loading: true, adminClaimed: false, requiresPasscode: false });
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    passcode: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    authService
      .getBootstrapStatus()
      .then((res) =>
        setStatus({
          loading: false,
          adminClaimed: Boolean(res.adminClaimed),
          requiresPasscode: Boolean(res.requiresPasscode),
        })
      )
      .catch(() => setStatus({ loading: false, adminClaimed: false, requiresPasscode: false }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await claimInitialAdmin(form);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not complete administrator setup.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Initial Administrator Setup"
      subtitle="Claim the first Utsava Admin account once. After setup completes, this route locks automatically and role assignments are managed inside the Admin Dashboard."
      footer={
        <Link to="/login" className="font-medium text-[#171717] underline underline-offset-4">
          Back to Sign In
        </Link>
      }
    >
      {status.loading ? (
        <p className="text-sm text-[#77716A] py-6 text-center">Checking setup status...</p>
      ) : status.adminClaimed ? (
        <div className="space-y-4">
          <p className="text-sm text-[#171717] font-medium">
            Administrator setup is already locked.
          </p>
          <p className="text-xs text-[#77716A] leading-relaxed">
            An administrator account already exists for this workspace. Sign in with your Admin credentials to manage roles, Event Managers, and Vendor listings.
          </p>
          <Button to="/login" variant="primary" size="lg" className="w-full">
            Sign In as Admin
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#FDF2F2] border border-[#E6C3C3] text-xs text-[#8A2C2C]"
            >
              {error}
            </div>
          )}

          {status.requiresPasscode && (
            <div>
              <label htmlFor="admin-passcode" className="block text-xs font-medium text-[#171717] mb-1.5">
                Server Setup Passcode
              </label>
              <input
                id="admin-passcode"
                type="password"
                value={form.passcode}
                onChange={(e) => setForm((p) => ({ ...p, passcode: e.target.value }))}
                placeholder="Configured ADMIN_BOOTSTRAP_PASSCODE"
                className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm text-[#171717] focus:outline-none focus:border-[#171717]"
              />
            </div>
          )}

          <div>
            <label htmlFor="admin-name" className="block text-xs font-medium text-[#171717] mb-1.5">
              Administrator Full Name
            </label>
            <input
              id="admin-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Raghav Verma"
              className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm text-[#171717] focus:outline-none focus:border-[#171717]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#171717] mb-1.5">
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="founder@utsava.in"
                className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm text-[#171717] focus:outline-none focus:border-[#171717]"
              />
            </div>
            <div>
              <label htmlFor="admin-phone" className="block text-xs font-medium text-[#171717] mb-1.5">
                Phone Number
              </label>
              <input
                id="admin-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 98260 00001"
                className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm text-[#171717] focus:outline-none focus:border-[#171717]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-[#171717] mb-1.5">
              Strong Password
            </label>
            <input
              id="admin-password"
              type="password"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Min 8 chars, upper, lower & number"
              className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm text-[#171717] focus:outline-none focus:border-[#171717]"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-full">
            {submitting ? 'Claiming Admin Account...' : 'Create Administrator Account'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
