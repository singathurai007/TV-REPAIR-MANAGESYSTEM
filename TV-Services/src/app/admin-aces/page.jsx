"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ThemeSwitcher from '@/component/theme-toggle';
import { getShopProfile, getAuthUserEmail, checkActiveSubscription } from '@/lib/api';
import { setMyPlan } from '@/lib/mechanic-plan';

export default function AdminAccessPage() {
    const router = useRouter();
    const [isChecking, setIsChecking] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');
    const [isApproved, setIsApproved] = useState(false);

    // Check approval status on page load and poll every 4 seconds
    useEffect(() => {
        let isMounted = true;

        async function verifyStatus() {
            try {
                const userEmail = getAuthUserEmail();
                if (!userEmail) return;

                const profile = await getShopProfile(userEmail);
                if (!isMounted) return;

                if (profile?.isAlreadyRegistered && profile?.isApproved) {
                    setIsApproved(true);
                    setStatusMessage('Congratulations! Your shop has been approved by the Admin.');
                    const subCheck = await checkActiveSubscription(userEmail);
                    if (subCheck.isActive) {
                        if (subCheck.plan) setMyPlan(subCheck.plan);
                        setTimeout(() => {
                            router.push('/mechanic-leads');
                        }, 1000);
                    } else {
                        setTimeout(() => {
                            router.push('/Subscription');
                        }, 1000);
                    }
                }
            } catch {
                // Not authenticated or network issue
            }
        }

        verifyStatus();
        const intervalId = setInterval(verifyStatus, 4000);

        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };
    }, [router]);

    // Manual check approval handler
    const handleCheckApproval = async () => {
        setIsChecking(true);
        setStatusMessage('');
        try {
            const userEmail = getAuthUserEmail();
            if (!userEmail) {
                setStatusMessage('Please sign in to check your approval status.');
                return;
            }
            const profile = await getShopProfile(userEmail);
            if (profile?.isAlreadyRegistered && profile?.isApproved) {
                setIsApproved(true);
                setStatusMessage('Shop approved! Checking your subscription status...');
                const subCheck = await checkActiveSubscription(userEmail);
                if (subCheck.isActive) {
                    if (subCheck.plan) setMyPlan(subCheck.plan);
                    setStatusMessage('Subscription active! Redirecting to Mechanic Leads...');
                    setTimeout(() => {
                        router.push('/mechanic-leads');
                    }, 800);
                } else {
                    setStatusMessage('Shop approved! Redirecting you to subscription...');
                    setTimeout(() => {
                        router.push('/Subscription');
                    }, 1000);
                }
            } else {
                setIsApproved(false);
                setStatusMessage('Your shop profile is still under review by the Administrator. Please check again soon.');
            }
        } catch {
            setStatusMessage('Unable to verify status. Please make sure you are logged in.');
        } finally {
            setIsChecking(false);
        }
    };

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
                        <span>HTTP 403 &bull; Approval Pending</span>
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
                        <h3>Shop profile submitted successfully. Administrator verification is required to activate services.</h3>
                    </div>

                    {/* Footer note */}
                    <div className="auth-brand-footer">
                        <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgba(239,68,68,0.1)] text-[#dc2626]">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                </svg>
                            </span>
                            <span className="text-[0.8125rem] font-medium text-[#475569] dark:text-[#8b949e]">
                                Protected Area &bull; Verification in Progress
                            </span>
                        </div>
                    </div>
                </div>

                {/* ==================== RIGHT: message card ==================== */}
                <div className="verify-card">
                    {/* Icon */}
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
                        Your shop setup is complete, but administrator approval is required before you can access subscription and lead services.
                    </p>

                    {/* Permissions notice */}
                    <div className="admin-notice">
                        <svg className="shrink-0 text-[#ef4444]" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <span>Status: Pending Site Admin Approval</span>
                    </div>

                    {/* Status feedback message if any */}
                    {statusMessage && (
                        <div className={`mt-3 p-3 rounded-xl text-xs font-semibold border ${
                            isApproved 
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' 
                                : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                        } animate-[auth-fade-in_0.3s_ease]`}>
                            {statusMessage}
                        </div>
                    )}

                    {/* Action buttons */}
                    <div className="admin-actions mt-4 flex flex-col gap-3">
                        <button
                            type="button"
                            onClick={handleCheckApproval}
                            disabled={isChecking}
                            className="verify-submit-btn cursor-pointer w-full justify-center disabled:opacity-60"
                        >
                            <svg className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            <span>{isChecking ? 'Checking Approval Status...' : 'Check Approval Status'}</span>
                        </button>

                        <Link href="/auth/login" className="auth-social-btn min-h-[3.25rem] rounded-[14px] no-underline justify-center">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                                <polyline points="10 17 15 12 10 7" />
                                <line x1="15" y1="12" x2="3" y2="12" />
                            </svg>
                            <span>Switch Account / Sign In</span>
                        </Link>
                    </div>

                    {/* Footer support prompt */}
                    <div className="verify-footer mt-4">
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
