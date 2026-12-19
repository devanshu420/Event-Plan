import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { eventService } from '../services/eventService';
import Button from '../components/common/Button';

const EVENT_TYPES = [
  'Wedding',
  'Engagement',
  'Birthday',
  'Anniversary',
  'Reception',
  'Baby Shower',
  'Corporate Event',
  'Private Party',
  'Other Celebrations',
];

const SERVICE_OPTIONS = [
  'Venues',
  'Catering / Food',
  'Waiters / Serving Staff',
  'Decoration & Mandap',
  'Tent & Seating',
  'Lighting & Sound',
  'Photography & Video',
  'Makeup Artist',
  'Transportation',
];

export default function EventPlanner() {
  const { user, isAuthenticated } = useAuth();
  const { selectedCity, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submittedEnquiry, setSubmittedEnquiry] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    vendorId: searchParams.get('vendorId') || '',
    vendorName: searchParams.get('vendorName') || '',
    listingId: searchParams.get('listingId') || '',
    weddingFunctionId: searchParams.get('weddingFunctionId') || '',
    city: searchParams.get('city') || selectedCity || 'Orai',
    location: searchParams.get('venue') || '',
    eventType: searchParams.get('type') || 'Wedding',
    title: '',
    preferredDate: '',
    alternativeDate: '',
    flexibleRange: '',
    numberOfFunctions: 2,
    approximateTimings: 'Evening',
    totalGuests: 200,
    adults: 170,
    children: 30,
    mealPreferences: ['Vegetarian'],
    accommodationNeeds: false,
    accommodationRooms: 0,
    transportRequirements: false,
    selectedServices: ['Venues', 'Catering / Food', 'Decoration & Mandap'],
    selectedPackageId: searchParams.get('packageId') || '',
    estimatedBudgetRange: searchParams.get('packageName')
      ? `Package: ${searchParams.get('packageName')}`
      : '₹7–15 lakh',
    fullName: user?.name || '',
    phone: user?.phone || '+91',
    email: user?.email || '',
    preferredCallbackTime: 'Anytime (10 AM – 7 PM)',
    additionalNotes: '',
    customBuilderConfig: null,
  });

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || '',
        phone: prev.phone === '+91' || !prev.phone ? user.phone || '+91' : prev.phone,
        email: prev.email || user.email || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    if (searchParams.get('from') === 'builder') {
      try {
        const raw = sessionStorage.getItem('utsava_custom_builder_draft');
        if (raw) {
          const parsed = JSON.parse(raw);
          setForm((prev) => ({
            ...prev,
            totalGuests: parsed.builder?.guestCount || prev.totalGuests,
            numberOfFunctions: parsed.builder?.numberOfFunctions || prev.numberOfFunctions,
            customBuilderConfig: parsed.builder || null,
            estimatedBudgetRange: parsed.estimate?.estimatedTotal
              ? `Builder Estimate: ₹${Number(parsed.estimate.estimatedTotal).toLocaleString('en-IN')}`
              : prev.estimatedBudgetRange,
          }));
        }
      } catch {
        // Ignore parse error
      }
    }
  }, [searchParams]);

  const guestPlanningEstimate = useMemo(() => {
    const g = Math.max(10, Number(form.totalGuests) || 10);
    return {
      seats: Math.ceil(g * 0.85),
      foodPlates: Math.ceil(g * 1.1),
      waiters: Math.max(4, Math.ceil(g / 20)),
      parking: Math.ceil(g / 3.5),
    };
  }, [form.totalGuests]);

  const toggleService = (svc) => {
    setForm((prev) => ({
      ...prev,
      selectedServices: prev.selectedServices.includes(svc)
        ? prev.selectedServices.filter((s) => s !== svc)
        : [...prev.selectedServices, svc],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const payload = {
        city: form.city,
        location: form.location,
        eventType: form.eventType,
        title: form.title || `${form.fullName}'s ${form.eventType}`,
        preferredDates: {
          preferredDate: form.preferredDate,
          alternativeDate: form.alternativeDate,
          flexibleRange: form.flexibleRange,
          numberOfFunctions: Number(form.numberOfFunctions) || 1,
          approximateTimings: form.approximateTimings,
        },
        guestBreakdown: {
          total: Number(form.totalGuests) || 100,
          adults: Number(form.adults) || 0,
          children: Number(form.children) || 0,
          mealPreferences: form.mealPreferences,
          accommodationNeeds: form.accommodationNeeds,
          accommodationRooms: Number(form.accommodationRooms) || 0,
          transportRequirements: form.transportRequirements,
        },
        selectedPackageId: form.selectedPackageId || undefined,
        vendorId: form.vendorId || undefined,
        listingId: form.listingId || undefined,
        weddingFunctionId: form.weddingFunctionId || undefined,
        selectedServices: form.selectedServices,
        customBuilderConfig: form.customBuilderConfig || undefined,
        estimatedBudgetRange: form.estimatedBudgetRange,
        contactInfo: {
          fullName: form.fullName,
          phone: form.phone,
          email: form.email,
          preferredCallbackTime: form.preferredCallbackTime,
        },
        additionalNotes: form.additionalNotes,
      };
      const res = await eventService.submitEnquiry(payload);
      setSubmittedEnquiry(res.enquiry);
      sessionStorage.removeItem('utsava_custom_builder_draft');
      showToast('Enquiry logged successfully');
    } catch (err) {
      if (err?.status === 401) {
        showToast('Please sign in to submit a quotation request', 'error');
        navigate('/login', { state: { from: location }, replace: true });
        return;
      }
      setErrorMsg(err.message || 'Could not submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedEnquiry) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-2xl p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#2E6F40] mx-auto" />
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C4A477]">
            Reference {submittedEnquiry.referenceNumber}
          </p>
          <h1 className="font-serif text-3xl text-[#171717]">Enquiry Received</h1>
          <p className="text-sm text-[#77716A]">
            A confirmation email has been dispatched to <strong>{submittedEnquiry.contactInfo?.email}</strong>.
          </p>
          <div className="p-4 rounded-xl bg-[#F7F3EC] border border-[#E9E2D8] text-xs text-[#171717] text-left">
            <strong>Important Notice:</strong> Submitting an enquiry does not confirm a booking. Final confirmation depends on availability checks, quotation approval, agreed terms, and required payments.
          </div>
          <div className="pt-3 flex flex-wrap justify-center gap-3">
            {isAuthenticated ? (
              <Button onClick={() => navigate('/my-events')} variant="primary">
                Track in Customer Portal
              </Button>
            ) : (
              <Button to="/register" variant="primary">
                Create Account to Track Event
              </Button>
            )}
            <Button to="/" variant="secondary">
              Back to Home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="pb-6 border-b border-[#E9E2D8]">
        <p className="text-xs font-medium text-[#77716A]">Step {step} of 4 · Guided Event Planning</p>
        <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
          Plan Your Celebration &amp; Request a Quotation
        </h1>
        {form.vendorId && (
          <div className="mt-3 inline-flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFFFFF] border border-[#C9A66B]/60 text-xs">
            <span className="font-semibold text-[#171717]">
              Requesting Direct Quote from: {form.vendorName || 'Selected Vendor Partner'}
            </span>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({ ...prev, vendorId: '', vendorName: '', listingId: '' }))
              }
              className="text-[#C9A66B] font-medium hover:underline cursor-pointer"
            >
              Switch to General Enquiry
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-8 bg-[#FFFFFF] border border-[#E9E2D8] rounded-2xl p-6 sm:p-8 space-y-6">
        {errorMsg && (
          <div role="alert" className="p-3 rounded-lg bg-[#8A2C2C]/10 border border-[#8A2C2C]/30 text-xs text-[#8A2C2C]">
            {errorMsg}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl text-[#171717]">Step 1: Discover Location &amp; Dates</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ep-type" className="block text-xs font-medium mb-1">Event Type *</label>
                <select id="ep-type" value={form.eventType} onChange={(e) => setForm((p) => ({ ...p, eventType: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm bg-[#FFFFFF]">
                  {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="ep-title" className="block text-xs font-medium mb-1">Celebration Title</label>
                <input id="ep-title" type="text" placeholder="e.g., Sharma & Joshi Wedding" value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-city" className="block text-xs font-medium mb-1">City *</label>
                <input id="ep-city" type="text" required value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-loc" className="block text-xs font-medium mb-1">Preferred Area / Venue</label>
                <input id="ep-loc" type="text" placeholder="Bypass Road, Vijay Nagar, or TBD" value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-date" className="block text-xs font-medium mb-1">Preferred Date *</label>
                <input id="ep-date" type="date" required value={form.preferredDate} onChange={(e) => setForm((p) => ({ ...p, preferredDate: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-alt" className="block text-xs font-medium mb-1">Alternative Date</label>
                <input id="ep-alt" type="date" value={form.alternativeDate} onChange={(e) => setForm((p) => ({ ...p, alternativeDate: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-fn" className="block text-xs font-medium mb-1">Number of Functions</label>
                <input id="ep-fn" type="number" min="1" max="15" value={form.numberOfFunctions} onChange={(e) => setForm((p) => ({ ...p, numberOfFunctions: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-time" className="block text-xs font-medium mb-1">Approximate Timings</label>
                <select id="ep-time" value={form.approximateTimings} onChange={(e) => setForm((p) => ({ ...p, approximateTimings: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm bg-[#FFFFFF]">
                  {['Morning', 'Afternoon', 'Evening', 'Full Day / Multi-Day'].map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end pt-3">
              <Button type="button" variant="primary" onClick={() => setStep(2)}>
                Next: Guest Count &amp; Estimates
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl text-[#171717]">Step 2: Guest Count &amp; Planning Estimates</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="ep-guests" className="block text-xs font-medium mb-1">Total Guests *</label>
                <input id="ep-guests" type="number" min="1" required value={form.totalGuests} onChange={(e) => setForm((p) => ({ ...p, totalGuests: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-adults" className="block text-xs font-medium mb-1">Adults</label>
                <input id="ep-adults" type="number" min="0" value={form.adults} onChange={(e) => setForm((p) => ({ ...p, adults: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-children" className="block text-xs font-medium mb-1">Children</label>
                <input id="ep-children" type="number" min="0" value={form.children} onChange={(e) => setForm((p) => ({ ...p, children: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F7F3EC] border border-[#E9E2D8] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div><p className="text-[#77716A]">Est. Seating</p><p className="font-semibold">{guestPlanningEstimate.seats} chairs</p></div>
              <div><p className="text-[#77716A]">Est. Food Qty</p><p className="font-semibold">{guestPlanningEstimate.foodPlates} plates</p></div>
              <div><p className="text-[#77716A]">Est. Waiters</p><p className="font-semibold">{guestPlanningEstimate.waiters} servers</p></div>
              <div><p className="text-[#77716A]">Est. Parking</p><p className="font-semibold">{guestPlanningEstimate.parking} cars</p></div>
              <p className="col-span-full text-[11px] text-[#77716A]">*Calculations shown are planning estimates only.</p>
            </div>

            <div className="flex flex-wrap gap-5 text-xs pt-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.accommodationNeeds} onChange={(e) => setForm((p) => ({ ...p, accommodationNeeds: e.target.checked }))} className="w-4 h-4 accent-[#171717]" />
                <span>Need Guest Accommodation</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.transportRequirements} onChange={(e) => setForm((p) => ({ ...p, transportRequirements: e.target.checked }))} className="w-4 h-4 accent-[#171717]" />
                <span>Need Guest Transportation / Fleet</span>
              </label>
            </div>

            <div className="flex justify-between pt-3">
              <Button type="button" variant="secondary" onClick={() => setStep(1)}>Back</Button>
              <Button type="button" variant="primary" onClick={() => setStep(3)}>Next: Services &amp; Budget</Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl text-[#171717]">Step 3: Required Services &amp; Budget</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {SERVICE_OPTIONS.map((svc) => {
                const selected = form.selectedServices.includes(svc);
                return (
                  <button
                    key={svc}
                    type="button"
                    onClick={() => toggleService(svc)}
                    className={`min-h-[44px] px-3 rounded-lg border text-xs font-medium text-left cursor-pointer ${
                      selected
                        ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                        : 'bg-[#FFFFFF] text-[#171717] border-[#E9E2D8]'
                    }`}
                  >
                    {svc}
                  </button>
                );
              })}
            </div>
            <div>
              <label htmlFor="ep-budget" className="block text-xs font-medium mb-1">Estimated Budget Range</label>
              <input id="ep-budget" type="text" value={form.estimatedBudgetRange} onChange={(e) => setForm((p) => ({ ...p, estimatedBudgetRange: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
            </div>
            <div className="flex justify-between pt-3">
              <Button type="button" variant="secondary" onClick={() => setStep(2)}>Back</Button>
              <Button type="button" variant="primary" onClick={() => setStep(4)}>Next: Contact &amp; Submit</Button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-serif text-2xl text-[#171717]">Step 4: Contact Details &amp; Enquiry Submission</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ep-name" className="block text-xs font-medium mb-1">Full Name *</label>
                <input id="ep-name" type="text" required value={form.fullName} onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-phone" className="block text-xs font-medium mb-1">Mobile Number *</label>
                <input id="ep-phone" type="tel" required value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-email" className="block text-xs font-medium mb-1">Email Address *</label>
                <input id="ep-email" type="email" required value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="ep-cb" className="block text-xs font-medium mb-1">Preferred Callback Time</label>
                <input id="ep-cb" type="text" value={form.preferredCallbackTime} onChange={(e) => setForm((p) => ({ ...p, preferredCallbackTime: e.target.value }))} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
            </div>
            <div>
              <label htmlFor="ep-notes" className="block text-xs font-medium mb-1">Additional Notes</label>
              <textarea id="ep-notes" rows={3} value={form.additionalNotes} onChange={(e) => setForm((p) => ({ ...p, additionalNotes: e.target.value }))} placeholder="Themes, dietary notes, or specific vendor preferences..." className="w-full p-3 rounded-md border border-[#E9E2D8] text-sm" />
            </div>

            <div className="p-3.5 rounded-xl bg-[#F7F3EC] border border-[#E9E2D8] text-xs text-[#171717] flex items-start gap-2">
              <Info className="w-4 h-4 text-[#C4A477] shrink-0 mt-0.5" />
              <span>
                Submitting an enquiry does not confirm a booking. Final confirmation depends on availability checks, quotation approval, agreed terms, and required payments.
              </span>
            </div>

            <div className="flex justify-between pt-3">
              <Button type="button" variant="secondary" onClick={() => setStep(3)}>Back</Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? 'Submitting Enquiry...' : 'Submit Enquiry'}
              </Button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
