import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Enter a valid email address'),
    phone: z.string().trim().min(10, 'Enter a valid mobile number with country code'),
    city: z.string().trim().min(2, 'Enter your city'),
    password: z
      .string()
      .min(8, 'At least 8 characters')
      .refine((v) => /[A-Z]/.test(v), 'Include at least 1 uppercase letter')
      .refine((v) => /[a-z]/.test(v), 'Include at least 1 lowercase letter')
      .refine((v) => /\d/.test(v), 'Include at least 1 number'),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Please accept the Terms & Conditions' }) }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function Register() {
  const { register: registerCustomer } = useAuth();
  const { showToast } = useApp();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    mode: 'onBlur',
    defaultValues: { city: 'Indore', acceptTerms: false },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = await registerCustomer(values);
      showToast(res.message || 'Account created');
      navigate(`/verify-email?email=${encodeURIComponent(values.email)}`, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Could not complete registration.');
    }
  };

  return (
    <AuthLayout
      title="Create Customer Account"
      subtitle="Save venues, build custom wedding packages, and track quotations and event timelines."
    >
      {serverError && (
        <div role="alert" className="mb-4 p-3 rounded-lg bg-[#8A2C2C]/10 border border-[#8A2C2C]/30 text-xs text-[#8A2C2C]">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reg-name" className="block text-xs font-medium text-[#171717] mb-1">
            Full Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="reg-name"
            type="text"
            autoComplete="name"
            {...register('name')}
            className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
            placeholder="Ananya Sharma"
          />
          {errors.name && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-xs font-medium text-[#171717] mb-1">
            Email Address <span aria-hidden="true">*</span>
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            {...register('email')}
            className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
            placeholder="ananya@example.com"
          />
          {errors.email && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.email.message}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="reg-phone" className="block text-xs font-medium text-[#171717] mb-1">
              Mobile Number <span aria-hidden="true">*</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              autoComplete="tel"
              {...register('phone')}
              className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
              placeholder="+919876543210"
            />
            {errors.phone && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.phone.message}</p>}
          </div>
          <div>
            <label htmlFor="reg-city" className="block text-xs font-medium text-[#171717] mb-1">
              City
            </label>
            <input
              id="reg-city"
              type="text"
              {...register('city')}
              className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
            />
            {errors.city && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.city.message}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="reg-pass" className="block text-xs font-medium text-[#171717] mb-1">
            Password <span aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <input
              id="reg-pass"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              aria-describedby="reg-pass-hint"
              {...register('password')}
              className="w-full h-11 pl-3.5 pr-11 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
            />
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1 top-1 w-9 h-9 flex items-center justify-center text-[#77716A] cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p id="reg-pass-hint" className="mt-1 text-[11px] text-[#77716A]">
            Minimum 8 characters with uppercase, lowercase, and a number.
          </p>
          {errors.password && <p className="mt-1 text-xs text-[#8A2C2C]">{errors.password.message}</p>}
        </div>

        <div>
          <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#171717] mb-1">
            Confirm Password <span aria-hidden="true">*</span>
          </label>
          <input
            id="reg-confirm"
            type="password"
            autoComplete="new-password"
            {...register('confirmPassword')}
            className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
          />
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-[#8A2C2C]">{errors.confirmPassword.message}</p>
          )}
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[#77716A] cursor-pointer">
          <input type="checkbox" {...register('acceptTerms')} className="mt-0.5 w-4 h-4 accent-[#171717]" />
          <span>
            I accept the{' '}
            <Link to="/terms" className="text-[#171717] underline">
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-[#171717] underline">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {errors.acceptTerms && <p className="text-xs text-[#8A2C2C]">{errors.acceptTerms.message}</p>}

        <Button type="submit" variant="primary" disabled={isSubmitting} className="w-full">
          {isSubmitting ? 'Creating Account...' : 'Create Customer Account'}
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#E9E2D8] text-center text-xs text-[#77716A] space-y-2">
        <p>
          Already registered?{' '}
          <Link to="/login" className="text-[#171717] font-medium underline">
            Sign In
          </Link>
        </p>
        <p>
          Want to list your business?{' '}
          <Link to="/become-a-vendor" className="text-[#171717] font-medium underline">
            Become a Vendor
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
