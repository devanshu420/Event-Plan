import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  MailCheck,
  Smartphone,
  Bell,
  LogOut,
  CheckCheck,
  MapPin,
  Mail,
  Phone,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { eventService } from '../services/eventService';
import { getOptimizedImageUrl } from '../utils/imagekit';
import Button from '../components/common/Button';
import ImageUploader from '../components/common/ImageUploader';

export default function Profile() {
  const { user, vendorProfile, updateProfile, updateProfileImage, logout } = useAuth();
  const { showToast } = useApp();
  const navigate = useNavigate();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || 'Orai',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        city: user.city || 'Orai',
      });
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
      showToast('Profile updated');
    } catch (err) {
      showToast(err.message || 'Could not update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoUploaded = async (result) => {
    await updateProfileImage(result.url, result.fileId || '');
    showToast('Profile photo updated');
  };

  const handlePhotoRemove = async () => {
    try {
      await updateProfileImage('', '');
      showToast('Profile photo removed');
    } catch (err) {
      showToast(err.message || 'Could not remove profile photo', 'error');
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

  const avatarSrc = getOptimizedImageUrl(user?.profileImage, {
    width: 240,
    height: 240,
    crop: 'maintain_ratio',
    focus: 'face',
  });

  const unreadNotifications = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-12 pb-24 md:pb-12 space-y-6 sm:space-y-8">
      {/* Profile Hero Summary */}
      <section className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[#C9A66B] bg-[#EAE2D5] flex items-center justify-center shrink-0">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={user?.name || 'User avatar'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-serif text-2xl sm:text-3xl font-medium text-[#171717]">
                  {user?.name?.charAt(0)?.toUpperCase() || <UserIcon className="w-7 h-7" />}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F8F5EF] border border-[#EAE2D5] text-[11px] font-medium text-[#77716A]">
                {role.replace(/_/g, ' ')} Account
              </span>
              <h1 className="mt-1.5 font-serif text-2xl sm:text-3xl font-medium text-[#171717] truncate">
                {user?.name}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#77716A]">
                <span className="inline-flex items-center gap-1 truncate">
                  <Mail className="w-3.5 h-3.5 text-[#C9A66B]" aria-hidden="true" />
                  <span className="truncate">{user?.email}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#C9A66B]" aria-hidden="true" />
                  <span>{user?.phone}</span>
                </span>
                {user?.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#C9A66B]" aria-hidden="true" />
                    <span>{user.city}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button to={workspacePath} variant="primary">
              Open My Workspace
            </Button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/');
              }}
              className="min-h-[44px] px-4 rounded-md border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#F8F5EF] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>

      {/* Verification Status Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-4 flex items-start gap-3">
          <MailCheck
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              user?.isEmailVerified ? 'text-[#2E6F40]' : 'text-[#C9A66B]'
            }`}
            aria-hidden="true"
          />
          <div>
            <p className="text-xs font-semibold text-[#171717]">Email Verification</p>
            <p className="text-xs text-[#77716A] mt-0.5">
              {user?.isEmailVerified ? 'Verified' : 'Verification pending'}
            </p>
            {!user?.isEmailVerified && (
              <Link
                to={`/verify-email?email=${encodeURIComponent(user?.email || '')}`}
                className="mt-1.5 inline-block text-xs font-medium underline"
              >
                Verify Email Now
              </Link>
            )}
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-4 flex items-start gap-3">
          <Smartphone
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              user?.isMobileVerified ? 'text-[#2E6F40]' : 'text-[#C9A66B]'
            }`}
            aria-hidden="true"
          />
          <div>
            <p className="text-xs font-semibold text-[#171717]">Mobile Verification</p>
            <p className="text-xs text-[#77716A] mt-0.5">
              {user?.isMobileVerified
                ? 'Verified via WhatsApp OTP login'
                : 'Sign in once via WhatsApp OTP to verify'}
            </p>
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-4 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#171717] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold text-[#171717]">Account Status</p>
            <p className="text-xs text-[#77716A] mt-0.5">
              {user?.accountStatus || 'ACTIVE'}
              {vendorProfile ? ` · Vendor: ${vendorProfile.approvalStatus}` : ''}
            </p>
          </div>
        </div>
      </section>

      {/* Profile Photo & Personal Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        <section className="lg:col-span-5 bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="font-serif text-xl text-[#171717]">Profile Photo</h2>
            <p className="text-xs text-[#77716A] mt-1">
              Upload or replace your portrait photo. Stored securely on ImageKit.
            </p>
          </div>

          <ImageUploader
            value={user?.profileImage || ''}
            fileId={user?.profileImageFileId || ''}
            folder="profile"
            category="Profile"
            label=""
            hint="JPG, PNG, or WebP up to 5MB. Preview before saving."
            previewVariant="avatar"
            onUploaded={handlePhotoUploaded}
            onRemove={user?.profileImage ? handlePhotoRemove : undefined}
          />
        </section>

        <section className="lg:col-span-7 bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-5 sm:p-6">
          <h2 className="font-serif text-xl text-[#171717] mb-1">Personal Details</h2>
          <p className="text-xs text-[#77716A] mb-5">
            Keep your contact information and preferred city up to date for event coordination.
          </p>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label htmlFor="p-name" className="block text-xs font-medium text-[#171717] mb-1">
                Full Name
              </label>
              <input
                id="p-name"
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full h-11 px-3.5 rounded-lg border border-[#EAE2D5] bg-[#FFFFFF] text-sm focus:outline-none focus:border-[#171717]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="p-phone" className="block text-xs font-medium text-[#171717] mb-1">
                  Mobile Number
                </label>
                <input
                  id="p-phone"
                  type="tel"
                  required
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#EAE2D5] bg-[#FFFFFF] text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>
              <div>
                <label htmlFor="p-city" className="block text-xs font-medium text-[#171717] mb-1">
                  City
                </label>
                <input
                  id="p-city"
                  type="text"
                  required
                  value={profileForm.city}
                  onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#EAE2D5] bg-[#FFFFFF] text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>
            </div>

            <div className="pt-1">
              <Button type="submit" variant="primary" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </section>
      </div>

      {/* Recent Notifications Feed */}
      <section className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#C9A66B]" aria-hidden="true" />
            <h2 className="font-serif text-xl text-[#171717]">Recent Notifications</h2>
            {unreadNotifications > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#C9A66B]/20 text-[#171717] text-[11px] font-semibold">
                {unreadNotifications} unread
              </span>
            )}
          </div>
          {unreadNotifications > 0 && (
            <button
              type="button"
              onClick={async () => {
                await eventService.markAllNotificationsRead();
                setNotifications((prev) =>
                  prev.map((x) => ({ ...x, readAt: x.readAt || new Date().toISOString() }))
                );
              }}
              className="text-xs font-medium text-[#171717] hover:text-[#77716A] inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5 text-[#C9A66B]" aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="text-xs text-[#77716A] py-4">No notifications logged yet.</p>
        ) : (
          <div className="divide-y divide-[#EAE2D5]">
            {notifications.slice(0, 10).map((n) => (
              <div
                key={n.id || n._id}
                className={`py-3.5 px-2 -mx-2 rounded-lg flex items-start justify-between gap-4 ${
                  !n.readAt ? 'bg-[#F8F5EF]/80' : ''
                }`}
              >
                <div className="min-w-0">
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
                        prev.map((x) =>
                          (x.id || x._id) === (n.id || n._id)
                            ? { ...x, readAt: new Date().toISOString() }
                            : x
                        )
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
      </section>
    </div>
  );
}
