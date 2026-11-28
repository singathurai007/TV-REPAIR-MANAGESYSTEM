import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import ForgotPassword from '../forgot-password/page';

// 1. searchParams-ஐப் படித்து, token-ஐச் சரிபார்க்கும் பகுதி (Async Component)
async function ResetPasswordContent({ searchParamsPromise }) {
  const searchParams = await searchParamsPromise;
  const token = searchParams?.token;

  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    notFound();
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  try {
    const res = await fetch(
      `${apiUrl}/auth/verify-reset-token?token=${encodeURIComponent(token)}`,
      { cache: 'no-store' }
    );

    if (!res.ok) {
      notFound();
    }
  } catch (err) {
    notFound();
  }

  return <ForgotPassword searchParams={searchParams} />;
}

// 2. மெயின் பக்கம்: மேலே உள்ள பகுதியை <Suspense>-க்குள் பாதுகாப்பாக வைக்கும் பகுதி
export default function ResetPasswordPage(props) {
  return (
    <Suspense fallback={<div className="p-8 text-center">Verifying reset link...</div>}>
      <ResetPasswordContent searchParamsPromise={props.searchParams} />
    </Suspense>
  );
}