'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Adminlogin from './auth/admin/page';
import { isAuthorizedAdmin } from '@/lib/admin-auth';

export default function Page() {
  const router = useRouter();

  useEffect(() => {
    if (isAuthorizedAdmin()) {
      router.push('/admin-dashboard');
    }
  }, [router]);

  return (
    <div>
      <Adminlogin />
    </div>
  );
}
