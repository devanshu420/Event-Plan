import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Mail, MessageSquare } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { authService } from '../services/authService';

const emailSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export default function Login() {
  const { login, verifyLoginOtp } = useAuth();
  const { showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const fromLoc = location.state?.from;
  const redirectTo = fromLoc
    ? `${fromLoc.pathname || '/'}${fromLoc.search || ''}${fromLoc.hash || ''}`
    : '/';

  const [mode, setMode] = useState('email'); // 'email' | 'whatsapp'
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsVerificationEmail, setNeedsVerificationEmail] = useState('');

  // WhatsApp OTP state
  const [phone, setPhone] = useState('+91');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(emailSchema),
    mode: 'onBlur',
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  const routeAfterLogin = (user) => {
    const role = String(user?.role || '').toUpperCase();
    if (redirectTo && redirectTo !== '/') {
      navigate(redirectTo, { replace: true });
      return;
    }
    if (role === 'ADMIN') navigate('/admin/dashboard', { replace: true });
    else if (role === 'VENDOR') navigate('/vendor/dashboard', { replace: true });
    else if (role === 'EVENT_MANAGER') navigate('/event-manager/dashboard', { replace: true });
    else navigate('/my-events', { replace: true });
  };

  const onEmailSubmit = async (values) => {
    setErrorMsg('');
    setNeedsVerificationEmail('');
    try {
      const res = await login(values);
      showToast('Signed in successfully');
      routeAfterLogin(res.user);
    } catch (err) {
      if (err?.data?.code === 'EMAIL_NOT_VERIFIED' || err?.status === 403) {
        setNeedsVerificationEmail(values.email);
      }
      setErrorMsg(err.message || 'Sign-in failed. Check your credentials.');
    }
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setOtpLoading(true);
    try {
      const res = await authService.requestLoginOtp(phone);
      setOtpSent(true);
      showToast(res.message || 'OTP sent on WhatsApp');
    } catch (err) {
      setErrorMsg(err.message || 'Could not send WhatsApp OTP.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setOtpLoading(true);
    try {
      const res = await verifyLoginOtp({ phone, otp, rememberMe: true });
      showToast('Signed in via WhatsApp OTP');
      routeAfterLogin(res.user);
    } catch (err) {
      setErrorMsg(err.message || 'Invalid or expired OTP.');
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in with your email and password or via Meta WhatsApp OTP."
    >
      <div
        role="tablist"
        aria-label="Sign-in method"
        className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F7F3EC] border border-[#E9E2D8] mb-5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'email'}
          onClick={() => {
            setMode('email');
            setErrorMsg('');
          }}
          className={`min-h-[40px] rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            mode === 'email'
              ? 'bg-[#FFFFFF] text-[#171717] shadow-xs border-b-2 border-[#C4A477]'
              : 'text-[#77716A] hover:text-[#171717]'
          }`}
        >
          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Email &amp; Password</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'whatsapp'}
          onClick={() => {
            setMode('whatsapp');
            setErrorMsg('');
          }}
          className={`min-h-[40px] rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            mode === 'whatsapp'
              ? 'bg-[#FFFFFF] text-[#171717] shadow-xs border-b-2 border-[#C4A477]'
              : 'text-[#77716A] hover:text-[#171717]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
          <span>WhatsApp OTP</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-lg bg-[#8A2C2C]/10 border border-[#8A2C2C]/30 text-xs text-[#8A2C2C] space-y-2"
        >
          <p>{errorMsg}</p>
          {needsVerificationEmail && (
            <Link
              to={`/verify-email?email=${encodeURIComponent(needsVerificationEmail)}`}
              className="inline-block font-semibold text-[#171717] underline underline-offset-4"
            >
              Verify email or resend verification link →
            </Link>
          )}
        </div>
      )}

      {mode === 'email' ? (
        <form onSubmit={handleSubmit(onEmailSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-[#171717] mb-1.5">
              Email Address <span aria-hidden="true">*</span>
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-err' : undefined}
              {...register('email')}
              className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm focus:outline-2 focus:outline-[#171717]"
              placeholder="you@example.com"
            />
            {errors.email && (
              <p id="login-email-err" className="mt-1 text-xs text-[#8A2C2C]">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-xs font-medium text-[#171717]">
                Password <span aria-hidden="true">*</span>
              </label>
              <Link to="/forgot-password" className="text-xs text-[#77716A] hover:text-[#171717] underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'login-pass-err' : undefined}
                {...register('password')}
                className="w-full h-11 pl-3.5 pr-11 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm focus:outline-2 focus:outline-[#171717]"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-1 top-1 w-9 h-9 flex items-center justify-center text-[#77716A] hover:text-[#171717] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p id="login-pass-err" className="mt-1 text-xs text-[#8A2C2C]">
                {errors.password.message}
              </p>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-[#77716A] cursor-pointer">
            <input type="checkbox" {...register('rememberMe')} className="w-4 h-4 accent-[#171717]" />
            <span>Keep me signed in on this device</span>
          </label>

          <Button type="submit" variant="primary" disabled={isSubmitting} className="w-full">
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
      ) : (
        <div className="space-y-4">
          {!otpSent ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label htmlFor="wa-phone" className="block text-xs font-medium text-[#171717] mb-1.5">
                  Registered Mobile Number (with Country Code)
                </label>
                <input
                  id="wa-phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919876543210"
                  className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
                />
                <p className="mt-1 text-[11px] text-[#77716A]">
                  We send a 6-digit authentication OTP via Meta WhatsApp Cloud API.
                </p>
              </div>
              <Button type="submit" variant="primary" disabled={otpLoading} className="w-full">
                {otpLoading ? 'Sending OTP...' : 'Send Login OTP'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label htmlFor="wa-otp" className="block text-xs font-medium text-[#171717] mb-1.5">
                  Enter 6-Digit WhatsApp OTP sent to {phone}
                </label>
                <input
                  id="wa-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full h-12 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-center text-lg tracking-[0.3em] font-semibold"
                />
              </div>
              <Button type="submit" variant="primary" disabled={otpLoading} className="w-full">
                {otpLoading ? 'Verifying...' : 'Verify & Sign In'}
              </Button>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp('');
                  }}
                  className="text-[#77716A] hover:text-[#171717] underline cursor-pointer"
                >
                  Change number
                </button>
                <button
                  type="button"
                  onClick={handleRequestOtp}
                  disabled={otpLoading}
                  className="text-[#171717] font-medium underline cursor-pointer"
                >
                  Resend OTP
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="mt-6 pt-5 border-t border-[#E9E2D8] text-center text-xs text-[#77716A] space-y-2">
        <p>
          New to Utsava?{' '}
          <Link to="/register" className="text-[#171717] font-medium underline">
            Create Customer Account
          </Link>
        </p>
        <p>
          Are you an event vendor or venue?{' '}
          <Link to="/become-a-vendor" className="text-[#171717] font-medium underline">
            Become a Vendor
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
