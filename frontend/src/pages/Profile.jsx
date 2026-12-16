import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, MailCheck, Smartphone, Bell, KeyRound, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { authService } from '../services/authService';
import { eventService } from '../services/eventService';
import Button from '../components/common/Button';

export default function Profile() {
  const { user, vendorProfile, updateProfile, logout } = useAuth();
  const { showToast } = useApp();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || 'Indore',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || '', phone: user.phone || '', city: user.city || 'Indore' });
      eventService
        .getMyNotifications()
        .then((res) => setNotifications(res.notifications || []))
        .catch(() => {});
    }
  }, [user]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateProfile(profileForm);
      showToast('Profile saved');
    } catch (err) {
      showToast(err.message || 'Could not update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }
    setSavingPw(true);
    try {
      const res = await authService.changePassword(pwForm);
      showToast(res.message || 'Password updated');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(err.message || 'Password change failed', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  const role = String(user?.role || '').toUpperCase();
  const workspacePath =
    role === 'ADMIN'
      ? '/admin/dashboard'
      : role === 'VENDOR'
      ? '/vendor/dashboard'
      : role === 'EVENT_MANAGER'
      ? '/event-manager/dashboard'
      : '/my-events';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E9E2D8]">
        <div>
          <p className="text-xs font-medium text-[#77716A]">{role.replace(/_/g, ' ')} Account</p>
          <h1 className="mt-1 font-serif text-3xl text-[#171717]">{user?.name}</h1>
          <p className="text-xs text-[#77716A] mt-1">{user?.email} · {user?.phone}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button to={workspacePath} variant="primary">
            Open My Workspace
          </Button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="h-10 px-4 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#F7F3EC] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Verification Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-4 flex items-start gap-3">
          <MailCheck className={`w-5 h-5 shrink-0 ${user?.isEmailVerified ? 'text-[#2E6F40]' : 'text-[#C4A477]'}`} />
          <div>
            <p className="text-xs font-semibold text-[#171717]">Email Verification</p>
            <p className="text-xs text-[#77716A] mt-0.5">
              {user?.isEmailVerified ? 'Verified via Nodemailer' : 'Verification pending'}
            </p>
            {!user?.isEmailVerified && (
              <Link to={`/verify-email?email=${encodeURIComponent(user?.email || '')}`} className="mt-1.5 inline-block text-xs font-medium underline">
                Verify Email Now
              </Link>
            )}
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-4 flex items-start gap-3">
          <Smartphone className={`w-5 h-5 shrink-0 ${user?.isMobileVerified ? 'text-[#2E6F40]' : 'text-[#C4A477]'}`} />
          <div>
            <p className="text-xs font-semibold text-[#171717]">Mobile Verification</p>
            <p className="text-xs text-[#77716A] mt-0.5">
              {user?.isMobileVerified
                ? 'Verified via WhatsApp OTP login'
                : 'Sign in once via WhatsApp OTP to verify'}
            </p>
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#171717] shrink-0" />
          <div>
            <p className="text-xs font-semibold text-[#171717]">Account Status</p>
            <p className="text-xs text-[#77716A] mt-0.5">
              {user?.accountStatus || 'ACTIVE'}
              {vendorProfile ? ` · Vendor: ${vendorProfile.approvalStatus}` : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Profile Edit */}
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6">
          <h2 className="font-serif text-xl text-[#171717] mb-4">Personal Details</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label htmlFor="p-name" className="block text-xs font-medium mb-1">Full Name</label>
              <input id="p-name" type="text" value={profileForm.name} onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
            </div>
            <div>
              <label htmlFor="p-phone" className="block text-xs font-medium mb-1">Mobile Number</label>
              <input id="p-phone" type="tel" value={profileForm.phone} onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
            </div>
            <div>
              <label htmlFor="p-city" className="block text-xs font-medium mb-1">City</label>
              <input id="p-city" type="text" value={profileForm.city} onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
            </div>
            <Button type="submit" variant="primary" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </div>

        {/* Change Password */}
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <KeyRound className="w-4 h-4 text-[#C4A477]" />
            <h2 className="font-serif text-xl text-[#171717]">Change Password</h2>
          </div>
          <p className="text-xs text-[#77716A] mb-4">
            Updating your password invalidates older sessions and dispatches email and WhatsApp security alerts.
          </p>
          <form onSubmit={handleChangePassword} className="space-y-3.5">
            <div>
              <label htmlFor="cp-curr" className="block text-xs font-medium mb-1">Current Password</label>
              <input id="cp-curr" type="password" required value={pwForm.currentPassword} onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
            </div>
            <div>
              <label htmlFor="cp-new" className="block text-xs font-medium mb-1">New Password</label>
              <input id="cp-new" type="password" required value={pwForm.newPassword} onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
            </div>
            <div>
              <label htmlFor="cp-conf" className="block text-xs font-medium mb-1">Confirm New Password</label>
              <input id="cp-conf" type="password" required value={pwForm.confirmPassword} onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
            </div>
            <Button type="submit" variant="secondary" disabled={savingPw}>
              {savingPw ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </div>
      </div>

      {/* Notifications Feed */}
      <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-4 h-4 text-[#C4A477]" />
          <h2 className="font-serif text-xl text-[#171717]">Recent Notifications</h2>
        </div>
        {notifications.length === 0 ? (
          <p className="text-xs text-[#77716A]">No notifications logged yet.</p>
        ) : (
          <div className="divide-y divide-[#E9E2D8]">
            {notifications.slice(0, 10).map((n) => (
              <div key={n.id || n._id} className="py-3 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#171717]">{n.subject}</p>
                  <p className="text-xs text-[#77716A] mt-0.5">{n.message}</p>
                  <p className="text-[11px] text-[#77716A] mt-1">
                    {n.channel} · {n.status} · {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                {!n.readAt && (
                  <button
                    type="button"
                    onClick={async () => {
                      await eventService.markNotificationRead(n.id || n._id);
                      setNotifications((prev) =>
                        prev.map((x) => ((x.id || x._id) === (n.id || n._id) ? { ...x, readAt: new Date() } : x))
                      );
                    }}
                    className="text-xs underline text-[#171717] shrink-0 cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
