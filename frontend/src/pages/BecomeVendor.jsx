import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { catalogService } from '../services/catalogService';

const FALLBACK_CATEGORIES = [
  'Waiter / Serving Staff',
  'Catering / Food Provider',
  'Decoration',
  'Tent Provider',
  'Stage and Mandap Decoration',
  'Lighting and Sound',
  'Venue / Banquet / Garden',
  'Photographer',
  'Videographer',
  'Makeup Artist',
  'DJ / Entertainment',
  'Transportation',
  'Furniture and Rental Equipment',
  'Security Staff',
  'Housekeeping / Cleaning',
  'Event Support Staff',
  'Other Services',
];

const vendorSchema = z
  .object({
    ownerName: z.string().trim().min(2, 'Owner or contact person name is required'),
    businessName: z.string().trim().min(2, 'Business name is required'),
    email: z.string().trim().email('Valid email address is required'),
    phone: z.string().trim().min(10, 'Valid mobile number with country code is required'),
    password: z
      .string()
      .min(8, 'Minimum 8 characters')
      .refine((v) => /[A-Z]/.test(v), 'Include 1 uppercase letter')
      .refine((v) => /[a-z]/.test(v), 'Include 1 lowercase letter')
      .refine((v) => /\d/.test(v), 'Include 1 number'),
    confirmPassword: z.string(),
    vendorType: z.string().min(2, 'Select your primary vendor category'),
    businessAddress: z.string().trim().optional(),
    city: z.string().trim().min(2, 'City is required'),
    serviceAreas: z.string().trim().min(2, 'Enter service areas (comma-separated)'),
    experienceYears: z.coerce.number().min(0).max(100),
    teamSize: z.coerce.number().min(1).max(5000),
    startingPrice: z.string().optional(),
    pricingUnit: z.string().optional(),
    description: z.string().trim().min(15, 'Describe your services (at least 15 characters)'),
    portfolioUrl: z.string().trim().optional(),
    specialtyNotes: z.string().trim().optional(),
    acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Please accept the Partner Terms' }) }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function BecomeVendor() {
  const { registerVendor } = useAuth();
  const { showToast } = useApp();
  const navigate = useNavigate();
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    catalogService
      .getVendorCategories()
      .then((res) => {
        if (Array.isArray(res.categories) && res.categories.length > 0) {
          setCategories(res.categories.map((c) => c.name));
        }
      })
      .catch(() => {});
  }, []);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(vendorSchema),
    mode: 'onBlur',
    defaultValues: {
      city: 'Indore',
      serviceAreas: 'Indore, Ujjain, Dewas',
      vendorType: 'Catering / Food Provider',
      experienceYears: 2,
      teamSize: 5,
      acceptTerms: false,
    },
  });

  const selectedType = watch('vendorType');

  const categoryHint = selectedType?.includes('Waiter')
    ? 'Tip: Mention your total trained waiter count, uniform standards, and shift pricing model.'
    : selectedType?.includes('Catering')
    ? 'Tip: Mention cuisine specializations (Malwa, Jain, Veg/Non-Veg), max serving capacity, and live counters.'
    : selectedType?.includes('Tent')
    ? 'Tip: Specify tent types (German Hangar, Pagoda, Shamiyana), max square footage, flooring, and generator availability.'
    : selectedType?.includes('Decoration') || selectedType?.includes('Stage')
    ? 'Tip: Highlight stage dimensions, floral styles, mandap themes, and portfolio photo URLs.'
    : 'Tip: Include equipment, travel radius, and typical event formats you support.';

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const payload = {
        ownerName: values.ownerName,
        businessName: values.businessName,
        email: values.email,
        phone: values.phone,
        password: values.password,
        confirmPassword: values.confirmPassword,
        vendorType: values.vendorType,
        businessAddress: values.businessAddress || '',
        city: values.city,
        serviceAreas: values.serviceAreas.split(',').map((s) => s.trim()).filter(Boolean),
        experienceYears: Number(values.experienceYears) || 0,
        teamSize: Number(values.teamSize) || 1,
        startingPrice: values.startingPrice ? Number(values.startingPrice) : null,
        pricingUnit: values.pricingUnit || '',
        description: values.description,
        portfolioUrls: values.portfolioUrl ? [values.portfolioUrl] : [],
        categorySpecificDetails: {
          notes: values.specialtyNotes || '',
        },
        acceptTerms: values.acceptTerms,
      };
      const res = await registerVendor(payload);
      showToast(res.message || 'Vendor application submitted');
      navigate(`/verify-email?email=${encodeURIComponent(values.email)}`, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Could not submit vendor registration.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C4A477]">
            Partner With Utsava
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
            Become a Vendor Partner
          </h1>
          <p className="text-sm text-[#77716A] leading-relaxed">
            Connect with families and corporate planners across Indore and expanding cities. Submit your business profile for admin verification and receive coordinated event enquiries.
          </p>

          <div className="bg-[#FFFFFF] border border-[#E9E2D8] rounded-xl p-5 space-y-3">
            <p className="text-xs font-semibold text-[#171717]">Onboarding Workflow</p>
            {[
              'Register your business & verify email via Nodemailer',
              'Admin team reviews portfolio, team capacity & pricing',
              'Approved & Active profiles publish to customer discovery',
              'Receive assigned enquiries, submit quotations & manage events',
            ].map((step) => (
              <div key={step} className="flex items-start gap-2 text-xs text-[#77716A]">
                <CheckCircle2 className="w-4 h-4 text-[#C4A477] shrink-0 mt-0.5" />
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E9E2D8] rounded-2xl p-6 sm:p-8">
          <h2 className="font-serif text-2xl text-[#171717] mb-1">Vendor Registration</h2>
          <p className="text-xs text-[#77716A] mb-6">
            New accounts enter <span className="font-medium text-[#171717]">Pending Admin Approval</span> until reviewed.
          </p>

          {serverError && (
            <div role="alert" className="mb-5 p-3 rounded-lg bg-[#8A2C2C]/10 border border-[#8A2C2C]/30 text-xs text-[#8A2C2C]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="v-owner" className="block text-xs font-medium text-[#171717] mb-1">
                  Owner / Contact Person Name *
                </label>
                <input id="v-owner" type="text" {...register('ownerName')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
                {errors.ownerName && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.ownerName.message}</p>}
              </div>
              <div>
                <label htmlFor="v-biz" className="block text-xs font-medium text-[#171717] mb-1">
                  Business Name *
                </label>
                <input id="v-biz" type="text" {...register('businessName')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
                {errors.businessName && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.businessName.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="v-email" className="block text-xs font-medium text-[#171717] mb-1">
                  Email Address *
                </label>
                <input id="v-email" type="email" {...register('email')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
                {errors.email && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.email.message}</p>}
              </div>
              <div>
                <label htmlFor="v-phone" className="block text-xs font-medium text-[#171717] mb-1">
                  Mobile Number (with country code) *
                </label>
                <input id="v-phone" type="tel" placeholder="+919876543210" {...register('phone')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
                {errors.phone && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.phone.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="v-pass" className="block text-xs font-medium text-[#171717] mb-1">
                  Password *
                </label>
                <input id="v-pass" type="password" autoComplete="new-password" {...register('password')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
                {errors.password && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.password.message}</p>}
              </div>
              <div>
                <label htmlFor="v-confirm" className="block text-xs font-medium text-[#171717] mb-1">
                  Confirm Password *
                </label>
                <input id="v-confirm" type="password" autoComplete="new-password" {...register('confirmPassword')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
                {errors.confirmPassword && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.confirmPassword.message}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="v-cat" className="block text-xs font-medium text-[#171717] mb-1">
                Primary Vendor Category *
              </label>
              <select id="v-cat" {...register('vendorType')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm bg-[#FFFFFF]">
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-[#77716A]">{categoryHint}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="v-city" className="block text-xs font-medium text-[#171717] mb-1">
                  Base City *
                </label>
                <input id="v-city" type="text" {...register('city')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="v-areas" className="block text-xs font-medium text-[#171717] mb-1">
                  Service Areas (comma separated) *
                </label>
                <input id="v-areas" type="text" {...register('serviceAreas')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
            </div>

            <div>
              <label htmlFor="v-addr" className="block text-xs font-medium text-[#171717] mb-1">
                Business Address
              </label>
              <input id="v-addr" type="text" {...register('businessAddress')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="v-exp" className="block text-xs font-medium text-[#171717] mb-1">
                  Experience (yrs)
                </label>
                <input id="v-exp" type="number" min="0" {...register('experienceYears')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="v-team" className="block text-xs font-medium text-[#171717] mb-1">
                  Team Size
                </label>
                <input id="v-team" type="number" min="1" {...register('teamSize')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="v-price" className="block text-xs font-medium text-[#171717] mb-1">
                  Starting Price (₹)
                </label>
                <input id="v-price" type="number" min="0" placeholder="Optional" {...register('startingPrice')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="v-unit" className="block text-xs font-medium text-[#171717] mb-1">
                  Pricing Unit
                </label>
                <input id="v-unit" type="text" placeholder="per plate / day" {...register('pricingUnit')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
            </div>

            <div>
              <label htmlFor="v-desc" className="block text-xs font-medium text-[#171717] mb-1">
                Business Description &amp; Capabilities *
              </label>
              <textarea id="v-desc" rows={3} {...register('description')} className="w-full p-3 rounded-md border border-[#E9E2D8] text-sm" />
              {errors.description && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.description.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="v-spec" className="block text-xs font-medium text-[#171717] mb-1">
                  Equipment / Capacity / Menu Notes
                </label>
                <input id="v-spec" type="text" placeholder="e.g., 40 waiters, 5000 sq.ft. hangar, Jain kitchen" {...register('specialtyNotes')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
              <div>
                <label htmlFor="v-port" className="block text-xs font-medium text-[#171717] mb-1">
                  Portfolio Image / Video URL
                </label>
                <input id="v-port" type="url" placeholder="https://..." {...register('portfolioUrl')} className="w-full h-11 px-3 rounded-md border border-[#E9E2D8] text-sm" />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#77716A] cursor-pointer">
              <input type="checkbox" {...register('acceptTerms')} className="mt-0.5 w-4 h-4 accent-[#171717]" />
              <span>
                I confirm business details are accurate and accept the{' '}
                <Link to="/terms" className="text-[#171717] underline">
                  Vendor Terms &amp; Conditions
                </Link>
                .
              </span>
            </label>
            {errors.acceptTerms && <p className="text-xs text-[#8A2C2C]">{errors.acceptTerms.message}</p>}

            <Button type="submit" variant="primary" disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Submitting Application...' : 'Submit Vendor Application'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
