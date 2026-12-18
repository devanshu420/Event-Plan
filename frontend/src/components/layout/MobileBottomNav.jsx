import { Link, useLocation } from 'react-router-dom';
import { Home, Compass, Plus, Heart, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { getOptimizedImageUrl } from '../../utils/imagekit';

export default function MobileBottomNav() {
  const location = useLocation();
  const { savedItems } = useApp();
  const { user, isAuthenticated } = useAuth();

  const items = [
    { label: 'Home', to: '/', icon: Home, match: (p) => p === '/' },
    {
      label: 'Explore',
      to: '/explore',
      icon: Compass,
      match: (p) =>
        p.startsWith('/explore') ||
        p.startsWith('/events') ||
        p.startsWith('/services') ||
        p.startsWith('/vendor') ||
        p.startsWith('/venues'),
    },
    { label: 'Quote', to: '/plan', icon: Plus, isPlan: true, match: (p) => p.startsWith('/plan') },
    { label: 'Saved', to: '/saved', icon: Heart, count: savedItems.length, match: (p) => p.startsWith('/saved') },
    {
      label: isAuthenticated ? 'Profile' : 'Sign In',
      to: isAuthenticated ? '/profile' : '/login',
      icon: User,
      isProfile: true,
      match: (p) =>
        p.startsWith('/profile') ||
        p.startsWith('/my-events') ||
        p.startsWith('/login') ||
        p.startsWith('/register') ||
        p.includes('/dashboard'),
    },
  ];

  const profileAvatar = isAuthenticated
    ? getOptimizedImageUrl(user?.profileImage, { width: 64, height: 64, focus: 'face' })
    : '';

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#EAE2D5] pb-safe shadow-[0_-4px_20px_rgba(23,23,23,0.05)]"
    >
      <div className="grid grid-cols-5 items-center h-16 max-w-lg mx-auto px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.match(location.pathname);

          if (item.isPlan) {
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                aria-label="Get a Quote and Start Planning"
                className="flex flex-col items-center justify-center min-h-[48px]"
              >
                <span
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all border shadow-xs ${
                    active
                      ? 'bg-[#C9A66B] text-[#171717] border-[#C9A66B]'
                      : 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                  }`}
                >
                  <Icon className="w-[19px] h-[19px]" strokeWidth={2.2} aria-hidden="true" />
                </span>
                <span
                  className={`text-[10px] mt-0.5 font-medium ${
                    active ? 'text-[#171717] font-semibold' : 'text-[#77716A]'
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[48px] transition-colors ${
                active ? 'text-[#171717]' : 'text-[#77716A]'
              }`}
            >
              <span className="relative flex items-center justify-center">
                {item.isProfile && profileAvatar ? (
                  <img
                    src={profileAvatar}
                    alt=""
                    className={`w-6 h-6 rounded-full object-cover border ${
                      active ? 'border-[#C9A66B] ring-1 ring-[#C9A66B]' : 'border-[#EAE2D5]'
                    }`}
                  />
                ) : (
                  <Icon
                    className="w-[21px] h-[21px]"
                    strokeWidth={active ? 2.2 : 1.75}
                    aria-hidden="true"
                  />
                )}
                {item.count > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#C9A66B] text-[#171717] text-[9px] font-bold flex items-center justify-center">
                    {item.count > 9 ? '9+' : item.count}
                  </span>
                )}
              </span>
              <span
                className={`text-[10px] mt-1 tracking-tight ${
                  active ? 'font-semibold text-[#171717]' : 'font-medium text-[#77716A]'
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
