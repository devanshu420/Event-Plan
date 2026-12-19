import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight, Search } from 'lucide-react';
import { MEDIA } from '../../data/media';
import { useApp } from '../../context/AppContext';
import { getOptimizedImageUrl } from '../../utils/imagekit';
import Button from '../common/Button';

export default function HeroSection({ banner = null, siteContent = null }) {
  const containerRef = useRef(null);
  const { setSearchOpen, selectedCity } = useApp();

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 16,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const heroImage = banner?.imageUrl || MEDIA.heroWedding;
  const heroSrc = getOptimizedImageUrl(heroImage, { width: 1600, quality: 82 });
  const headline = banner?.title || siteContent?.heroHeadline || 'Make Every Celebration Unforgettable.';
  const subheading =
    banner?.subtitle ||
    siteContent?.heroSubheading ||
    'Plan weddings, family celebrations, and special events with the right venues, vendors, services, and expert coordination — all in one place.';
  const kicker = banner?.kicker || `${selectedCity} & Expanding Cities · Event & Wedding Platform`;

  return (
    <section
      ref={containerRef}
      className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-7 pb-8 sm:pb-12"
    >
      <div className="relative rounded-2xl overflow-hidden bg-[#171717] min-h-[420px] sm:min-h-[540px] lg:min-h-[580px] flex items-end shadow-sm">
        <img
          src={heroSrc}
          alt={headline}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#171717]/95 via-[#171717]/50 to-[#171717]/15"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full p-5 sm:p-10 lg:p-14 flex flex-col lg:flex-row lg:items-end justify-between gap-6 sm:gap-8">
          <div className="max-w-2xl">
            <p className="hero-stagger text-[11px] sm:text-xs font-medium tracking-wide text-[#C9A66B] mb-2 sm:mb-3">
              {kicker}
            </p>
            <h1
              className="hero-stagger font-serif font-medium text-[#FFFFFF] leading-[1.08] tracking-tight"
              style={{ fontSize: 'clamp(1.85rem, 1.15rem + 3vw, 3.4rem)' }}
            >
              {headline}
            </h1>
            <p className="hero-stagger mt-3 sm:mt-4 text-xs sm:text-base text-[#FFFFFF]/85 leading-relaxed max-w-xl">
              {subheading}
            </p>

            <div className="hero-stagger mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
              <Button to={banner?.ctaLink || '/plan'} variant="light" size="lg" className="w-full sm:w-auto justify-center">
                <span>{banner?.ctaLabel || 'Get a Quote / Start Planning'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
              <div className="grid grid-cols-2 sm:flex gap-2.5 sm:gap-3">
                <Button to={banner?.secondaryCtaLink || '/packages'} variant="lightOutline" size="md" className="justify-center">
                  {banner?.secondaryCtaLabel || 'Packages'}
                </Button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="min-h-[44px] px-3.5 sm:px-4 rounded-md border border-[#FFFFFF]/35 bg-[#171717]/30 backdrop-blur-xs text-[#FFFFFF] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#FFFFFF]/15 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">Search Venues</span>
                </button>
              </div>
            </div>
          </div>

          <div className="hero-stagger hidden lg:block max-w-xs border-t border-[#FFFFFF]/20 pt-4 text-xs text-[#FFFFFF]/80 leading-relaxed space-y-2">
            <p>Connecting customers with verified venues, caterers, decorators, lighting, photography, and wedding planners across Orai, Konch, Jalaun, and Ait.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
