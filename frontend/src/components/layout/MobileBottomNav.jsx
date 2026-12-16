import { Link, useLocation } from 'react-router-dom';
import { Home, Compass, Plus, Heart, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function MobileBottomNav() {
  const location = useLocation();
  const { savedItems } = useApp();

  const items = [
    { label: 'Home', to: '/', icon: Home, match: (p) => p === '/' },
    {
      label: 'Explore',
      to: '/explore',
      icon: Compass,
      match: (p) => p.startsWith('/explore') || p.startsWith('/events') || p.startsWith('/services') || p.startsWith('/vendor'),
    },
    { label: 'Plan', to: '/plan', icon: Plus, isPlan: true, match: (p) => p.startsWith('/plan') },
    { label: 'Saved', to: '/saved', icon: Heart, count: savedItems.length, match: (p) => p.startsWith('/saved') },
    {
      label: 'Profile',
      to: '/profile',
      icon: User,
      match: (p) =>
        p.startsWith('/profile') ||
        p.startsWith('/my-events') ||
        p.startsWith('/login') ||
        p.startsWith('/register') ||
        p.includes('/dashboard'),
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#E9E2D8] pb-safe"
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
                aria-label="Start Planning"
                className="flex flex-col items-center justify-center min-h-[48px]"
              >
                <span
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors border ${
                    active
                      ? 'bg-[#C4A477] text-[#171717] border-[#C4A477]'
                      : 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                  }`}
                >
                  <Icon className="w-[19px] h-[19px]" strokeWidth={2.2} />
                </span>
                <span
                  className={`text-[10px] mt-0.5 font-medium ${
                    active ? 'text-[#171717]' : 'text-[#77716A]'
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
              className={`relative flex flex-col items-center justify-center min-h-[48px] transition-colors ${
                active ? 'text-[#171717]' : 'text-[#77716A]'
              }`}
            >
              <span className="relative">
                <Icon
                  className="w-[21px] h-[21px]"
                  strokeWidth={active ? 2.2 : 1.75}
                />
                {item.count > 0 && (
                  <span className="sr-only">{item.count} saved</span>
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
