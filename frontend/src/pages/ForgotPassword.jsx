import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, MessageSquare } from 'lucide-react';
import AuthLayout from '../components/auth/AuthLayout';
import Button from '../components/common/Button';
import { authService } from '../services/authService';
import { useApp } from '../context/AppContext';

export default function ForgotPassword() {
  const { showToast } = useApp();
  const navigate = useNavigate();

  const [channel, setChannel] = useState('EMAIL'); // 'EMAIL' | 'WHATSAPP'
  const [identifier, setIdentifier] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleRequestRecovery = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    setLoading(true);
    try {
      const res =
        channel === 'EMAIL'
          ? await authService.forgotPasswordEmail(identifier)
          : await authService.forgotPasswordMobile(identifier);
      setOtpSent(true);
      setStatusMsg(res.message);
      showToast('Recovery instructions sent');
    } catch (err) {
      setErrorMsg(err.message || 'Recovery request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await authService.verifyForgotPasswordOtp({
        channel,
        identifier,
        otp,
      });
      navigate(`/reset-password?token=${encodeURIComponent(res.resetToken)}`);
    } catch (err) {
      setErrorMsg(err.message || 'Invalid or expired code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Recover access via Email OTP/reset link or registered mobile WhatsApp OTP."
    >
      <div
        role="tablist"
        aria-label="Recovery channel"
        className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F7F3EC] border border-[#E9E2D8] mb-5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={channel === 'EMAIL'}
          onClick={() => {
            setChannel('EMAIL');
            setOtpSent(false);
            setIdentifier('');
            setErrorMsg('');
            setStatusMsg('');
          }}
          className={`min-h-[40px] rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            channel === 'EMAIL' ? 'bg-[#FFFFFF] text-[#171717] border-b-2 border-[#C4A477]' : 'text-[#77716A]'
          }`}
        >
          <Mail className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Email Recovery</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={channel === 'WHATSAPP'}
          onClick={() => {
            setChannel('WHATSAPP');
            setOtpSent(false);
            setIdentifier('+91');
            setErrorMsg('');
            setStatusMsg('');
          }}
          className={`min-h-[40px] rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            channel === 'WHATSAPP' ? 'bg-[#FFFFFF] text-[#171717] border-b-2 border-[#C4A477]' : 'text-[#77716A]'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
          <span>WhatsApp OTP</span>
        </button>
      </div>

      {errorMsg && (
        <div role="alert" className="mb-4 p-3 rounded-lg bg-[#8A2C2C]/10 border border-[#8A2C2C]/30 text-xs text-[#8A2C2C]">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div role="status" className="mb-4 p-3 rounded-lg bg-[#F7F3EC] border border-[#E9E2D8] text-xs text-[#171717]">
          {statusMsg}
        </div>
      )}

      {!otpSent ? (
        <form onSubmit={handleRequestRecovery} className="space-y-4">
          <div>
            <label htmlFor="fp-id" className="block text-xs font-medium text-[#171717] mb-1">
              {channel === 'EMAIL' ? 'Registered Email Address' : 'Registered Mobile Number (with Country Code)'}
            </label>
            <input
              id="fp-id"
              type={channel === 'EMAIL' ? 'email' : 'tel'}
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={channel === 'EMAIL' ? 'you@example.com' : '+919876543210'}
              className="w-full h-11 px-3.5 rounded-md border border-[#E9E2D8] bg-[#FFFFFF] text-sm"
            />
          </div>
          <Button type="submit" variant="primary" disabled={loading} className="w-full">
            {loading
              ? 'Sending...'
              : channel === 'EMAIL'
              ? 'Send Recovery Email'
              : 'Send WhatsApp Recovery OTP'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div>
            <label htmlFor="fp-otp" className="block text-xs font-medium text-[#171717] mb-1">
              Enter 6-Digit Recovery OTP
            </label>
            <input
              id="fp-otp"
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
          <Button type="submit" variant="primary" disabled={loading} className="w-full">
            {loading ? 'Verifying...' : 'Verify Recovery OTP'}
          </Button>
          <button
            type="button"
            onClick={() => setOtpSent(false)}
            className="w-full text-center text-xs text-[#77716A] underline cursor-pointer"
          >
            Try another email or mobile
          </button>
        </form>
      )}

      <div className="mt-6 pt-4 border-t border-[#E9E2D8] text-center text-xs">
        <Link to="/login" className="text-[#77716A] hover:text-[#171717] underline">
          Back to Sign In
        </Link>
      </div>
    </AuthLayout>
  );
}
