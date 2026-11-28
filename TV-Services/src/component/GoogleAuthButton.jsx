'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { GOOGLE_CLIENT_ID, googleLogin, getShopProfile, checkActiveSubscription } from '../lib/api';
import { setMyPlan } from '../lib/mechanic-plan';

export default function GoogleAuthButton({
  onError,
  onSuccess,
  buttonText = 'Continue with Google',
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // Helper to ensure Google GIS library is ready
  const ensureGoogleLoaded = async () => {
    if (typeof window === 'undefined') return false;
    if (window.google?.accounts?.oauth2) return true;

    return new Promise((resolve) => {
      const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      if (existingScript) {
        existingScript.addEventListener('load', () => resolve(Boolean(window.google?.accounts?.oauth2)));
        setTimeout(() => resolve(Boolean(window.google?.accounts?.oauth2)), 1500);
      } else {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => resolve(Boolean(window.google?.accounts?.oauth2));
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
      }
    });
  };

  const handleGoogleSignIn = async () => {
    if (onError) onError('');
    setLoading(true);

    try {
      const isReady = await ensureGoogleLoaded();

      if (!isReady || !window.google?.accounts?.oauth2) {
        throw new Error('Google Sign-In is loading. Please try again in a moment.');
      }

      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'email profile openid',
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            setLoading(false);
            if (tokenResponse.error !== 'popup_closed_by_user') {
              if (onError) onError(tokenResponse.error_description || tokenResponse.error);
            }
            return;
          }

          if (tokenResponse.access_token) {
            try {
              const data = await googleLogin({ credential: tokenResponse.access_token });
              if (onSuccess) {
                onSuccess(data);
              } else {
                let hasShop = data?.user?.hasShopProfile;
                let isApproved = data?.user?.isApproved;

                const userEmail = data?.user?.email || '';
                const isStaff = data?.user?.role === 'TENANT_STAFF' || data?.user?.isStaffOnly;
                if (typeof window !== 'undefined') {
                  sessionStorage.setItem('auth_user_email', userEmail);
                  localStorage.setItem('auth_user_email', userEmail);
                  sessionStorage.setItem('auth_user_role', isStaff ? 'employee' : 'owner');
                  localStorage.setItem('auth_user_role', isStaff ? 'employee' : 'owner');
                  if (!isStaff) {
                    sessionStorage.removeItem('auth_parent_shop');
                    localStorage.removeItem('auth_parent_shop');
                    sessionStorage.removeItem('auth_staff_name');
                    localStorage.removeItem('auth_staff_name');
                  }
                }

                if (hasShop === undefined && userEmail) {
                  try {
                    const profile = await getShopProfile(userEmail);
                    hasShop = !!profile?.isAlreadyRegistered;
                    isApproved = !!profile?.isApproved;
                  } catch {}
                }

                // Check active subscription
                let subCheck = { isActive: false, plan: null };
                if (hasShop && isApproved && userEmail) {
                  try {
                    subCheck = await checkActiveSubscription(userEmail);
                    if (subCheck.isActive && subCheck.plan) {
                      setMyPlan(subCheck.plan);
                    }
                  } catch {}
                }

                if (!hasShop) {
                  router.push('/profile-setup');
                } else if (!isApproved) {
                  router.push('/admin-aces');
                } else if (subCheck.isActive) {
                  router.push('/mechanic-leads');
                } else {
                  router.push('/Subscription');
                }
              }
            } catch (apiErr) {
              if (onError) onError(apiErr.message || 'Google sign-in failed');
            } finally {
              setLoading(false);
            }
          } else {
            setLoading(false);
          }
        },
      });

      client.requestAccessToken();
    } catch (err) {
      setLoading(false);
      if (onError) onError(err.message || 'Unable to open Google Sign-In');
    }
  };

  return (
    <button
      type="button"
      className="auth-social-btn cursor-pointer transition-all hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
      aria-label={buttonText}
      onClick={handleGoogleSignIn}
      disabled={loading}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        />
      </svg>
      <span>{loading ? 'Connecting Google...' : buttonText}</span>
    </button>
  );
}

