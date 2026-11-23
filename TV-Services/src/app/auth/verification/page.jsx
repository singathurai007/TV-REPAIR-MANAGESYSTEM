'use client';

import React, { useRef, useState, useEffect, Suspense } from 'react';
import ThemeSwitcher from '@/component/theme-toggle';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { verifyOtp, resendOtp } from '@/lib/api';
// NOTE: `import './verifiy.module.css'` removed. All verify styles (verify-*, otp-box,
// keyframes and the responsive rules) now live in app/globals.css.

function VerifyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Resend code countdown timer
  const [timer, setTimer] = useState(59);
  const canResend = timer <= 0;

  // References to the 4 input fields
  const inputRefs = useRef([]);

  // Auto-focus first input on load & retrieve email
  useEffect(() => {
    inputRefs.current[0]?.focus();
    const queryEmail = searchParams.get('email');
    const storedEmail = typeof window !== 'undefined' ? sessionStorage.getItem('verify_email') : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEmail(queryEmail || storedEmail || 'your email');
  }, [searchParams]);

  // Timer countdown effect
  useEffect(() => {
    if (timer <= 0) return;
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  // Handle single digit input
  const handleChange = (index, value) => {
    // Only accept numeric values
    const cleanVal = value.replace(/[^0-9]/g, '');

    const newOtp = [...otp];

    if (!cleanVal) {
      newOtp[index] = '';
      setOtp(newOtp);
      setError('');
      return;
    }

    // Take the last entered character if user types over existing
    const digit = cleanVal.slice(-1);
    newOtp[index] = digit;
    setOtp(newOtp);
    setError('');

    // Auto-advance focus to the next input box
    if (digit && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newOtp.every((d) => d !== '') && newOtp.join('').length === 4) {
      executeVerify(newOtp.join(''));
    }
  };

  // Handle backspace and arrow navigation
  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        // Move to previous box if current is empty
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index > 3) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle copy-pasting a 4-digit code directly
  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData
      .getData('text')
      .replace(/[^0-9]/g, '')
      .slice(0, 4);

    if (!pastedData) return;

    const newOtp = [...otp];
    for (let i = 0; i < pastedData.length; i++) {
      newOtp[i] = pastedData[i];
    }
    setOtp(newOtp);
    setError('');

    // Focus the next empty input or the last filled one
    const focusIndex = Math.min(pastedData.length, 3);
    inputRefs.current[focusIndex]?.focus();

    if (pastedData.length === 4) {
      executeVerify(pastedData);
    }
  };

  // Handle Resend Click
  const handleResend = async () => {
    if (!canResend) return;
    try {
      await resendOtp({ email: email.trim() });
      setTimer(59);
      setOtp(['', '', '', '']);
      setError('');
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.message || 'Failed to resend OTP. Please try again.');
    }
  };

  const executeVerify = async (verificationCode) => {
    if (!verificationCode || verificationCode.length < 4) return;
    setIsSubmitting(true);
    setError('');

    try {
      await verifyOtp({ email: email.trim(), otp: verificationCode });
      setIsSuccess(true);
      setTimeout(() => {
        router.push('/profile-setup');
      }, 600);
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP. Please check and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Form Submission
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    const verificationCode = otp.join('');

    if (verificationCode.length < 4) {
      setError('Please enter the complete 4-digit verification code.');
      return;
    }

    await executeVerify(verificationCode);
  };

  return (
    <div className="auth-page verify-page">
      {/* Top Tagline Badge */}
      {/* Background ambient dual-color lighting */}
      <div className="verify-orb-left" aria-hidden="true" />
      <div className="verify-orb-right" aria-hidden="true" />
      <div className="verify-grid" aria-hidden="true" />
      <div
        className="auth-orb -left-[5%] -top-[10%] h-[580px] w-[580px] bg-[radial-gradient(circle,rgba(220,38,38,0.12)_0%,rgba(99,102,241,0.08)_50%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(239,68,68,0.16)_0%,rgba(99,102,241,0.12)_50%,transparent_70%)] animate-[auth-float-orb_14s_ease-in-out_infinite_alternate]"
        aria-hidden="true"
      />
      <div
        className="auth-orb -bottom-[10%] -right-[5%] h-[580px] w-[580px] bg-[radial-gradient(circle,rgba(99,102,241,0.12)_0%,rgba(220,38,38,0.08)_50%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(99,102,241,0.16)_0%,rgba(239,68,68,0.12)_50%,transparent_70%)] animate-[auth-float-orb_16s_ease-in-out_infinite_alternate-reverse]"
        aria-hidden="true"
      />
      <div className="auth-grid" aria-hidden="true" />
      {/* Main Glassmorphic Card */}
      <div className="auth-card min-h-[660px] max-w-[1040px] grid-cols-[1.05fr_1.15fr] animate-[auth-fade-in_0.4s_ease-out] max-[700px]:min-h-0 max-[700px]:max-w-[520px] max-[700px]:grid-cols-1 max-[520px]:rounded-[20px]">
        <div className="auth-toggle-slot"><ThemeSwitcher /></div>
        <div className="auth-brand-side max-[700px]:hidden">
          <div className="auth-brand-glow" aria-hidden="true" />
          <div className="auth-brand-badge w-fit">
            <span className="auth-pulsing-dot" />
            <span>Next-Gen Platform</span>
          </div>
          <Image
            src="/otp.png"
            alt="otp verification image"
            width={500}
            height={500}
            className="verify-image bg-transparent"
          />
          <div className="brand-text">
            <h3>Please verify your
              email address to activate
              your account</h3>
          </div>
          {/* Social Proof Footer */}
          <div className="auth-brand-footer">
            <div className="flex items-center gap-4 max-[520px]:flex-col max-[520px]:items-start max-[520px]:gap-2">
              <div className="flex items-center">
                <div className="auth-avatar bg-[linear-gradient(135deg,#6366f1,#4f46e5)]">JD</div>
                <div className="auth-avatar bg-[linear-gradient(135deg,#06b6d4,#0284c7)]">AS</div>
                <div className="auth-avatar bg-[linear-gradient(135deg,#ec4899,#d946ef)]">RK</div>
                <div className="auth-avatar bg-[#1e293b] text-[0.6875rem]">+12k</div>
              </div>
              <div className="flex flex-col">
                <div className="mb-[0.15rem] flex items-center gap-[0.2rem] text-[#f59e0b]">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  ))}
                </div>
                <span className="text-[0.8125rem] font-medium text-[#475569] dark:text-[#8b949e]">Trusted by 50,000+ teams worldwide</span>
              </div>
            </div>
          </div>
        </div>
        <div className="verify-card">
          {/* Verification Icon */}
          <div className="verify-icon-wrapper">
            <div className="verify-icon-glow" />
            <div className="verify-icon-box">
              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </div>
          </div>

          {/* Title & Copy */}
          <h1 className="verify-title">Verify Your Email</h1>
          <p className="verify-subtitle">
            We have sent a 4-digit verification code to <br />
            <span className="verify-email-badge">{email}</span>
          </p>

          {/* OTP Input Form */}
          <form className="verify-form" onSubmit={handleSubmit} noValidate>

            {/* 4 Box Digits */}
            <div className="otp-inputs-row" onPaste={handlePaste}>
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  value={digit}
                  className={`otp-box ${digit ? 'filled' : ''} ${error ? 'error' : ''}`}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  aria-label={`Digit ${index + 1}`}
                />
              ))}
            </div>

            {/* Error Message */}
            {error && <div className="verify-error-text">{error}</div>}

            {/* Submit Action Button */}
            <button
              type="submit"
              className="verify-submit-btn"
              disabled={isSubmitting || isSuccess}
            >
              {isSubmitting ? (
                <>
                  <span className="verify-spinner" />
                  <span>Verifying...</span>
                </>
              ) : isSuccess ? (
                <span>Verified ✓</span>
              ) : (
                <>
                  <span>Verify Code</span>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>

            {/* Resend Code Section */}
            <div className="verify-resend-row">
              <span>Didn&apos;t receive the code?</span>
              {canResend ? (
                <button
                  type="button"
                  className="verify-resend-btn"
                  onClick={handleResend}
                >
                  Resend Code
                </button>
              ) : (
                <span className="verify-timer-text">
                  Resend in 0:{timer < 10 ? `0${timer}` : timer}
                </span>
              )}
            </div>
          </form>

          {/* Footer Navigation */}
          <div className="verify-footer">
            <Link href="/auth/register" className="verify-back-link">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              <span>Back to Registration</span>
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}

export default function Verify() {
  return (
    <Suspense
      fallback={
        <div className="verify-container">
          <div className="verify-card">
            <p className="text-center text-[#94a3b8]">Loading verification...</p>
          </div>
        </div>
      }
    >
      <VerifyForm />
    </Suspense>
  );
}