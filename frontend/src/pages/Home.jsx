import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ShieldCheck, Layers, Calculator, Sparkles, ArrowRight } from 'lucide-react';
import { catalogService } from '../services/catalogService';
import { useApp } from '../context/AppContext';
import EventStories from '../components/home/EventStories';
import HeroSection from '../components/home/HeroSection';
import TrendingEvents from '../components/home/TrendingEvents';
import ServiceCategories from '../components/home/ServiceCategories';
import PopularNearYou from '../components/home/PopularNearYou';
import InspirationCollections from '../components/home/InspirationCollections';
import HowItWorks from '../components/home/HowItWorks';
import Button from '../components/common/Button';
import SectionHeading from '../components/common/SectionHeading';

gsap.registerPlugin(ScrollTrigger);

export default function Home() {
  const pageRef = useRef(null);
  const { selectedCity } = useApp();
  const [homepage, setHomepage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    catalogService
      .getHomepage(selectedCity || 'Orai')
      .then((res) => {
        if (active) setHomepage(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCity]);

  useEffect(() => {
    if (loading) return undefined;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      gsap.utils.toArray('.reveal-section').forEach((section) => {
        gsap.from(section, {
          y: 22,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 88%',
            once: true,
          },
        });
      });
    }, pageRef);

    return () => ctx.revert();
  }, [loading]);

  const sectionsMap = new Map((homepage?.sections || []).map((s) => [s.sectionKey, s]));
  const isSectionVisible = (key) => {
    if (!homepage?.sections || homepage.sections.length === 0) return true;
    return sectionsMap.has(key) ? sectionsMap.get(key).isVisible !== false : true;
  };

  const heroBanner = (homepage?.banners || []).find((b) => b.placement === 'HERO') || null;
  const weddingFunctions = homepage?.weddingFunctions || [];

  return (
    <div ref={pageRef}>
      <EventStories stories={homepage?.stories || []} />
      <HeroSection banner={heroBanner} siteContent={homepage?.siteContent} />

      {isSectionVisible('trending_events') && (
        <TrendingEvents
          items={homepage?.trendingEvents || []}
          sectionConfig={sectionsMap.get('trending_events')}
        />
      )}

      {isSectionVisible('services') && (
        <ServiceCategories
          categories={homepage?.categories || []}
          sectionConfig={sectionsMap.get('services')}
        />
      )}

      {/* Wedding Functions Discovery (12 Ceremonies from MongoDB) */}
      {weddingFunctions.length > 0 && (
        <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-12 border-t border-[#EAE2D5] reveal-section">
          <SectionHeading
            kicker="Ceremony-Wise Discovery"
            title="Find Vendors by Wedding Function"
            subtitle="Explore specialists mapped to each of the 12 traditional wedding functions — from Roka and Haldi to Pheras and Griha Pravesh."
            actionLabel="Browse All Vendors"
            actionTo="/vendors"
          />
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-2">
            {weddingFunctions.map((fn) => (
              <Link
                key={fn.slug || fn.id}
                to={`/vendors?functionSlug=${encodeURIComponent(fn.slug)}`}
                className="shrink-0 min-h-[42px] px-4 rounded-full bg-[#FFFFFF] border border-[#EAE2D5] hover:border-[#C9A66B] text-xs font-medium text-[#171717] inline-flex items-center gap-2 transition-colors"
              >
                <span>{fn.name}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#C9A66B]" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {isSectionVisible('popular_near_orai') && (
        <PopularNearYou
          vendors={homepage?.popularNearOrai || []}
          kicker={sectionsMap.get('popular_near_orai')?.kicker || `${selectedCity} Local Discovery`}
          title={sectionsMap.get('popular_near_orai')?.title || `Popular Near ${selectedCity}`}
          subtitle={sectionsMap.get('popular_near_orai')?.subtitle}
          actionLabel={sectionsMap.get('popular_near_orai')?.actionLabel || 'View All Partners'}
          actionTo={sectionsMap.get('popular_near_orai')?.actionTo || '/vendors'}
          maxMobile={sectionsMap.get('popular_near_orai')?.maxMobileItems || 4}
          maxDesktop={sectionsMap.get('popular_near_orai')?.maxDesktopItems || 6}
        />
      )}

      {isSectionVisible('featured_vendors') && (homepage?.featuredVendors || []).length > 0 && (
        <PopularNearYou
          vendors={homepage?.featuredVendors || []}
          kicker={sectionsMap.get('featured_vendors')?.kicker || 'Curated Marketplace'}
          title={sectionsMap.get('featured_vendors')?.title || 'Featured Wedding Partners'}
          subtitle={sectionsMap.get('featured_vendors')?.subtitle}
          actionLabel="Explore Featured"
          actionTo="/vendors?sort=featured"
          maxMobile={sectionsMap.get('featured_vendors')?.maxMobileItems || 4}
          maxDesktop={sectionsMap.get('featured_vendors')?.maxDesktopItems || 6}
        />
      )}

      {(homepage?.topRatedVendors || []).length > 0 && (
        <PopularNearYou
          vendors={homepage?.topRatedVendors || []}
          kicker="Verified Reviews"
          title="Top-Rated Vendors"
          subtitle="Businesses earning the highest verified customer ratings from completed celebrations."
          actionLabel="View Top Rated"
          actionTo="/vendors?sort=rating_desc"
          maxMobile={4}
          maxDesktop={6}
        />
      )}

      {isSectionVisible('collections') && (
        <InspirationCollections
          collections={homepage?.collections || []}
          sectionConfig={sectionsMap.get('collections')}
        />
      )}

      {/* Packages & Custom Builder Spotlight */}
      <section className="reveal-section max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-5 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
          <div className="max-w-xl">
            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-[#C9A66B]">
              Transparent Starting Points
            </p>
            <h2 className="mt-2 font-serif text-2xl sm:text-4xl font-medium text-[#171717]">
              Ready-Made Wedding Packages &amp; Custom Builder
            </h2>
            <p className="mt-2.5 sm:mt-3 text-xs sm:text-sm text-[#77716A] leading-relaxed">
              Explore Essential, Classic, Premium, Luxury, and Micro/Village packages — or configure venue, tent, stage, food, waiters, and transport interactively with live server-validated estimates.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 shrink-0">
            <Button to="/packages" variant="primary" size="lg" className="w-full sm:w-auto">
              Explore Packages
            </Button>
            <Button to="/packages/custom-builder" variant="secondary" size="lg" className="w-full sm:w-auto">
              Open Custom Builder
            </Button>
          </div>
        </div>
      </section>

      <HowItWorks />

      {/* Why Choose Us */}
      <section className="reveal-section max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="mb-6 sm:mb-8">
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-[#C9A66B]">Why Choose Utsava</p>
          <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl font-medium text-[#171717]">
            Verified Coordination Without Hidden Surprises
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {[
            {
              icon: ShieldCheck,
              title: 'Admin-Verified Vendors',
              desc: 'Only approved and active vendors appear in public listings with transparent capabilities.',
            },
            {
              icon: Calculator,
              title: 'Itemized Quotations',
              desc: 'Versioned quotations retain full revision history, exclusions, taxes, and terms.',
            },
            {
              icon: Layers,
              title: 'Multi-Function Events',
              desc: 'Haldi, Mehendi, Sangeet, Wedding, and Reception managed under one parent celebration.',
            },
            {
              icon: Sparkles,
              title: 'Availability Safeguards',
              desc: 'Enquiries never over-promise; final confirmation rechecks date and resource reservations.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-4 sm:p-5">
                <Icon className="w-5 h-5 text-[#C9A66B]" aria-hidden="true" />
                <h3 className="mt-2.5 sm:mt-3 font-serif text-base sm:text-lg text-[#171717]">{item.title}</h3>
                <p className="mt-1.5 text-xs text-[#77716A] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Become a Vendor & Get a Quote Dual CTA */}
      <section className="reveal-section max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-[#171717] text-[#FFFFFF] rounded-2xl p-6 sm:p-9 flex flex-col justify-between gap-5">
            <div>
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-[#C9A66B]">
                For Event Professionals
              </p>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium">
                Become a Vendor Partner
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-[#FFFFFF]/75 leading-relaxed">
                Venues, caterers, tent houses, waiter teams, decorators, lighting, photographers, makeup artists, and fleet operators — apply for curated onboarding.
              </p>
            </div>
            <div>
              <Button to="/become-a-vendor" variant="light" className="w-full sm:w-auto">
                Apply as a Vendor
              </Button>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-6 sm:p-9 flex flex-col justify-between gap-5">
            <div>
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-[#77716A]">
                Start Your Celebration
              </p>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-medium text-[#171717]">
                Ready for a Custom Quotation?
              </h2>
              <p className="mt-2 text-xs sm:text-sm text-[#77716A] leading-relaxed">
                Share your preferred dates, city, guest count, and required services. Our planning team coordinates real vendor availability and responds with an itemized quote.
              </p>
            </div>
            <div>
              <Button to="/plan" variant="primary" className="w-full sm:w-auto">
                Get a Quote
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
