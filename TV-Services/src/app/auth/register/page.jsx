'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import ThemeSwitcher from "@/component/theme-toggle";
import GoogleAuthButton from "@/component/GoogleAuthButton";
import { registerUser } from "@/lib/api";
// NOTE: `import style from './register.module.css'` removed. Styles now come from
// Tailwind utilities + the shared classes added to app/globals.css.

export default function Register() {
  const [user, setUser] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeTerms: true,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [passwordfill, setPasswordfill] = useState(false);

  const router = useRouter();

  // Compute password strength (0 to 100)
  const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, label: '', color: '#e2e8f0' };
    let score = 0;
    if (pass.length >= 6) score += 30;
    if (pass.length >= 10) score += 20;
    if (/[0-9]/.test(pass)) score += 25;
    if (/[^A-Za-z0-9]/.test(pass)) score += 25;

    if (score <= 30) return { score, label: 'Weak', color: '#ef4444' };
    if (score <= 70) return { score, label: 'Medium', color: '#f59e0b' };
    return { score: 100, label: 'Strong', color: '#10b981' };
  };

  const passwordStrength = getPasswordStrength(user.password);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setUser((prevUser) => ({
      ...prevUser,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!user.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(user.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!user.password) {
      newErrors.password = 'Password is required';
    } else if (user.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (user.confirmPassword && user.password !== user.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    if (user.password.length >= 8) {
      setPasswordfill(true)
    }
    return newErrors;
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
      await registerUser({
        name: user.name || user.email.split('@')[0],
        email: user.email.trim(),
        password: user.password,
      });
      setIsSuccess(true);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('verify_email', user.email.trim());
      }
      setTimeout(() => {
        router.push(`/auth/verification?email=${encodeURIComponent(user.email.trim())}`);
      }, 500);
    } catch (err) {
      const msg = err.message || 'Registration failed';
      setErrors({ general: msg });
    } finally {
      setIsSubmitting(false);
    }
  };
  const moveOpt = () => {
    if (user.email) {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('verify_email', user.email);
      }
      router.push(`/auth/verification?email=${encodeURIComponent(user.email)}`);
    } else {
      router.push('/auth/verification');
    }
  };

  return (
    <div className="auth-page px-[1.19rem] max-[520px]:px-3 max-[520px]:py-4">

      {/* Dynamic Mixed Double Color Ambient Lighting Orbs */}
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
            {/* Top Tagline Badge */}
            <div className="auth-brand-badge">
              <span className="auth-pulsing-dot" />
              <span>Next-Gen Platform</span>
            </div>

            {/* Main Title */}
            <h1 className="auth-brand-title">
              Register &amp; <br />
              <span className="auth-highlight-text">Elevate Your Workflow</span>
            </h1>

            {/* Professional Value Proposition */}
            <p className="auth-brand-text">
              Create your account to explore our TV services,
              discover exciting entertainment packages, and enjoy a viewing experience tailored to you.
            </p>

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
                <span className="text-[0.8125rem] font-medium text-[var(--text-muted)]">Trusted by 50,000+ teams worldwide</span>
              </div>
            </div>
          </div>
        </div>

        {/* ==================== RIGHT COLUMN: Register Form Side ==================== */}
        <div className="auth-form-side">
          <div className="mb-7">
            <h2 className="auth-title">Create an Account</h2>
            <p className="auth-subtitle">Enter your details below to create your account.</p>
          </div>

          {/* Form with email & password */}
          {/* Register Server Error Banner */}
          {errors.general && (
            <div className="mb-4 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {errors.general}
              {errors.general.toLowerCase().includes('already registered') && (
                <div className="mt-2">
                  <a href="/auth/login" className="font-bold underline text-red-800 dark:text-red-200">
                    Sign in with email and password &rarr;
                  </a>
                </div>
              )}
            </div>
          )}

          <form className="flex flex-col gap-[1.15rem]" onSubmit={handleSubmit} noValidate>

            {/* Email Field */}
            <div className="auth-input-group">
              <label htmlFor="email" className="auth-input-label">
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
                  id="email"
                  type="email"
                  name="email"
                  placeholder="name@company.com"
                  className="auth-input"
                  value={user.email}
                  onChange={handleChange}
                  required
                  autoComplete="email"
                />
              </div>
              {errors.email && (
                <span className="mt-[0.15rem] text-[0.75rem] text-[#ef4444]">
                  {errors.email}
                </span>
              )}
            </div>

            {/* Password Field */}
            <div className="auth-input-group">
              <label htmlFor="password" className="auth-input-label">
                Password
              </label>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">
                  <svg width="25" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Create a secure password"
                  className="auth-input"
                  value={user.password}
                  onChange={handleChange}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className='m-1'>
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className='m-1'>
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Password strength meter */}
              {user.password.length > 0 && (
                <div className="mt-1 flex flex-col gap-[0.35rem]">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[#e2e8f0]">
                    <div
                      className="h-full rounded-full [transition:width_0.3s_ease,background-color_0.3s_ease]"
                      style={{
                        width: `${passwordStrength.score}%`,
                        backgroundColor: passwordStrength.color,
                      }}
                    />
                  </div>
                  <span
                    className="flex justify-end text-[0.75rem] font-medium"
                    style={{ color: passwordStrength.color }}
                  >
                    {passwordStrength.label} Password
                  </span>
                </div>
              )}

              {errors.password && (
                <span className="mt-[0.15rem] text-[0.75rem] text-[#ef4444]">
                  {errors.password}
                </span>
              )}
            </div>

            {/* Success Feedback */}


            {/* Submit Button */}
            <button
              type="submit"
              className="auth-submit-btn mt-2 rounded-xl bg-[linear-gradient(135deg,#fd1212_0%,#f80d0d_100%)]"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="auth-spinner" />
                  <span>Registering...</span>
                </>
              ) : (
                <>
                  {passwordfill ? <span>Send OTP</span> : <span>Register</span>}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>
            <div className="auth-divider">
              <span>or</span>
            </div>
            {/* Quick Social Buttons */}
            <div className="mb-6 flex w-full flex-col gap-[0.85rem]">
              <GoogleAuthButton onError={(msg) => setErrors({ general: msg })} />
            </div>
          </form>

          {/* Switch to Sign In */}
          <div className="mt-6 text-center text-[0.875rem] text-[#64748b]">
            Already have an account?
            <a href="/auth/login" className="auth-link">
              Sign In
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}