import { ArrowRight } from 'lucide-react';
import SectionHeading from '../common/SectionHeading';
import Button from '../common/Button';

const STEPS = [
  {
    number: '01',
    title: 'Tell us about your event',
    description:
      'Share your occasion, approximate date, guest count, and preferred Orai neighbourhoods through a quick guided brief.',
  },
  {
    number: '02',
    title: 'Discover suitable ideas & services',
    description:
      'Save wedding mandaps, birthday themes, and service concepts while our team shortlists real venues and professionals.',
  },
  {
    number: '03',
    title: 'Receive a customised plan',
    description:
      'Your dedicated Utsava event manager verifies availability, pricing, and logistics before presenting a transparent proposal.',
  },
  {
    number: '04',
    title: 'Enjoy your celebration',
    description:
      'Relax with your guests while our on-site planning team orchestrates every vendor, timeline, and hospitality detail.',
  },
];

export default function HowItWorks() {
  return (
    <>
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-10 sm:py-16 border-t border-[#EAE2D5] reveal-section">
        <SectionHeading
          kicker="The Managed Experience"
          title="How Utsava Works"
          subtitle="A single dedicated planning team — not an overwhelming directory of unverified listings."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 sm:p-6 flex flex-col justify-between"
            >
              <div>
                <span className="font-serif text-2xl text-[#C9A66B] tabular-nums">
                  {step.number}.
                </span>
                <h3 className="mt-2.5 sm:mt-3 font-serif text-lg sm:text-xl font-medium text-[#171717] leading-snug">
                  {step.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-[#77716A] leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-12 reveal-section">
        <div className="bg-[#171717] text-[#FFFFFF] rounded-2xl px-5 py-9 sm:px-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
          <div className="max-w-xl">
            <p className="text-xs text-[#C9A66B] mb-2.5 sm:mb-3">
              Orai Planning Concierge
            </p>
            <h2 className="font-serif text-2xl sm:text-4xl font-medium leading-tight">
              Your celebration deserves something special.
            </h2>
            <p className="mt-2.5 sm:mt-3 text-xs sm:text-base text-[#FFFFFF]/75 leading-relaxed">
              Submit your event brief in under three minutes. No obligation or upfront payment — our team reviews your vision and prepares a personalised proposal.
            </p>
          </div>
          <div className="shrink-0">
            <Button to="/plan" variant="champagne" size="lg" className="w-full sm:w-auto">
              <span>Plan Your Event</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
