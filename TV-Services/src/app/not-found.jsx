import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#070b14] px-4 text-center text-white">
      <div className="relative mb-6">
        <div className="text-[7rem] font-black tracking-widest text-red-500/20 md:text-[10rem]">
          404
        </div>
        <div className="absolute inset-0 flex items-center justify-center text-3xl font-bold tracking-tight text-white md:text-5xl">
          Page or Link Expired
        </div>
      </div>

      <p className="max-w-md text-sm text-slate-400 md:text-base">
        This password reset link is invalid, has expired (reset links are valid for 10 minutes only), or has already been used.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/auth/mail-resetpassword"
          className="rounded-xl bg-gradient-to-r from-red-600 to-rose-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/30 transition hover:brightness-110"
        >
          Request New Reset Link &rarr;
        </Link>
        <Link
          href="/auth/login"
          className="rounded-xl border border-slate-700 bg-slate-800/80 px-6 py-3 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
        >
          Back to Login
        </Link>
      </div>
    </div>
  );
}
