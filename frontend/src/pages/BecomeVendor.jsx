import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import Button from '../components/common/Button';
import CategorySpecificFields from '../components/vendor/CategorySpecificFields';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { catalogService } from '../services/catalogService';
import { eventService } from '../services/eventService';

const baseVendorSchema = z.object({
  ownerName: z.string().trim().min(2, 'Owner or contact person name is required'),
  businessName: z.string().trim().min(2, 'Business / Team name is required'),
  vendorType: z.string().min(2, 'Select your primary vendor category'),
  businessAddress: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City is required'),
  district: z.string().trim().optional().default('Jalaun'),
  state: z.string().trim().optional().default('Uttar Pradesh'),
  pincode: z.string().trim().optional().default(''),
  serviceAreas: z.string().trim().min(2, 'Enter service areas (comma-separated)'),
  experienceYears: z.coerce.number().min(0).max(100),
  teamSize: z.coerce.number().min(1).max(5000),
  startingPrice: z.string().optional(),
  pricingUnit: z.string().optional(),
  description: z.string().trim().min(15, 'Describe your services (at least 15 characters)'),
  portfolioUrl: z.string().trim().optional(),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Please accept the Partner Terms' }) }),
});

const newAccountFieldsSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  phone: z.string().trim().min(10, 'Valid mobile number with country code is required'),
  password: z
    .string()
    .min(8, 'Minimum 8 characters')
    .refine((v) => /[A-Z]/.test(v), 'Include 1 uppercase letter')
    .refine((v) => /[a-z]/.test(v), 'Include 1 lowercase letter')
    .refine((v) => /\d/.test(v), 'Include 1 number'),
  confirmPassword: z.string(),
});

