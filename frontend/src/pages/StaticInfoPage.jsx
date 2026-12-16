import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { eventService } from '../services/eventService';
import Button from '../components/common/Button';

export default function StaticInfoPage({ page }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useApp();

  const [vendorForm, setVendorForm] = useState({
    businessName: '',
    category: 'Venues',
    location: 'Indore, Madhya Pradesh',
    startingPrice: '',
    services: '',
    description: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState('');
  const [error, setError] = useState('');

  const [contactSent, setContactSent] = useState(false);

  const handleVendorSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await eventService.submitVendorApplication(vendorForm);
      setSubmittedMsg(res.message);
      showToast('Vendor partnership request received');
    } catch (err) {
      setError(err.message || 'Please sign in and verify all fields.');
    } finally {
      setSubmitting(false);
    }
  };

  if (page === 'become-a-vendor') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <p className="text-xs font-medium text-[#77716A] mb-2">
          Partner Network · Indore
        </p>
        <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#171717] leading-tight">
          Partner with Utsava as a Curated Service Provider.
        </h1>
        <p className="mt-4 text-sm sm:text-base text-[#77716A] leading-relaxed max-w-2xl">
          Utsava operates as a managed event-planning house. Rather than selling noisy leads, our Indore planning team works directly with reliable venues, caterers, florists, photographers, and production teams on real qualified celebrations.
        </p>

        <div className="mt-8 bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 sm:p-8">
          {!isAuthenticated ? (
            <div className="space-y-4">
              <h2 className="font-serif text-2xl text-[#171717]">
                Sign in to submit your business profile
              </h2>
              <p className="text-sm text-[#77716A]">
                Create an account or sign in first so our Indore curation desk can associate your submission with your profile. Approved partners receive access to the Vendor Dashboard.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Button to="/login" variant="primary">
                  Sign In
                </Button>
                <Button to="/register" variant="secondary">
                  Create Account
                </Button>
              </div>
            </div>
          ) : submittedMsg ? (
            <div className="space-y-4">
              <p className="font-serif text-2xl text-[#171717]">Application Received</p>
              <p className="text-sm text-[#77716A]">{submittedMsg}</p>
              <Button to="/profile" variant="primary">
                Go to Profile
              </Button>
            </div>
          ) : (
            <form onSubmit={handleVendorSubmit} className="space-y-4">
              <h2 className="font-serif text-2xl text-[#171717]">
                Submit Partner Information
              </h2>
              {error && (
                <div className="p-3.5 rounded-lg bg-[#FDF2F2] border border-[#E6C3C3] text-xs text-[#8A2C2C]">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1.5">
                    Business Name
                  </label>
                  <input
                    type="text"
                    required
                    value={vendorForm.businessName}
                    onChange={(e) => setVendorForm((p) => ({ ...p, businessName: e.target.value }))}
                    placeholder="e.g. Malwa Heritage Lawns"
                    className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm focus:outline-none focus:border-[#171717]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1.5">
                    Service Category
                  </label>
                  <select
                    value={vendorForm.category}
                    onChange={(e) => setVendorForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm focus:outline-none focus:border-[#171717]"
                  >
                    {['Venues', 'Catering', 'Decoration', 'Photography', 'Makeup', 'Entertainment', 'Transportation', 'Event Management'].map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1.5">
                    Indore Location / Neighbourhood
                  </label>
                  <input
                    type="text"
                    required
                    value={vendorForm.location}
                    onChange={(e) => setVendorForm((p) => ({ ...p, location: e.target.value }))}
                    className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm focus:outline-none focus:border-[#171717]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#171717] mb-1.5">
                    Indicative Starting Price (Optional)
                  </label>
                  <input
                    type="text"
                    value={vendorForm.startingPrice}
                    onChange={(e) => setVendorForm((p) => ({ ...p, startingPrice: e.target.value }))}
                    placeholder="e.g. ₹75,000 onwards"
                    className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#171717] mb-1.5">
                  Core Services Offered (comma separated)
                </label>
                <input
                  type="text"
                  value={vendorForm.services}
                  onChange={(e) => setVendorForm((p) => ({ ...p, services: e.target.value }))}
                  placeholder="Floral mandaps, Stage lighting, Reception tablescapes"
                  className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#171717] mb-1.5">
                  About Your Craft &amp; Experience
                </label>
                <textarea
                  rows={4}
                  required
                  value={vendorForm.description}
                  onChange={(e) => setVendorForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Share your capacity, style, and recent Indore celebrations..."
                  className="w-full p-3.5 rounded-md border border-[#E9E2D8] text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>

              <Button type="submit" variant="primary" size="lg" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit for Curation Review'}
              </Button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (page === 'contact') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <p className="text-xs font-medium text-[#77716A] mb-2">Indore Planning Desk</p>
        <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#171717]">
          Speak With Our Planning Team
        </h1>
        <p className="mt-4 text-sm sm:text-base text-[#77716A] leading-relaxed max-w-2xl">
          Have a specific date, multi-day family wedding, or corporate summit in mind? Visit our Indore desk or start a structured event brief directly.
        </p>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#171717]">Indore Studio</h2>
            <div className="text-sm text-[#77716A] space-y-2">
              <p className="text-[#171717] font-medium">Utsava Celebrations</p>
              <p>Scheme 54, Vijay Nagar, Indore, Madhya Pradesh 452010</p>
              <p>Hours: Tuesday – Sunday, 10:30 AM – 7:30 PM IST</p>
              <p>Email: concierge@utsava.in</p>
            </div>
            <Button to="/plan" variant="primary" className="w-full">
              <span>Start Multi-Step Event Brief</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6">
            {contactSent ? (
              <div className="py-6 space-y-3">
                <p className="font-serif text-2xl text-[#171717]">Note Received</p>
                <p className="text-sm text-[#77716A]">
                  Thank you for writing to our Indore desk. For faster venue and vendor shortlisting, submit a guided brief through Start Planning.
                </p>
                <Button to="/plan" variant="secondary">
                  Open Event Planner
                </Button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                }}
                className="space-y-3.5"
              >
                <h2 className="font-serif text-2xl text-[#171717]">Send a Quick Note</h2>
                <input
                  type="text"
                  required
                  placeholder="Your full name"
                  className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm focus:outline-none focus:border-[#171717]"
                />
                <input
                  type="email"
                  required
                  placeholder="Email address"
                  className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] text-sm focus:outline-none focus:border-[#171717]"
                />
                <textarea
                  rows={3}
                  required
                  placeholder="How can our planning team help?"
                  className="w-full p-3.5 rounded-md border border-[#E9E2D8] text-sm focus:outline-none focus:border-[#171717]"
                />
                <Button type="submit" variant="primary" className="w-full">
                  Send Message
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const CONTENT_MAP = {
    about: {
      kicker: 'About Utsava',
      title: 'Managed Event Planning, Reimagined for Indore.',
      lead: 'Utsava was created to replace fragmented vendor phone calls with visual discovery and one accountable planning team.',
      sections: [
        {
          heading: 'One Point of Contact',
          body: 'Whether you are hosting an intimate 40-guest anniversary in Palasia or a three-day family wedding on Bypass Road, one dedicated Utsava Event Manager guides your budget, curates dependable partners, and oversees celebration day.',
        },
        {
          heading: 'Human Verification First',
          body: 'Technology helps you discover inspiration, compare themes, and organise requirements — while our human Indore planning desk personally verifies every venue date, menu tasting, and vendor commitment.',
        },
      ],
    },
    'how-it-works': {
      kicker: 'Our Process',
      title: 'From First Moodboard to Celebration Day.',
      lead: 'A calm, four-step journey designed so families and organisations spend their energy celebrating rather than chasing vendors.',
      sections: [
        {
          heading: '01. Discover & Save Inspiration',
          body: 'Explore weddings, Haldi courtyards, milestone birthdays, and corporate setups. Save looks that reflect your taste directly to your account.',
        },
        {
          heading: '02. Share Your Event Brief',
          body: 'Use our 6-step planner to tell us your occasion, estimated date, Indore location preference, guest count, budget band, and required services.',
        },
        {
          heading: '03. Receive a Verified Custom Proposal',
          body: 'An Indore Event Manager reviews your brief, checks real availability with curated partners, and shares a clear, itemised proposal.',
        },
        {
          heading: '04. Managed Execution',
          body: 'Track milestones and pending tasks in My Events while our on-site team handles setup, vendor coordination, and guest hospitality.',
        },
      ],
    },
    privacy: {
      kicker: 'Legal',
      title: 'Privacy Policy',
      lead: 'How Utsava protects your account credentials, event enquiries, and personal information.',
      sections: [
        {
          heading: 'Account & Authentication Security',
          body: 'Passwords are encrypted with industry-standard bcrypt hashing and never stored in plaintext. Sessions use secure HTTP-only cookies and are never stored in browser localStorage.',
        },
        {
          heading: 'Event Brief Confidentiality',
          body: 'Your event enquiries, budgets, and contact details are accessible only to you and authorised Utsava planning personnel assigned to prepare your proposal.',
        },
      ],
    },
    terms: {
      kicker: 'Legal',
      title: 'Terms & Conditions',
      lead: 'Clear guidelines for using the Utsava event discovery and managed planning platform.',
      sections: [
        {
          heading: 'Enquiries vs. Confirmed Bookings',
          body: 'Submitting an event brief through Utsava constitutes a planning enquiry, not a confirmed booking or payment. Venue dates, vendor commitments, and pricing become binding only upon formal written proposal approval.',
        },
        {
          heading: 'Showcase Profiles',
          body: 'Demo showcase profiles illustrate representative celebration styles and estimates in Indore. Final selections are verified directly by your assigned Event Manager.',
        },
      ],
    },
  };

  const doc = CONTENT_MAP[page] || CONTENT_MAP.about;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <p className="text-xs font-medium text-[#77716A] mb-2">{doc.kicker}</p>
      <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#171717] leading-tight">
        {doc.title}
      </h1>
      <p className="mt-4 text-base text-[#77716A] leading-relaxed max-w-2xl">
        {doc.lead}
      </p>

      <div className="mt-10 space-y-6">
        {doc.sections.map((sec) => (
          <div
            key={sec.heading}
            className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-6 sm:p-7"
          >
            <h2 className="font-serif text-2xl font-medium text-[#171717]">
              {sec.heading}
            </h2>
            <p className="mt-2.5 text-sm sm:text-[15px] text-[#77716A] leading-relaxed">
              {sec.body}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-10 pt-8 border-t border-[#E9E2D8] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-[#77716A]">
          <Check className="w-4 h-4 text-[#C4A477]" />
          <span>Serving Indore, Madhya Pradesh</span>
        </div>
        <div className="flex items-center gap-3">
          <Button to="/plan" variant="primary">
            Start Planning
          </Button>
          <Link to="/explore" className="text-sm font-medium text-[#171717] underline underline-offset-4">
            Explore Inspiration
          </Link>
        </div>
      </div>
    </div>
  );
}
