'use client';
// Mobile-only top bar: [ burger (from Sidebar) ]  [ logo + title ]  [ theme toggle ]
// Hidden on md+ (768px and up) where the sidebar is always visible.
// Place in: app/component/MobileTopBar.jsx
// Styles: mobile-topbar.css -> paste at the VERY BOTTOM of app/globals.css
import React from 'react';
import ThemeSwitcher from '@/app/component/theme-toggle';

export default function MobileTopBar({ logo = '/youtube.png', title = 'TV Repair' }) {
  return (
    <div className="mtb">
      {/* left space is kept free for the existing .sb-burger button (fixed, top-left) */}
      <span className="mtb-spacer" aria-hidden="true" />

      <div className="mtb-brand">
        {/* same logo + title as the sidebar header */}
        <img src={logo} alt="" className="mtb-logo" />
        <span className="mtb-title">{title}</span>
      </div>

      <div className="mtb-toggle">
        <ThemeSwitcher />
      </div>
    </div>
  );
}

/* Usage (inside .um-layout, next to <Sidebar />):
   import MobileTopBar from '@/app/component/MobileTopBar';

   <div className="um-layout">
     <Sidebar active="dashboard" />
     <MobileTopBar logo="/logo.png" title="TV Repair" />
     <main className="um-main"> ... </main>
   </div>
*/