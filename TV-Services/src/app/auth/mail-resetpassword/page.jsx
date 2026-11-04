'use client';

import React, { useState } from 'react';
import ThemeSwitcher from '@/component/theme-toggle';
import Image from 'next/image';
import Link from 'next/link';
import { forgotPassword } from '@/lib/api';

/*
  FORGOT PASSWORD FLOW
  1. This page (email only)  ->  user enters email, backend emails a reset link
  2. User clicks the link in the email -> opens your "Reset password" page
     (the page with Email + New password + Re-enter password)
*/
export default function ForgotPasswordEmail() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [errorDetails, setErrorDetails] = useState({});

  const validateEmail = () => {
    if (!email.trim()) return 'Email address is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address';
    return '';
  };

  const sendResetLink = async () => {
    setIsSubmitting(true);
    setErrorDetails({});

    try {
      await forgotPassword({ email: email.trim() });
      setIsSent(true);
    } catch (err) {
      const msg = err.message || 'Failed to send reset link';
      const isGoogle = msg.toLowerCase().includes('google');
      const isNotReg = msg.toLowerCase().includes('not registered') || msg.toLowerCase().includes('not found');
      setError(msg);
      setErrorDetails({ isGoogle, isNotReg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationError = validateEmail();

    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    sendResetLink();
  };

  const handleChange = (e) => {
    setEmail(e.target.value);
    if (error) setError('');
  };

  return (
    <div className="auth-page px-[1.19rem] max-[520px]:px-3 max-[520px]:py-4">

      {/* Ambient Lighting Orbs */}
      <div
        className="auth-orb -left-[5%] -top-[10%] h-[400px] w-[480px] bg-[radial-gradient(circle,rgba(255,255,255,0.45)_0%,rgba(255,255,255,0.25)_50%,transparent_70%)] animate-[auth-float-orb_14s_ease-in-out_infinite_alternate]"
        aria-hidden="true"
      />
      <div
        className="auth-orb -bottom-[10%] -right-[5%] h-[580px] w-[580px] bg-[radial-gradient(circle,rgba(255,255,255,0.45)_0%,rgba(251,249,249,0.25)_50%,transparent_70%)] animate-[auth-float-orb_16s_ease-in-out_infinite_alternate-reverse]"
        aria-hidden="true"
      />
      <div className="auth-grid" aria-hidden="true" />

      {/* Main Glassmorphic Two-Column Card */}
      <div className="auth-card min-h-[660px] max-w-[1040px] grid-cols-[1.05fr_1.15fr] animate-[auth-fade-in_0.4s_ease-out] max-[700px]:min-h-0 max-[700px]:max-w-[520px] max-[700px]:grid-cols-1 max-[520px]:rounded-[20px]">
        <div className="auth-toggle-slot"><ThemeSwitcher /></div>

        {/* ==================== LEFT COLUMN: Brand & Title Side ==================== */}
        <div className="auth-brand-side max-[700px]:hidden">
          <div className="auth-brand-glow" aria-hidden="true" />

          <div className="relative z-[2]">
            <div className="auth-brand-badge">
              <span className="auth-pulsing-dot" />
              <span>Account Recovery</span>
            </div>

            <h1 className="auth-brand-title">
              Forgot Password? <br />
              <span className="auth-highlight-text">We Will Email You A Link</span>
            </h1>

            <p className="auth-brand-text">
              Enter the email you used to register. We will send you a secure link
              so you can choose a new password and get back to your TV services.
            </p>

            <div className="auth-image-showcase">
              <Image
                className="auth-tv-image"
                src="/tv.png"
                alt="TV Entertainment Experience"
                width={380}
                height={280}
                style={{ height: 'auto' }}
                priority
              />
            </div>
          </div>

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
                <span className="text-[0.8125rem] font-medium text-[#475569]">Your account is protected with secure encryption</span>
              </div>
            </div>
          </div>
        </div>

        {/* ==================== RIGHT COLUMN ==================== */}
        <div className="auth-form-side">

          {!isSent ? (
            <>
              <div className="mb-7">
                <h2 className="auth-title">Forgot Your Password?</h2>
                <p className="auth-subtitle">Enter your email and we will send you a link to reset your password.</p>
              </div>

              <form className="flex flex-col gap-[1.15rem]" onSubmit={handleSubmit} noValidate>
                {/* Email Field */}
                <div className="auth-input-group">
                  <label htmlFor="forgot-email" className="auth-input-label">
                    Email
                  </label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <svg width="25" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                    </span>
                    <input
                      id="forgot-email"
                      type="email"
                      name="email"
                      placeholder="name@company.com"
                      className="auth-input"
                      value={email}
                      onChange={handleChange}
                      required
                      autoComplete="email"
                    />
                  </div>
                  {error && (
                    <div className="mt-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                      <div>{error}</div>
                      {errorDetails.isGoogle && (
                        <div className="mt-2">
                          <Link href="/auth/login" className="font-bold underline text-indigo-700 dark:text-indigo-300">
                            Signed in with Google? [Sign In with Google &rarr;]
                          </Link>
                        </div>
                      )}
                      {errorDetails.isNotReg && (
                        <div className="mt-2">
                          <Link href="/auth/register" className="font-bold underline text-red-800 dark:text-red-200">
                            New to TV Repair Services? [Register First &rarr;]
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="auth-submit-btn mt-2 rounded-xl bg-[linear-gradient(135deg,#fd1212_0%,#f80d0d_100%)]"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <span className="auth-spinner" />
                      <span>Sending link...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Reset Link</span>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            /* ---------- Success state: link sent ---------- */
            <div className="flex flex-col items-center text-center animate-[auth-fade-in_0.3s_ease]">
              <div className="mb-6 flex h-[76px] w-[76px] items-center justify-center rounded-[22px] border-[1.5px] border-[rgba(199,210,254,0.8)] bg-[linear-gradient(135deg,#eef2ff_0%,#e0f2fe_100%)] text-[#4f46e5] shadow-[0_10px_20px_-5px_rgba(99,102,241,0.2)]">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
              </div>

              <h2 className="auth-title text-center alige-center mb-5" style={{padding:'0 5px'}}>Check Your Email</h2>

              {/* Success confirmation message */}
              <div style={{ background: 'linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%)', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '16px 23px', margin: '5px', marginBottom: '35px', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ minWidth: '24px', marginTop: '2px' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              </div>
              <div>
                <p style={{ margin: '0 0 6px 0', fontSize: '0.9375rem', fontWeight: '600', color: '#166534' }}>
                  Reset link sent successfully!
                </p>
                <p style={{ margin: 0, fontSize: '0.8125rem', lineHeight: '1.5', color: '#15803d' }}>
                  We&apos;ve sent a password reset link to{' '}
                  <span style={{ fontWeight: '700', color: '#0369a1', wordBreak: 'break-all' }}>{email}</span>.
                  Please check your inbox and click the link to set a new password.
                </p>
              </div>
            </div>

              {/* Expiry notice */}
          <div style={{ background: 'linear-gradient(135deg, #e91e1eff 0%, #e05b5bff 100%)', border: '1px solid #f82828ff', borderRadius: '12px', padding: '14px 20px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f0e7e7ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ minWidth: '20px' }}>
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <p style={{ margin: 0, fontSize: '0.8125rem', fontWeight: '500', color: '#000000ff', lineHeight: '1.5' }}>
              This link will expire in <span style={{ fontWeight: '700', color: '#e7dcdcff' }}>15 minutes</span>. If you don&apos;t see the email, check your spam folder or request a new link.
            </p>
          </div>

          {/* Helpful tips */}
          {/* <div style={{ background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '14px 20px' }}>
                <p style={{ margin: '0 0 8px 0', fontSize: '0.8125rem', fontWeight: '600', color: '#1e40af' }}>
                  Didn't receive the email?
                </p>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.8125rem', lineHeight: '1.7', color: '#1e3a5f' }}>
                  <li>Check your spam or junk folder</li>
                  <li>Verify you entered the correct email address</li>
                  <li>Allow a few minutes for delivery</li>
                </ul>
              </div> */}

        </div>
          )}

        {/* Back to Sign In */}
        <div className="mt-6 text-center text-[0.875rem] text-[#64748b]">
          Remember your password?
          <Link href="/auth/login" className="auth-link">
            Sign In
          </Link>
        </div>
      </div>
    </div>
    </div >
  );
}