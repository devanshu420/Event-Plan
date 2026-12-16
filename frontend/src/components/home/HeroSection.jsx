import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight, Search } from 'lucide-react';
import { MEDIA } from '../../data/media';
import { useApp } from '../../context/AppContext';
import Button from '../common/Button';

export default function HeroSection() {
  const containerRef = useRef(null);
  const { setSearchOpen, selectedCity } = useApp();

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={containerRef}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-10 sm:pb-14"
    >
      <div className="relative rounded-2xl overflow-hidden bg-[#171717] min-h-[470px] sm:min-h-[550px] lg:min-h-[600px] flex items-end">
        <img
          src={MEDIA.heroWedding}
          alt="Candlelit heritage courtyard wedding mandap"
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#171717]/92 via-[#171717]/45 to-[#171717]/15"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full p-6 sm:p-10 lg:p-14 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-2xl">
            <p className="hero-stagger text-xs font-medium tracking-wide text-[#C4A477] mb-3">
              {selectedCity} &amp; Expanding Cities · Event &amp; Wedding Platform
            </p>
            <h1 className="hero-stagger font-serif text-3xl sm:text-5xl lg:text-[3.4rem] font-medium text-[#FFFFFF] leading-[1.08] tracking-tight">
              Make Every Celebration Unforgettable.
            </h1>
            <p className="hero-stagger mt-4 text-sm sm:text-base text-[#FFFFFF]/85 leading-relaxed max-w-xl">
              Plan weddings, family celebrations, and special events with the right venues, vendors, services, and expert coordination — all in one place.
            </p>

            <div className="hero-stagger mt-6 flex flex-wrap items-center gap-3">
              <Button to="/plan" variant="light" size="lg">
                <span>Get a Quote / Start Planning</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
              <Button to="/packages" variant="lightOutline" size="lg">
                Packages &amp; Builder
              </Button>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="h-12 px-4 rounded-md border border-[#FFFFFF]/30 text-[#FFFFFF] text-xs font-medium inline-flex items-center gap-2 hover:bg-[#FFFFFF]/10 cursor-pointer"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>Search Venues &amp; Vendors</span>
              </button>
            </div>
          </div>

          <div className="hero-stagger hidden lg:block max-w-xs border-t border-[#FFFFFF]/20 pt-4 text-xs text-[#FFFFFF]/80 leading-relaxed space-y-2">
            <p>Connecting customers with venues, caterers, decorators, tent providers, waiters, photographers, makeup artists, and fleet partners.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
