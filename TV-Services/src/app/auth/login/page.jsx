'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ThemeSwitcher from '../../../component/theme-toggle';
import GoogleAuthButton from '../../../component/GoogleAuthButton';
import { loginUser, getShopProfile, checkActiveSubscription } from '../../../lib/api';
import { setMyPlan } from '../../../lib/mechanic-plan';

export default function Login() {
  const router = useRouter();

  const [user, setUser] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setUser((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    // Clear error on field edit
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const validationErrors = {};

    // Email validation
    if (!user.email.trim()) {
      validationErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) {
      validationErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (!user.password.trim()) {
      validationErrors.password = 'Password is required';
    } else if (user.password.length < 8) {
      validationErrors.password = 'Password must be at least 8 characters';
    }

    return validationErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const data = await loginUser({ email: user.email.trim(), password: user.password });
      setIsSuccess(true);
      const isStaff = data?.user?.role === 'TENANT_STAFF' || data?.user?.isStaffOnly;
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('auth_user_email', user.email.trim());
        sessionStorage.setItem('auth_user_role', isStaff ? 'employee' : 'owner');
        localStorage.setItem('auth_user_role', isStaff ? 'employee' : 'owner');
        if (isStaff) {
          sessionStorage.setItem('auth_parent_shop', data.user.parentShopEmail || '');
          localStorage.setItem('auth_parent_shop', data.user.parentShopEmail || '');
          sessionStorage.setItem('auth_staff_name', data.user.name || '');
          localStorage.setItem('auth_staff_name', data.user.name || '');
        } else {
          sessionStorage.removeItem('auth_parent_shop');
          localStorage.removeItem('auth_parent_shop');
          sessionStorage.removeItem('auth_staff_name');
          localStorage.removeItem('auth_staff_name');
        }
      }

      // Check shop profile and admin approval status
      let hasShop = data?.user?.hasShopProfile;
      let isApproved = data?.user?.isApproved;

      if (!isStaff && hasShop === undefined) {
        try {
          const profile = await getShopProfile(user.email.trim());
          hasShop = !!profile?.isAlreadyRegistered;
          isApproved = !!profile?.isApproved;
        } catch {
          // fallback
        }
      }

      // Check if subscription is already approved and active
      let subCheck = { isActive: false, plan: null };
      if (!isStaff && hasShop && isApproved) {
        try {
          subCheck = await checkActiveSubscription(user.email.trim());
          if (subCheck.isActive && subCheck.plan) {
            setMyPlan(subCheck.plan);
          }
        } catch {
          // fallback
        }
      }

      setTimeout(() => {
        if (isStaff) {
          // Staff user: only show and navigate to mechanic-leads
          router.push('/mechanic-leads');
          return;
        }
        if (!hasShop) {
          // Step 1: Shop setup not yet filled -> go to profile-setup
          router.push('/profile-setup');
        } else if (!isApproved) {
          // Step 2: Shop setup filled but NOT approved by admin yet -> Access Denied page!
          router.push('/admin-aces');
        } else if (subCheck.isActive) {
          // Step 3: Admin approved & subscription Active -> go straight to mechanic-leads!
          router.push('/mechanic-leads');
        } else {
          // Step 4: Admin approved but no active subscription -> Subscription pricing page!
          router.push('/Subscription');
        }
      }, 500);
    } catch (err) {
      const msg = err.message || 'Login failed';
      const isGoogleRegistered = msg.toLowerCase().includes('google');
      const isNotRegistered = msg.toLowerCase().includes('not registered') || msg.toLowerCase().includes('user not found');
      const isUnverified = msg.toLowerCase().includes('verify') || msg.toLowerCase().includes('verification');

      setErrors({
        general: msg,
        isGoogleRegistered,
        notRegistered: isNotRegistered,
        unverified: isUnverified,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page login-page">
      {/* Ambient Glowing Lighting Orbs */}
      <div
        className="auth-orb -left-[5%] -top-[10%] h-[580px] w-[580px] bg-[radial-gradient(circle,rgba(220,38,38,0.12)_0%,rgba(99,102,241,0.08)_50%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(239,68,68,0.16)_0%,rgba(99,102,241,0.12)_50%,transparent_70%)] animate-[auth-float-orb_14s_ease-in-out_infinite_alternate]"
        aria-hidden="true"
      />
      <div
        className="auth-orb -bottom-[10%] -right-[5%] h-[580px] w-[580px] bg-[radial-gradient(circle,rgba(99,102,241,0.12)_0%,rgba(220,38,38,0.08)_50%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(99,102,241,0.16)_0%,rgba(239,68,68,0.12)_50%,transparent_70%)] animate-[auth-float-orb_16s_ease-in-out_infinite_alternate-reverse]"
        aria-hidden="true"
      />
      <div className="auth-grid" aria-hidden="true" />

      {/* Main Glassmorphic Two-Column Card */}
      <div className="auth-card min-h-[660px] max-w-[1040px] grid-cols-[1.05fr_1.15fr] animate-[auth-fade-in_0.4s_ease-out] max-[700px]:min-h-0 max-[700px]:max-w-[520px] max-[700px]:grid-cols-1 max-[520px]:rounded-[20px]">
        <div className="auth-toggle-slot"><ThemeSwitcher /></div>
        {/* ==================== LEFT COLUMN: Brand Showcase ==================== */}
        <div className="auth-brand-side max-[700px]:hidden">
          <div className="auth-brand-glow" aria-hidden="true" />

          <div className="relative z-[2]">
            {/* Top Tagline Badge */}
            <div className="auth-brand-badge">
              <span className="auth-pulsing-dot" />
              <span>Next-Gen Platform</span>
            </div>

            {/* Main Title */}
            <h1 className="auth-brand-title">
              Welcome Back &amp; <br />
              <span className="auth-highlight-text">Elevate Your Stream</span>
            </h1>

            {/* Value Proposition */}
            <p className="auth-brand-text">
              Sign in to manage your TV entertainment packages, access your custom watchlist,
              and pick up your favorite shows right where you left off.
            </p>

            {/* TV Image Showcase with 3D Float Effect */}
            <div className="auth-image-showcase">
              <Image
                className="auth-tv-image"
                src='/tv.png'
                alt='TV Entertainment Experience'
                width={380}
                height={280}
                style={{ height: 'auto' }}
                priority
              />
            </div>

            {/* Feature Highlights */}
            <div className="mt-4 flex flex-wrap gap-2">
              <div className="inline-flex items-center gap-[0.4rem] rounded-lg border border-[var(--bg-card-border)] bg-[var(--bg-surface)] px-3 py-[0.35rem] text-[0.75rem] font-semibold text-[var(--text-secondary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] [&_svg]:text-[#06b6d4]">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>4K Ultra HD</span>
              </div>
              <div className="inline-flex items-center gap-[0.4rem] rounded-lg border border-[var(--bg-card-border)] bg-[var(--bg-surface)] px-3 py-[0.35rem] text-[0.75rem] font-semibold text-[var(--text-secondary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] [&_svg]:text-[#06b6d4]">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
                <span>Zero Ads</span>
              </div>
              <div className="inline-flex items-center gap-[0.4rem] rounded-lg border border-[var(--bg-card-border)] bg-[var(--bg-surface)] px-3 py-[0.35rem] text-[0.75rem] font-semibold text-[var(--text-secondary)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] [&_svg]:text-[#06b6d4]">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <line x1="8" y1="21" x2="16" y2="21" />
                  <line x1="12" y1="17" x2="12" y2="21" />
                </svg>
                <span>Multi-Device Sync</span>
              </div>
            </div>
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
                <span className="text-[0.8125rem] font-medium text-[var(--text-muted)]">Trusted by 50,000+ streamers worldwide</span>
              </div>
            </div>
          </div>
        </div>

        {/* ==================== RIGHT COLUMN: Login Form ==================== */}
        <div className="auth-form-side">
          <div className="mb-7">
            <h2 className="auth-title">Sign In to Account</h2>
            <p className="auth-subtitle">Enter your email and password to access your dashboard.</p>
          </div>

          {/* Interactive Form */}
          {/* Server Error Banners */}
          {errors.isGoogleRegistered && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
              <span>You registered with &apos;Continue with Google&apos;. Please log in with Google.</span>
            </div>
          )}

          {errors.notRegistered && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              <span>This email is not registered. Please register first.</span>
              <Link href="/auth/register" className="ml-2 font-bold underline hover:text-red-900">
                Register First &rarr;
              </Link>
            </div>
          )}

          {errors.unverified && (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
              <span>Please verify your email to continue.</span>
              <Link href={`/auth/verification?email=${encodeURIComponent(user.email)}`} className="ml-2 font-bold underline hover:text-amber-950">
                Enter OTP Now &rarr;
              </Link>
            </div>
          )}

          {errors.general && !errors.isGoogleRegistered && !errors.notRegistered && !errors.unverified && (
            <div className="mb-4 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {errors.general}
            </div>
          )}

          <form className="flex flex-col gap-[1.15rem]" onSubmit={handleSubmit} noValidate>
            {/* Email Field */}
            <div className="auth-input-group">
              <label htmlFor="login-email" className="auth-input-label">
                Email
              </label>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  placeholder="name@example.com"
                  className="auth-input"
                  value={user.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                />
              </div>
              {errors.email && (
                <span className="mt-[0.15rem] text-[0.75rem] font-medium text-[#ef4444] animate-[auth-fade-in_0.2s_ease]">
                  {errors.email}
                </span>
              )}
            </div>

            {/* Password Field */}
            <div className="auth-input-group">
              <div className="auth-input-label">
                <label htmlFor="login-password">Password</label>
              </div>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter your password"
                  className="auth-input"
                  value={user.password}
                  onChange={handleChange}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && (
                <span className="mt-[0.15rem] text-[0.75rem] font-medium text-[#ef4444] animate-[auth-fade-in_0.2s_ease]">
                  {errors.password}
                </span>
              )}
            </div>

            {/* Remember Me & Forgot Password Row */}
            <div className="mt-[0.15rem] flex items-center justify-between max-[480px]:flex-col max-[480px]:items-start max-[480px]:gap-[0.65rem]">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  name="rememberMe"
                  checked={user.rememberMe}
                  onChange={handleChange}
                  className="h-4 w-4 cursor-pointer rounded-[4px] accent-[var(--accent)]"
                />
                <span className="cursor-pointer select-none text-[0.8125rem] text-[var(--text-muted)]">Remember me for 30 days</span>
              </label>

              <Link
                href="/auth/mail-resetpassword"
                className="cursor-pointer text-[0.8125rem] font-semibold text-[#4f46e5] no-underline [transition:color_0.2s_ease] hover:text-[#3730a3] hover:underline dark:text-[#818cf8] dark:hover:text-[#a5b4fc]"
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="auth-submit-btn mb-4 mt-[0.95rem] rounded-[13px] bg-[linear-gradient(135deg,#fb0d0d_0%,#ff0a0a_100%)]"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="auth-spinner" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>
          </form>


          <div className="auth-divider">
            <span>or</span>
          </div>

          <div className="mb-6 flex w-full flex-col gap-[0.85rem]">
            <GoogleAuthButton onError={(msg) => setErrors({ general: msg })} />
          </div>
          {/* Switch to Sign Up */}
          <div className="mt-6 text-center text-[0.875rem] text-[var(--text-muted)]">
            Don&apos;t have an account?
            <Link href="/auth/register" className="auth-link">
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}