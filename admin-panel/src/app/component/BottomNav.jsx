'use client';
// Mobile-only bottom navigation (hidden on md+ via CSS media query).
// Place in: app/component/BottomNav.jsx
// Styles: bottom-nav.css  -> paste at the BOTTOM of app/globals.css
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const Icon = ({ children, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

// Change hrefs to match your routes.
const LEFT = [
  { href: '/admin/dashboard', label: 'Home', icon: <><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></> },
  { href: '/admin/users', label: 'Users', icon: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></> },
];
const RIGHT = [
  { href: '/admin/approvals', label: 'Approvals', icon: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><polyline points="9 12 11 14 15 10" /></> },
  { href: '/profile', label: 'Account', icon: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></> },
];

export default function BottomNav({ centerHref = '/admin/users', centerLabel = 'Add' }) {
  const pathname = usePathname() || '';
  const isActive = (href) => pathname === href || pathname.startsWith(href + '/');

  const Item = ({ href, label, icon }) => (
    <Link href={href} className="bn-item" data-active={isActive(href)}
      aria-current={isActive(href) ? 'page' : undefined}>
      <Icon>{icon}</Icon>
      <span>{label}</span>
    </Link>
  );

  return (
    <nav className="bn" aria-label="Main navigation">
      {LEFT.map((i) => <Item key={i.href} {...i} />)}
      <Link href={centerHref} className="bn-fab" aria-label={centerLabel}>
        <Icon size={26}><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></Icon>
      </Link>
      {RIGHT.map((i) => <Item key={i.href} {...i} />)}
    </nav>
  );
}

/* Usage in your dashboard page (and any other admin page):
   import BottomNav from '@/app/component/BottomNav';
   ...
   <div className="um-layout">
     <Sidebar active="dashboard" />
     <main className="um-main">...</main>
     <BottomNav />
   </div>
*/