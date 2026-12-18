import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search, MapPin, ChevronDown, LogOut, User, Calendar, Briefcase } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { CITIES, DESKTOP_NAV_LINKS } from '../../data/navigation';
import { getOptimizedImageUrl } from '../../utils/imagekit';
import NotificationBell from './NotificationBell';

function UserAvatar({ user, sizeClass = 'w-7 h-7' }) {
  const src = getOptimizedImageUrl(user?.profileImage, {
    width: 96,
    height: 96,
    crop: 'maintain_ratio',
    focus: 'face',
  });

  if (src) {
    return (
      <img
        src={src}
        alt={user?.name || 'User avatar'}
        className={`${sizeClass} rounded-full object-cover border border-[#C9A66B]/60 shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} rounded-full bg-[#171717] text-[#FFFFFF] text-xs font-medium flex items-center justify-center shrink-0`}
    >
      {user?.name?.charAt(0)?.toUpperCase() || 'U'}
    </span>
  );
}

export default function Header() {
  const { setDrawerOpen, setSearchOpen, selectedCity, setSelectedCity } = useApp();
  const { user, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountRef = useRef(null);
  const cityRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
      if (cityRef.current && !cityRef.current.contains(e.target)) {
        setCityMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const userRole = String(user?.role || '').toUpperCase();
  const roleDashboardLink =
    userRole === 'ADMIN'
      ? { label: 'Admin Dashboard', path: '/admin/dashboard' }
      : userRole === 'EVENT_MANAGER'
      ? { label: 'Manager Workspace', path: '/event-manager/dashboard' }
      : userRole === 'VENDOR'
      ? { label: 'Vendor Portal', path: '/vendor/dashboard' }
      : { label: 'My Events & Quotes', path: '/my-events' };

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-30 bg-[#F8F5EF]/95 backdrop-blur-md border-b border-[#EAE2D5]">
      {/* Mobile compact header */}
      <div className="lg:hidden h-14 px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#171717] hover:bg-[#EAE2D5]/70 cursor-pointer"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <Link
            to="/"
            className="font-serif text-xl font-medium tracking-tight text-[#171717] whitespace-nowrap shrink-0"
          >
            Utsava
          </Link>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search events, venues and vendors"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-[#171717] hover:bg-[#EAE2D5]/70 cursor-pointer"
          >
            <Search className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>

          <NotificationBell />

          {isAuthenticated ? (
        <Link
  to="/profile"
  aria-label="Open profile"
  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-[#EAE2D5]/70"
>
  <UserAvatar user={user} sizeClass="w-8 h-8" />
</Link>
          ) : (
            <Link
              to="/login"
              aria-label="Sign in"
              className="min-h-[36px] px-3 inline-flex items-center justify-center rounded-full border border-[#EAE2D5] bg-[#FFFFFF] text-xs font-medium text-[#171717] hover:border-[#C9A66B] whitespace-nowrap"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Desktop 3-Zone Top Bar */}
      <div className="hidden lg:flex max-w-7xl mx-auto h-16 px-6 items-center justify-between gap-4">
        <div className="flex items-center gap-5 min-w-0">
          <Link
            to="/"
            className="font-serif text-2xl font-medium tracking-tight text-[#171717] whitespace-nowrap shrink-0"
          >
            Utsava
          </Link>

          <nav className="flex items-center gap-4 overflow-x-auto no-scrollbar" aria-label="Primary navigation">
            {DESKTOP_NAV_LINKS.map((item) => {
              const active =
                item.path === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  aria-current={active ? 'page' : undefined}
                  className={`text-xs xl:text-sm whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
                    active
                      ? 'text-[#171717] font-semibold border-[#C9A66B]'
                      : 'text-[#77716A] border-transparent hover:text-[#171717]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="text-xs xl:text-sm text-[#77716A] hover:text-[#171717] whitespace-nowrap shrink-0 pb-0.5 border-b-2 border-transparent cursor-pointer"
            >
              More
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative" ref={cityRef}>
            <button
              type="button"
              onClick={() => setCityMenuOpen((o) => !o)}
              className="h-9 px-2 inline-flex items-center gap-1 text-xs font-medium text-[#77716A] hover:text-[#171717] rounded-md hover:bg-[#EAE2D5]/50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#C9A66B]" aria-hidden="true" />
              <span>{selectedCity}</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {cityMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-44 bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl py-1.5 shadow-lg z-40">
                {CITIES.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      setSelectedCity(city);
                      setCityMenuOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs transition-colors cursor-pointer ${
                      selectedCity === city
                        ? 'bg-[#F8F5EF] font-medium text-[#171717]'
                        : 'text-[#77716A] hover:bg-[#F8F5EF]/60 hover:text-[#171717]'
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search events, venues and vendors"
            className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#171717] hover:bg-[#EAE2D5]/70 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <NotificationBell />

          <Link
            to="/become-a-vendor"
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-md border border-[#C9A66B] bg-[#FFFFFF] text-[#171717] text-xs font-medium hover:bg-[#F8F5EF] transition-colors whitespace-nowrap shrink-0"
          >
            <Briefcase className="w-3.5 h-3.5 text-[#C9A66B]" aria-hidden="true" />
            <span>Become a Vendor</span>
          </Link>

          {isAuthenticated ? (
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                aria-expanded={accountMenuOpen}
                className="h-9 pl-1.5 pr-2.5 inline-flex items-center gap-2 rounded-full border border-[#EAE2D5] bg-[#FFFFFF] hover:border-[#C9A66B] transition-colors cursor-pointer"
              >
                <UserAvatar user={user} sizeClass="w-6 h-6" />
                <span className="text-xs font-medium text-[#171717] max-w-[84px] truncate">
                  {user.name?.split(' ')[0]}
                </span>
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-56 bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl py-1.5 shadow-lg z-40">
                  <div className="px-3.5 py-2 border-b border-[#EAE2D5]">
                    <p className="text-xs font-medium text-[#171717] truncate">
                      {user.name}
                    </p>
                    <p className="text-[11px] text-[#77716A]">
                      {userRole.replace(/_/g, ' ')}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-[#171717] hover:bg-[#F8F5EF]"
                  >
                    <User className="w-3.5 h-3.5 text-[#77716A]" aria-hidden="true" />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    to={roleDashboardLink.path}
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-[#171717] hover:bg-[#F8F5EF]"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#77716A]" aria-hidden="true" />
                    <span>{roleDashboardLink.label}</span>
                  </Link>
                  <Link
                    to="/saved"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-[#171717] hover:bg-[#F8F5EF]"
                  >
                    <span>Saved Items</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[#77716A] hover:text-[#171717] hover:bg-[#F8F5EF] border-t border-[#EAE2D5] mt-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="text-xs font-medium text-[#171717] hover:text-[#77716A] px-2.5 py-2 whitespace-nowrap shrink-0 transition-colors"
            >
              Log In
            </Link>
          )}

          <Link
            to="/plan"
            className="h-9 px-3.5 inline-flex items-center justify-center rounded-md bg-[#171717] text-[#FFFFFF] text-xs font-medium hover:bg-[#2b2b2b] transition-colors whitespace-nowrap shrink-0"
          >
            Get a Quote
          </Link>
        </div>
      </div>
    </header>
  );
}
