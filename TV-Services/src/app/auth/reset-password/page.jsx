import { notFound } from 'next/navigation';
import ForgotPassword from '../forgot-password/page';

export default async function ResetPasswordPage(props) {
  const searchParams = await props?.searchParams;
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

  return <ForgotPassword />;
}
