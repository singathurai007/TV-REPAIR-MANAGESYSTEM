'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export const ADMIN_EMAIL = 'cmsingathurai@gmail.com';

export function getAdminToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token') || null;
}

export function getAdminEmail() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('admin_email') || sessionStorage.getItem('admin_email') || null;
}

export function setAdminSession(token, email) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('admin_token', token);
    sessionStorage.setItem('admin_token', token);
  }
  if (email) {
    localStorage.setItem('admin_email', email);
    sessionStorage.setItem('admin_email', email);
  }
}

export function clearAdminSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('admin_token');
  sessionStorage.removeItem('admin_token');
  localStorage.removeItem('admin_email');
  sessionStorage.removeItem('admin_email');
}

export function isAuthorizedAdmin() {
  if (typeof window === 'undefined') return false;
  const token = getAdminToken();
  const email = getAdminEmail();
  return Boolean(token && email && email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

export function useAdminGuard() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (!isAuthorizedAdmin()) {
      router.replace('/auth/admin');
    } else {
      Promise.resolve().then(() => {
        setAuthorized(true);
      });
    }
  }, [router]);

  return authorized;
}
