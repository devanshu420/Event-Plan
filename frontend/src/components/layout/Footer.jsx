import { Link } from 'react-router-dom';
import { DRAWER_SECTIONS } from '../../data/navigation';

export default function Footer() {
  return (
    <footer className="bg-[#171717] text-[#F8F5EF] mt-14 sm:mt-20 pb-24 md:pb-12">
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#FFFFFF]/12">
          <div className="lg:col-span-4">
            <Link
              to="/"
              className="font-serif text-2xl font-medium tracking-tight text-[#FFFFFF]"
            >
              Utsava
            </Link>
            <p className="mt-3 text-sm text-[#FFFFFF]/70 leading-relaxed max-w-sm">
              Complete event management and wedding planning connecting families with venues, caterers, decorators, tent providers, waiters, photographers, and event professionals.
            </p>
            <div className="mt-5">
              <Link
                to="/become-a-vendor"
                className="inline-flex items-center justify-center h-10 px-4 rounded-md bg-[#C9A66B] text-[#171717] text-xs font-semibold hover:bg-[#d1b48c] transition-colors"
              >
                Become a Vendor Partner
              </Link>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold text-[#FFFFFF]/90 mb-3.5">
              Celebration Categories
            </h3>
            <ul className="space-y-2 text-sm text-[#FFFFFF]/70">
              {DRAWER_SECTIONS.events.map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className="hover:text-[#FFFFFF] transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold text-[#FFFFFF]/90 mb-3.5">
              Explore Platform
            </h3>
            <ul className="space-y-2 text-sm text-[#FFFFFF]/70">
              {DRAWER_SECTIONS.services.map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className="hover:text-[#FFFFFF] transition-colors">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold text-[#FFFFFF]/90 mb-3.5">
              Company &amp; Partners
            </h3>
            <ul className="space-y-2 text-sm text-[#FFFFFF]/70">
              <li><Link to="/about" className="hover:text-[#FFFFFF]">About Us</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#FFFFFF]">How It Works</Link></li>
              <li><Link to="/contact" className="hover:text-[#FFFFFF]">Contact / Get a Quote</Link></li>
              <li><Link to="/become-a-vendor" className="hover:text-[#FFFFFF] text-[#C9A66B]">Become a Vendor</Link></li>
              <li><Link to="/privacy" className="hover:text-[#FFFFFF]">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#FFFFFF]">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#FFFFFF]/55">
          <p>© {new Date().getFullYear()} Utsava Celebrations. All rights reserved.</p>
          <p>Orai · Konch · Jalaun · Ait</p>
        </div>
      </div>
    </footer>
  );
}
