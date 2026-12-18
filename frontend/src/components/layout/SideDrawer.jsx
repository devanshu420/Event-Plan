import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X, ChevronRight, User as UserIcon } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { DRAWER_SECTIONS } from '../../data/navigation';
import { getOptimizedImageUrl } from '../../utils/imagekit';

export default function SideDrawer() {
  const { drawerOpen, setDrawerOpen, selectedCity } = useApp();
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const dialogRef = useRef(null);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, setDrawerOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (drawerOpen && !dialog.open) {
      dialog.showModal();
    } else if (!drawerOpen && dialog.open) {
      dialog.close();
    }
  }, [drawerOpen]);

  const userRole = String(user?.role || '').toUpperCase();
  const dashboardRoute =
    userRole === 'ADMIN'
      ? '/admin/dashboard'
      : userRole === 'EVENT_MANAGER'
      ? '/event-manager/dashboard'
      : userRole === 'VENDOR'
      ? '/vendor/dashboard'
      : '/my-events';

  const isActive = (path) => location.pathname === path;

  return (
    <dialog
      ref={dialogRef}
      aria-label="Navigation menu"
      onCancel={(e) => {
        e.preventDefault();
        setDrawerOpen(false);
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          setDrawerOpen(false);
        }
      }}
      className="m-0 p-0 h-dvh max-h-none w-[86vw] max-w-[340px] bg-[#FFFFFF] border-r border-[#E9E2D8] text-[#171717]"
    >
      <div className="h-full flex flex-col">
        <div className="px-5 py-4 border-b border-[#E9E2D8] flex items-center justify-between">
          <div>
            <Link
              to="/"
              onClick={() => setDrawerOpen(false)}
              className="font-serif text-xl font-medium tracking-tight text-[#171717]"
            >
              Utsava
            </Link>
            <p className="text-xs text-[#77716A] mt-0.5">
              Celebrations &amp; Weddings · {selectedCity}
            </p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[#171717] hover:bg-[#F7F3EC] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {isAuthenticated ? (
            <div className="pb-4 border-b border-[#E9E2D8]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#F8F5EF] border border-[#EAE2D5] overflow-hidden flex items-center justify-center text-sm font-medium text-[#171717] shrink-0">
                  {user.profileImage ? (
                    <img
                      src={getOptimizedImageUrl(user.profileImage, { width: 96, height: 96, focus: 'face' })}
                      alt={user.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user.name?.charAt(0)?.toUpperCase() || <UserIcon className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#171717] truncate">{user.name}</p>
                  <p className="text-xs text-[#77716A]">{userRole.replace(/_/g, ' ')}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-3 text-xs">
                <Link
                  to={dashboardRoute}
                  onClick={() => setDrawerOpen(false)}
                  className="font-medium text-[#171717] underline underline-offset-4"
                >
                  Open Workspace
                </Link>
                <span className="text-[#E9E2D8]" aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    setDrawerOpen(false);
                  }}
                  className="text-[#77716A] hover:text-[#171717] cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="pb-4 border-b border-[#E9E2D8] flex items-center gap-2.5">
              <Link
                to="/login"
                onClick={() => setDrawerOpen(false)}
                className="flex-1 min-h-[44px] flex items-center justify-center text-sm font-medium rounded-md border border-[#E9E2D8] text-[#171717] hover:bg-[#F7F3EC]"
              >
                Log In
              </Link>
              <Link
                to="/register"
                onClick={() => setDrawerOpen(false)}
                className="flex-1 min-h-[44px] flex items-center justify-center text-sm font-medium rounded-md bg-[#171717] text-[#FFFFFF] hover:bg-[#2b2b2b]"
              >
                Sign Up
              </Link>
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-[#77716A] mb-2">Events</p>
            <ul className="space-y-0.5">
              {DRAWER_SECTIONS.events.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={() => setDrawerOpen(false)}
                    className={`min-h-[42px] px-2.5 rounded-lg flex items-center justify-between text-sm ${
                      isActive(item.path) ? 'bg-[#F7F3EC] font-semibold' : 'hover:bg-[#F7F3EC]/70'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronRight className="w-4 h-4 text-[#77716A]" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-medium text-[#77716A] mb-2">Discovery &amp; Services</p>
            <ul className="space-y-0.5">
              {DRAWER_SECTIONS.services.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={() => setDrawerOpen(false)}
                    className={`min-h-[42px] px-2.5 rounded-lg flex items-center justify-between text-sm ${
                      isActive(item.path) ? 'bg-[#F7F3EC] font-semibold' : 'hover:bg-[#F7F3EC]/70'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronRight className="w-4 h-4 text-[#77716A]" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-medium text-[#77716A] mb-2">Platform</p>
            <ul className="space-y-0.5">
              {DRAWER_SECTIONS.other.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={() => setDrawerOpen(false)}
                    className={`min-h-[42px] px-2.5 rounded-lg flex items-center justify-between text-sm ${
                      isActive(item.path) ? 'bg-[#F7F3EC] font-semibold' : 'hover:bg-[#F7F3EC]/70'
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronRight className="w-4 h-4 text-[#77716A]" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="p-4 border-t border-[#E9E2D8] bg-[#F7F3EC]/60 space-y-2">
          <Link
            to="/plan"
            onClick={() => setDrawerOpen(false)}
            className="w-full min-h-[44px] flex items-center justify-center rounded-md bg-[#171717] text-[#FFFFFF] text-sm font-medium"
          >
            Start Planning / Get a Quote
          </Link>
          <Link
            to="/become-a-vendor"
            onClick={() => setDrawerOpen(false)}
            className="w-full min-h-[42px] flex items-center justify-center rounded-md border border-[#C4A477] bg-[#FFFFFF] text-[#171717] text-xs font-medium"
          >
            Become a Vendor Partner
          </Link>
        </div>
      </div>
    </dialog>
  );
}
