import { ArrowRight } from 'lucide-react';
import SectionHeading from '../common/SectionHeading';
import Button from '../common/Button';

const STEPS = [
  {
    number: '01',
    title: 'Tell us about your event',
    description:
      'Share your occasion, approximate date, guest count, and preferred Indore neighbourhoods through a quick guided brief.',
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 border-t border-[#E9E2D8] reveal-section">
        <SectionHeading
          kicker="The Managed Experience"
          title="How Utsava Works"
          subtitle="A single dedicated planning team — not an overwhelming directory of unverified listings."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 flex flex-col justify-between"
            >
              <div>
                <span className="font-serif text-2xl text-[#C4A477] tabular-nums">
                  {step.number}.
                </span>
                <h3 className="mt-3 font-serif text-xl font-medium text-[#171717] leading-snug">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm text-[#77716A] leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 reveal-section">
        <div className="bg-[#171717] text-[#FFFFFF] rounded-2xl px-6 py-12 sm:px-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <p className="text-xs text-[#C4A477] mb-3">
              Indore Planning Concierge
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-medium leading-tight">
              Your celebration deserves something special.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#FFFFFF]/75 leading-relaxed">
              Submit your event brief in under three minutes. No obligation or upfront payment — our team reviews your vision and prepares a personalised proposal.
            </p>
          </div>
          <div className="shrink-0">
            <Button to="/plan" variant="champagne" size="lg">
              <span>Plan Your Event</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
