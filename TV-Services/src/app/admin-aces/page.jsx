import ThemeSwitcher from '@/component/theme-toggle';
import Image from 'next/image';
import Link from 'next/link';
import React from 'react';
// Same layout as the verify page: .auth-card with a brand side (left) and a .verify-card (right).
// All responsive rules live in app/globals.css (see globals-verify-admin-responsive.css).

export const metadata = {
    title: '403 Forbidden - Access Denied',
    description: 'You do not have permission to access the administrative portal.',
};

export default function AdminAccessPage() {
    return (
        <div className="auth-page admin-page">

            {/* Ambient Background Glow Orbs */}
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

                {/* ==================== LEFT: brand side (hidden on mobile) ==================== */}
                <div className="auth-brand-side max-[700px]:hidden">
                    <div className="auth-brand-glow" aria-hidden="true" />

                    {/* Security badge */}
                    <div className="inline-flex w-fit items-center gap-2 self-start rounded-full border border-[rgba(239,68,68,0.22)] bg-[rgba(239,68,68,0.08)] px-[0.85rem] py-[0.35rem] text-[0.8125rem] font-bold uppercase tracking-[0.03em] text-[#dc2626]">
                        <span className="h-2 w-2 rounded-full bg-[#ef4444] [box-shadow:0_0_0_0_rgba(239,68,68,0.7)] animate-[admin-pulse-dot_2s_infinite]" />
                        <span>HTTP 403 &bull; Restricted Area</span>
                    </div>

                    <Image
                        className="verify-image bg-transparent object-cover"
                        src="/access1.jpg"
                        alt="Access Denied"
                        width={500}
                        height={500}
                        priority
                    />

                    <div className="brand-text">
                        <h3>This area is restricted. Please sign in with an
                            administrator account to continue</h3>
                    </div>

                    {/* Footer note (same slot as the social proof on the verify page) */}
                    <div className="auth-brand-footer">
                        <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgba(239,68,68,0.1)] text-[#dc2626]">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                </svg>
                            </span>
                            <span className="text-[0.8125rem] font-medium text-[#475569] dark:text-[#8b949e]">
                                Restricted to authorized administrators
                            </span>
                        </div>
                    </div>
                </div>

                {/* ==================== RIGHT: message card ==================== */}
                <div className="verify-card">
                    {/* Icon (red version of the verify icon) */}
                    <div className="verify-icon-wrapper">
                        <div className="verify-icon-glow bg-[linear-gradient(135deg,rgba(239,68,68,0.3)_0%,rgba(249,115,22,0.3)_100%)]" />
                        <div className="verify-icon-box border-[rgba(254,202,202,0.9)] bg-[linear-gradient(135deg,#fef2f2_0%,#fff7ed_100%)] text-[#dc2626] [box-shadow:0_10px_20px_-5px_rgba(239,68,68,0.25)]">
                            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                        </div>
                    </div>

                    {/* Title & copy */}
                    <h1 className="verify-title">
                        Access{' '}
                        <span className="bg-[linear-gradient(135deg,#ef4444_0%,#dc2626_50%,#b91c1c_100%)] bg-clip-text [-webkit-text-fill-color:transparent]">
                            Denied
                        </span>
                    </h1>
                    <p className="verify-subtitle">
                        We&apos;re sorry, but you do not have the required
                        permissions to access this page.
                        Please contact the site administrator.
                    </p>

                    {/* Permissions notice */}
                    <div className="admin-notice">
                        <svg className="shrink-0 text-[#ef4444]" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <span>Administrator permissions or elevated role required</span>
                    </div>

                    {/* Action buttons (same buttons as the verify page) */}
                    <div className="admin-actions">
                        <Link href="/Subscription" className="verify-submit-btn no-underline">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                                <polyline points="9 22 9 12 15 12 15 22" />
                            </svg>
                            <span>Back to Home</span>
                        </Link>

                        <Link href="/auth/login" className="auth-social-btn min-h-[3.25rem] rounded-[14px] no-underline">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                                <polyline points="10 17 15 12 10 7" />
                                <line x1="15" y1="12" x2="3" y2="12" />
                            </svg>
                            <span>Switch Account</span>
                        </Link>
                    </div>

                    {/* Footer support prompt */}
                    <div className="verify-footer">
                        <p className="m-0 text-[0.875rem] text-[#64748b]">
                            Need assistance?{' '}
                            <Link
                                href="/auth/register"
                                className="font-semibold text-[#dc2626] no-underline [transition:color_0.15s_ease] hover:text-[#b91c1c] hover:underline"
                            >
                                Contact Site Admin
                            </Link>
                        </p>
                    </div>
                </div>

            </div>
        </div>
    );
}