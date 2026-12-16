import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search, MapPin, ChevronDown, LogOut, User, Calendar, Briefcase } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { CITIES, DESKTOP_NAV_LINKS } from '../../data/navigation';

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
    <header className="sticky top-0 z-30 bg-[#F7F3EC]/95 backdrop-blur-md border-b border-[#E9E2D8]">
      {/* Mobile compact bar */}
      <div className="lg:hidden h-14 px-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[#171717] hover:bg-[#E9E2D8]/50 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link
            to="/"
            className="font-serif text-xl font-medium tracking-tight text-[#171717] whitespace-nowrap shrink-0"
          >
            Utsava
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            to="/become-a-vendor"
            className="text-[11px] font-medium px-2.5 py-1.5 rounded-md border border-[#C4A477] text-[#171717] bg-[#FFFFFF] whitespace-nowrap"
          >
            Become a Vendor
          </Link>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search events, venues and vendors"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-md text-[#171717] hover:bg-[#E9E2D8]/50 cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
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
                  className={`text-xs xl:text-sm whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b ${
                    active
                      ? 'text-[#171717] font-medium border-[#C4A477]'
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
              className="text-xs xl:text-sm text-[#77716A] hover:text-[#171717] whitespace-nowrap shrink-0 pb-0.5 border-b border-transparent cursor-pointer"
            >
              More
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="relative" ref={cityRef}>
            <button
              type="button"
              onClick={() => setCityMenuOpen((o) => !o)}
              className="h-9 px-2 inline-flex items-center gap-1 text-xs font-medium text-[#77716A] hover:text-[#171717] rounded-md hover:bg-[#E9E2D8]/40 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#C4A477]" aria-hidden="true" />
              <span>{selectedCity}</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {cityMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-44 bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl py-1.5 shadow-sm z-40">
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
                        ? 'bg-[#F7F3EC] font-medium text-[#171717]'
                        : 'text-[#77716A] hover:bg-[#F7F3EC]/60 hover:text-[#171717]'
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
            className="w-9 h-9 inline-flex items-center justify-center rounded-md text-[#171717] hover:bg-[#E9E2D8]/50 transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <Link
            to="/become-a-vendor"
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-md border border-[#C4A477] bg-[#FFFFFF] text-[#171717] text-xs font-medium hover:bg-[#F7F3EC] transition-colors whitespace-nowrap shrink-0"
          >
            <Briefcase className="w-3.5 h-3.5 text-[#C4A477]" aria-hidden="true" />
            <span>Become a Vendor</span>
          </Link>

          {isAuthenticated ? (
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountMenuOpen((o) => !o)}
                className="h-9 pl-1.5 pr-2.5 inline-flex items-center gap-2 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] hover:border-[#C4A477] transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-[#171717] text-[#FFFFFF] text-xs font-medium flex items-center justify-center">
                  {user.name?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                <span className="text-xs font-medium text-[#171717] max-w-[84px] truncate">
                  {user.name?.split(' ')[0]}
                </span>
              </button>

              {accountMenuOpen && (
                <div className="absolute right-0 mt-1.5 w-56 bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl py-1.5 shadow-sm z-40">
                  <div className="px-3.5 py-2 border-b border-[#E9E2D8]">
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
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-[#171717] hover:bg-[#F7F3EC]"
                  >
                    <User className="w-3.5 h-3.5 text-[#77716A]" />
                    <span>Profile &amp; Security</span>
                  </Link>
                  <Link
                    to={roleDashboardLink.path}
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-[#171717] hover:bg-[#F7F3EC]"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#77716A]" />
                    <span>{roleDashboardLink.label}</span>
                  </Link>
                  <Link
                    to="/saved"
                    onClick={() => setAccountMenuOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2 text-xs text-[#171717] hover:bg-[#F7F3EC]"
                  >
                    <span>Saved Items</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[#77716A] hover:text-[#171717] hover:bg-[#F7F3EC] border-t border-[#E9E2D8] mt-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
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
