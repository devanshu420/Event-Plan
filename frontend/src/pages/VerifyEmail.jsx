import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/auth/AuthLayout';
import Button from '../components/common/Button';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, fetchCurrentUser } = useAuth();
  const { showToast } = useApp();

  const tokenParam = searchParams.get('token') || '';
  const [email, setEmail] = useState(searchParams.get('email') || user?.email || '');
  const [otp, setOtp] = useState('');
  const [status, setStatus] = useState(tokenParam ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!tokenParam) return;
    authService
      .verifyEmail({ token: tokenParam })
      .then(async (res) => {
        setStatus('verified');
        setMessage(res.message || 'Email verified successfully.');
        await fetchCurrentUser();
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.message || 'Verification link is invalid or expired.');
      });
  }, [tokenParam, fetchCurrentUser]);

  const handleOtpVerify = async (e) => {
    e.preventDefault();
    setStatus('verifying');
    setMessage('');
    try {
      const res = await authService.verifyEmail({ email, otp });
      setStatus('verified');
      setMessage(res.message || 'Email verified successfully.');
      await fetchCurrentUser();
      showToast('Email verified');
    } catch (err) {
      setStatus('error');
      setMessage(err.message || 'Verification failed.');
    }
  };

  const handleResend = async () => {
    setResending(true);
    setMessage('');
    try {
      const res = await authService.resendEmailVerification(email);
      showToast(res.message || 'Verification email requested');
      setMessage(res.message);
    } catch (err) {
      setMessage(err.message || 'Could not resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout
      title="Verify Your Email"
      subtitle="Enter the 6-digit verification code sent via Nodemailer or open the link from your inbox."
    >
      {message && (
        <div
          role="status"
          className={`mb-4 p-3 rounded-lg text-xs border ${
            status === 'verified'
              ? 'bg-[#2E6F40]/10 border-[#2E6F40]/30 text-[#2E6F40]'
              : status === 'error'
              ? 'bg-[#8A2C2C]/10 border-[#8A2C2C]/30 text-[#8A2C2C]'
              : 'bg-[#F7F3EC] border-[#E9E2D8] text-[#171717]'
          }`}
        >
          {message}
        </div>
      )}

      {status === 'verified' ? (
        <Button onClick={() => navigate('/profile')} variant="primary" className="w-full">
          Continue to Account
        </Button>
      ) : (
        <form onSubmit={handleOtpVerify} className="space-y-4">
          <div>
            <label htmlFor="ve-email" className="block text-xs font-medium text-[#171717] mb-1">
              Email Address
            </label>
            <input
              id="ve-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
            />
          </div>
          <div>
            <label htmlFor="ve-otp" className="block text-xs font-medium text-[#171717] mb-1">
              6-Digit Email Verification Code
            </label>
            <input
              id="ve-otp"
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
          <Button type="submit" variant="primary" disabled={status === 'verifying'} className="w-full">
            {status === 'verifying' ? 'Verifying...' : 'Verify Email Code'}
          </Button>
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="w-full text-center text-xs text-[#77716A] hover:text-[#171717] underline py-2 cursor-pointer"
          >
            {resending ? 'Sending...' : 'Resend Verification Email'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
