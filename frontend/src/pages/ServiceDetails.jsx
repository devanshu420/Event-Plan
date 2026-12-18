import { useParams, Link } from 'react-router-dom';
import { Check, ArrowRight } from 'lucide-react';
import { SERVICE_CATEGORIES } from '../data/services';
import { DEMO_VENDORS } from '../data/vendors';
import SectionHeading from '../components/common/SectionHeading';
import VendorCard from '../components/common/VendorCard';
import Button from '../components/common/Button';
import { getOptimizedImageUrl } from '../utils/imagekit';

export default function ServiceDetails() {
  const { serviceSlug } = useParams();
  const service =
    SERVICE_CATEGORIES.find((s) => s.slug === serviceSlug) || SERVICE_CATEGORIES[0];

  const matchingVendors = DEMO_VENDORS.filter(
    (v) => v.serviceSlug === service.slug
  );
  const showcaseVendors =
    matchingVendors.length > 0 ? matchingVendors : DEMO_VENDORS.slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Service Category Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-5 mb-8 border-b border-[#E9E2D8]">
        {SERVICE_CATEGORIES.map((item) => {
          const active = item.slug === service.slug;
          return (
            <Link
              key={item.slug}
              to={`/services/${item.slug}`}
              className={`min-h-[40px] px-4 inline-flex items-center text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                  : 'bg-[#FFFFFF] text-[#77716A] border-[#E9E2D8] hover:text-[#171717]'
              }`}
            >
              {item.name}
            </Link>
          );
        })}
      </div>

      {/* Split Editorial Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch pb-14 border-b border-[#E9E2D8]">
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#77716A] mb-2.5">
              Managed Event Services · Orai
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#171717] leading-tight">
              {service.fullTitle}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#77716A] leading-relaxed max-w-xl">
              {service.shortDesc}
            </p>

            <div className="mt-7 p-5 rounded-xl bg-[#FFFFFF] border border-[#E9E2D8]">
              <p className="text-xs font-semibold text-[#171717] mb-3">
                What Utsava Manages For You
              </p>
              <ul className="space-y-2.5">
                {service.included.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-[#171717]">
                    <Check className="w-4 h-4 text-[#C4A477] mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-7 space-y-3">
            <p className="text-xs text-[#77716A]">
              Our event team will help you choose and coordinate the right professionals for your celebration.
            </p>
            <Button
              to={`/plan?service=${encodeURIComponent(service.name)}`}
              variant="primary"
              size="lg"
            >
              <span>Request {service.name} Proposal</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[300px] rounded-2xl overflow-hidden border border-[#E9E2D8] bg-[#E9E2D8]">
            <img
              src={getOptimizedImageUrl(service.image, { width: 960 })}
              alt={service.fullTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Orai Showcase */}
      <section className="pt-12">
        <SectionHeading
          kicker="Orai Demo Showcase"
          title={`Representative ${service.name} Partners`}
          subtitle="All partners are vetted and coordinated directly by your Utsava event manager after confirming your date and guest count."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {showcaseVendors.map((v) => (
            <VendorCard key={v.slug} vendor={v} />
          ))}
        </div>
      </section>
    </div>
  );
}