export default function BecomeVendor() {
  const { user, isAuthenticated, registerVendor, fetchCurrentUser } = useAuth();
  const { showToast } = useApp();
  const navigate = useNavigate();

  const [categoryTree, setCategoryTree] = useState([]);
  const [weddingFunctions, setWeddingFunctions] = useState([]);
  const [selectedSubcategoryIds, setSelectedSubcategoryIds] = useState([]);
  const [selectedFunctionIds, setSelectedFunctionIds] = useState([]);
  const [categorySpecificDetails, setCategorySpecificDetails] = useState({});
  const [serverError, setServerError] = useState('');

  const isExistingCustomer = Boolean(isAuthenticated && user);

  useEffect(() => {
    Promise.all([
      catalogService.getVendorCategories({ includeSubcategories: 'true' }).catch(() => ({ tree: [] })),
      catalogService.getWeddingFunctions().catch(() => ({ weddingFunctions: [] })),
    ]).then(([catRes, fnRes]) => {
      setCategoryTree(catRes.tree || catRes.categories || []);
      setWeddingFunctions(fnRes.weddingFunctions || []);
    });
  }, []);

  const schema = useMemo(() => {
    if (isExistingCustomer) return baseVendorSchema;
    return baseVendorSchema.merge(newAccountFieldsSchema).refine((d) => d.password === d.confirmPassword, {
      message: 'Passwords do not match',
      path: ['confirmPassword'],
    });
  }, [isExistingCustomer]);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues: {
      ownerName: user?.name || '',
      city: user?.city || 'Orai',
      district: 'Jalaun',
      state: 'Uttar Pradesh',
      serviceAreas: 'Orai, Konch, Jalaun, Ait',
      vendorType: 'Venue & Accommodation',
      experienceYears: 2,
      teamSize: 5,
      acceptTerms: false,
    },
  });

  useEffect(() => {
    if (user?.name) setValue('ownerName', user.name);
    if (user?.city) setValue('city', user.city);
  }, [user, setValue]);

  const selectedType = watch('vendorType');
  const activeCategory = useMemo(
    () => categoryTree.find((c) => c.name === selectedType) || categoryTree[0] || null,
    [categoryTree, selectedType]
  );

  useEffect(() => {
    if (categoryTree.length > 0 && !categoryTree.some((c) => c.name === selectedType)) {
      setValue('vendorType', categoryTree[0].name);
    }
  }, [categoryTree, selectedType, setValue]);

  const subcategories = activeCategory?.subcategories || [];

  const toggleSubcategory = (id) => {
    setSelectedSubcategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleFunction = (id) => {
    setSelectedFunctionIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const commonPayload = {
        ownerName: values.ownerName,
        businessName: values.businessName,
        vendorType: values.vendorType,
        primaryCategoryId: activeCategory?.id || activeCategory?._id || null,
        subcategoryIds: selectedSubcategoryIds,
        businessAddress: values.businessAddress || '',
        city: values.city,
        district: values.district || 'Jalaun',
        state: values.state || 'Uttar Pradesh',
        pincode: values.pincode || '',
        serviceAreas: values.serviceAreas.split(',').map((s) => s.trim()).filter(Boolean),
        experienceYears: Number(values.experienceYears) || 0,
        teamSize: Number(values.teamSize) || 1,
        startingPrice: values.startingPrice ? Number(values.startingPrice) : null,
        pricingUnit: values.pricingUnit || '',
        description: values.description,
        portfolioUrls: values.portfolioUrl ? [values.portfolioUrl] : [],
        categorySpecificDetails,
        weddingFunctionIds: selectedFunctionIds,
        acceptTerms: values.acceptTerms,
      };

      if (isExistingCustomer) {
        const res = await eventService.applyAsVendor(commonPayload);
        await fetchCurrentUser();
        showToast(res.message || 'Vendor application submitted');
        navigate('/vendor/dashboard', { replace: true });
      } else {
        const res = await registerVendor({
          ...commonPayload,
          email: values.email,
          phone: values.phone,
          password: values.password,
          confirmPassword: values.confirmPassword,
        });
        showToast(res.message || 'Vendor application submitted');
        navigate(`/verify-email?email=${encodeURIComponent(values.email)}`, { replace: true });
      }
    } catch (err) {
      setServerError(err.message || 'Could not submit vendor registration.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        <div className="lg:col-span-4 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C9A66B]">
            Partner With Utsava
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#171717]">
            Become a Vendor Partner
          </h1>
          <p className="text-sm text-[#77716A] leading-relaxed">
            Connect with families and planners across Orai, Konch, Jalaun, and Ait. Submit your category-tailored profile for admin verification.
          </p>

          <div className="bg-[#FFFFFF] border border-[#EAE2D5] rounded-xl p-5 space-y-3">
            <p className="text-xs font-semibold text-[#171717]">Marketplace Onboarding</p>
            {[
              'Register or upgrade your account & verify email',
              'Complete category-specific business specifications',
              'Admin team reviews portfolio, team & compliance',
              'Approved profiles & listings publish to discovery',
            ].map((step) => (
              <div key={step} className="flex items-start gap-2 text-xs text-[#77716A]">
                <CheckCircle2 className="w-4 h-4 text-[#C9A66B] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#EAE2D5] rounded-2xl p-5 sm:p-8">
          <h2 className="font-serif text-2xl text-[#171717] mb-1">
            {isExistingCustomer ? 'Upgrade Account to Vendor Partner' : 'Vendor Business Registration'}
          </h2>
          <p className="text-xs text-[#77716A] mb-6">
            New accounts enter <span className="font-medium text-[#171717]">Pending Admin Approval</span> before appearing publicly.
          </p>

          {serverError && (
            <div role="alert" className="mb-5 p-3 rounded-lg bg-[#8A2C2C]/10 border border-[#8A2C2C]/30 text-xs text-[#8A2C2C]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="v-owner" className="block text-xs font-medium text-[#171717] mb-1">
                  Owner / Team Leader Name *
                </label>
                <input id="v-owner" type="text" {...register('ownerName')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
                {errors.ownerName && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.ownerName.message}</p>}
              </div>
              <div>
                <label htmlFor="v-biz" className="block text-xs font-medium text-[#171717] mb-1">
                  Business / Team Name *
                </label>
                <input id="v-biz" type="text" {...register('businessName')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
                {errors.businessName && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.businessName.message}</p>}
              </div>
            </div>

            {!isExistingCustomer && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="v-email" className="block text-xs font-medium text-[#171717] mb-1">
                      Email Address *
                    </label>
                    <input id="v-email" type="email" {...register('email')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
                    {errors.email && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.email.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="v-phone" className="block text-xs font-medium text-[#171717] mb-1">
                      Mobile Number *
                    </label>
                    <input id="v-phone" type="tel" placeholder="+919876543210" {...register('phone')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
                    {errors.phone && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.phone.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="v-pass" className="block text-xs font-medium text-[#171717] mb-1">
                      Password *
                    </label>
                    <input id="v-pass" type="password" autoComplete="new-password" {...register('password')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
                    {errors.password && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.password.message}</p>}
                  </div>
                  <div>
                    <label htmlFor="v-confirm" className="block text-xs font-medium text-[#171717] mb-1">
                      Confirm Password *
                    </label>
                    <input id="v-confirm" type="password" autoComplete="new-password" {...register('confirmPassword')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
                    {errors.confirmPassword && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.confirmPassword.message}</p>}
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="v-cat" className="block text-xs font-medium text-[#171717] mb-1">
                Primary Vendor Category *
              </label>
              <select
                id="v-cat"
                {...register('vendorType')}
                onChange={(e) => {
                  setValue('vendorType', e.target.value);
                  setSelectedSubcategoryIds([]);
                }}
                className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm bg-[#FFFFFF]"
              >
                {categoryTree.map((cat) => (
                  <option key={cat.slug || cat.name} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {subcategories.length > 0 && (
              <div>
                <p className="block text-xs font-medium text-[#171717] mb-2">
                  Select Relevant Subcategories
                </p>
                <div className="flex flex-wrap gap-2">
                  {subcategories.map((sub) => {
                    const id = sub.id || sub._id;
                    const active = selectedSubcategoryIds.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleSubcategory(id)}
                        className={`min-h-[36px] px-3 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#171717] text-[#FFFFFF] border-[#171717]'
                            : 'bg-[#F8F5EF] text-[#171717] border-[#EAE2D5]'
                        }`}
                      >
                        {sub.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Dynamic Category-Specific Onboarding Form */}
            <CategorySpecificFields
              categoryName={activeCategory?.name || selectedType}
              categorySlug={activeCategory?.slug || ''}
              isGroupOnly={Boolean(activeCategory?.isGroupOnly)}
              minTeamSize={activeCategory?.minTeamSize || 1}
              details={categorySpecificDetails}
              onChange={setCategorySpecificDetails}
            />

            {/* Wedding Functions Association */}
            {weddingFunctions.length > 0 && (
              <div>
                <p className="block text-xs font-medium text-[#171717] mb-2">
                  Wedding Functions You Serve (optional)
                </p>
                <div className="flex flex-wrap gap-2">
                  {weddingFunctions.map((fn) => {
                    const id = fn.id || fn._id;
                    const active = selectedFunctionIds.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleFunction(id)}
                        className={`min-h-[34px] px-3 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#C9A66B] text-[#171717] border-[#C9A66B]'
                            : 'bg-[#FFFFFF] text-[#77716A] border-[#EAE2D5]'
                        }`}
                      >
                        {fn.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="v-city" className="block text-xs font-medium text-[#171717] mb-1">
                  Base City *
                </label>
                <input id="v-city" type="text" {...register('city')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
              </div>
              <div>
                <label htmlFor="v-dist" className="block text-xs font-medium text-[#171717] mb-1">
                  District
                </label>
                <input id="v-dist" type="text" {...register('district')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
              </div>
              <div>
                <label htmlFor="v-pin" className="block text-xs font-medium text-[#171717] mb-1">
                  PIN Code
                </label>
                <input id="v-pin" type="text" {...register('pincode')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="v-areas" className="block text-xs font-medium text-[#171717] mb-1">
                  Serviceable Cities (comma separated) *
                </label>
                <input id="v-areas" type="text" {...register('serviceAreas')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
              </div>
              <div>
                <label htmlFor="v-addr" className="block text-xs font-medium text-[#171717] mb-1">
                  Business Address
                </label>
                <input id="v-addr" type="text" {...register('businessAddress')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="v-exp" className="block text-xs font-medium text-[#171717] mb-1">
                  Experience (yrs)
                </label>
                <input id="v-exp" type="number" min="0" {...register('experienceYears')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
              </div>
              <div>
                <label htmlFor="v-team" className="block text-xs font-medium text-[#171717] mb-1">
                  Team Size *
                </label>
                <input id="v-team" type="number" min={activeCategory?.isGroupOnly ? Math.max(4, activeCategory?.minTeamSize || 4) : 1} {...register('teamSize')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
              </div>
              <div>
                <label htmlFor="v-price" className="block text-xs font-medium text-[#171717] mb-1">
                  Starting Price (₹)
                </label>
                <input id="v-price" type="number" min="0" placeholder="Optional" {...register('startingPrice')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
              </div>
              <div>
                <label htmlFor="v-unit" className="block text-xs font-medium text-[#171717] mb-1">
                  Pricing Unit
                </label>
                <input id="v-unit" type="text" placeholder="per plate / event" {...register('pricingUnit')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
              </div>
            </div>

            <div>
              <label htmlFor="v-desc" className="block text-xs font-medium text-[#171717] mb-1">
                Business Description &amp; Capabilities *
              </label>
              <textarea id="v-desc" rows={3} {...register('description')} className="w-full p-3 rounded-md border border-[#EAE2D5] text-sm" />
              {errors.description && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.description.message}</p>}
            </div>

            <div>
              <label htmlFor="v-port" className="block text-xs font-medium text-[#171717] mb-1">
                Portfolio Reference URL (upload full galleries in Vendor Dashboard after registration)
              </label>
              <input id="v-port" type="url" placeholder="https://..." {...register('portfolioUrl')} className="w-full h-11 px-3 rounded-md border border-[#EAE2D5] text-sm" />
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
