'use client';

import React, { useState } from 'react';
import ThemeSwitcher from '../../component/theme-toggle';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const Svg = ({ children, size = 18, sw = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const SHIELD = 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z';
// Small reusable eye icon (show / hide password)
function EyeIcon({ open }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="m-1">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="m-1">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
// Lock icon used inside both password inputs
function LockIcon() {
  return (
    <svg width="25" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export default function ForgotPassword() {
  const router = useRouter();

  const [user, setUser] = useState({
    password: '',
    confirmPassword: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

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
    const { name, value } = e.target;
    setUser((prev) => ({ ...prev, [name]: value }));

    // Clear the error of the field being edited
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!user.password) {
      newErrors.password = 'New password is required';
    } else if (user.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (!user.confirmPassword) {
      newErrors.confirmPassword = 'Please re-enter your new password';
    } else if (user.password !== user.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    return newErrors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    // Simulate reset-password API call (replace with your real API)
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);

      setTimeout(() => {
        router.push('/auth/login');
      }, 1500);
    }, 1000);
  };

  return (
    <div className="auth-page admin-login-page">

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
            {/* Top Tagline Badge */}
            <div className="adm-tag">
              <Svg size={14} sw={2.5}><path d={SHIELD} /></Svg>
              <span>Account Recovery</span>
            </div>

            {/* Main Title */}
            <h1 className="auth-brand-title">
              Forgot Password? <br />
              <span className="auth-highlight-text">Reset It In Seconds</span>
            </h1>

            {/* Description */}
            <p className="auth-brand-text">
              Enter your registered email and choose a new password.
              You will be back to your favorite shows and TV packages in no time.
            </p>

            <div className="adm-image-wrap">
              <div className="adm-live-badge">
                <span className="adm-live-dot" />
                <span>Secure gateway active</span>
              </div>
              <Image
                className="adm-image"
                src="/access.jpg"
                alt="Admin Access Security"
                width={520}
                height={300}
                style={{ height: 'auto' }}
                priority
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <div className="adm-chip">
                <Svg size={13} sw={2.5}><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></Svg>
                <span>256-Bit SSL</span>
              </div>
              <div className="adm-chip">
                <Svg size={13} sw={2.5}><path d={SHIELD} /></Svg>
                <span>RBAC Enforced</span>
              </div>
              <div className="adm-chip">
                <Svg size={13} sw={2.5}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></Svg>
                <span>Live Audit</span>
              </div>
            </div>
          </div>

          {/* Social Proof Footer */}
          <div className="auth-brand-footer">
            <div className="adm-footer-note">
              <Svg size={14}><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></Svg>
              <span>All login activity and IP traces are encrypted &amp; monitored.</span>
            </div>
          </div>
        </div>

        {/* ==================== RIGHT COLUMN: Forgot Password Form ==================== */}
        <div className="auth-form-side">
          <div className="mb-7">
            <h2 className="auth-title"> Admin Reset Password</h2>
            <p className="auth-subtitle">Enter your email and set a new password for your account.</p>
          </div>

          <form className="flex flex-col gap-[1.15rem]" onSubmit={handleSubmit} noValidate>

            {/* Email Field */}


            {/* New Password Field */}
            <div className="auth-input-group">
              <label htmlFor="forgot-password" className="auth-input-label">
                New Password
              </label>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">
                  <LockIcon />
                </span>
                <input
                  id="forgot-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Create a new password"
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
                  <EyeIcon open={showPassword} />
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

            {/* Re-enter Password Field */}
            <div className="auth-input-group">
              <label htmlFor="forgot-confirm-password" className="auth-input-label">
                Re-enter Password
              </label>
              <div className="auth-input-wrapper">
                <span className="auth-input-icon">
                  <LockIcon />
                </span>
                <input
                  id="forgot-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  placeholder="Re-enter your new password"
                  className="auth-input"
                  value={user.confirmPassword}
                  onChange={handleChange}
                  required
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon open={showConfirmPassword} />
                </button>
              </div>
              {errors.confirmPassword && (
                <span className="mt-[0.15rem] text-[0.75rem] text-[#ef4444]">
                  {errors.confirmPassword}
                </span>
              )}
            </div>

            {/* Success Feedback Banner */}
            {isSuccess && (
              <div
                className="flex items-center gap-3 rounded-xl border border-[#a7f3d0] bg-[#ecfdf5] px-4 py-[0.85rem] text-[0.875rem] font-medium text-[#065f46] animate-[auth-fade-in_0.3s_ease]"
                role="status"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                  <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
                <span>We’ve sent a password reset link to your email address. The link is valid for 15 minutes. Please follow it to set a new password.</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="auth-submit-btn mt-2 rounded-xl bg-[linear-gradient(135deg,#fd1212_0%,#f80d0d_100%)]"
              disabled={isSubmitting || isSuccess}
            >
              {isSubmitting ? (
                <>
                  <span className="auth-spinner" />
                  <span>Resetting...</span>
                </>
              ) : (
                <>
                  <span>Reset Password</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>
          </form>

          {/* Back to Sign In */}
          <div className="mt-6 text-center text-[0.875rem] text-[#64748b]">
            Remember your password?
            <Link href="/auth/admin" className="auth-link">
              Sign In
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}