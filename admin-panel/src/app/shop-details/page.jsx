'use client';

import React, { useMemo, useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import ThemeSwitcher from '@/component/theme-toggle';
import Sidebar from '@/app/component/Sidebar';
// Customer leads: pick a lead on the left, see the ONE shop that received it on the right.
// Everything below is DEMO data: replace SHOPS and INITIAL_LEADS with your API response
// (each lead points to its shop with `shopId`).
// Styles: shared `um-*` / `sb-*` classes + theme variables from app/globals.css (no new CSS).

const SHOPS = {
  s1: {
    name: 'Arun TV Service', owner: 'Arun Prasad', phone: '9876543210', location: 'Gandhipuram, Coimbatore',
    verified: true, rating: 4.6, reviews: 320, dist: [68, 18, 8, 3, 3], image: '/smart-tv.jpg',
    services: ['LED TV Repair', 'LCD TV Repair', 'Smart TV Repair', 'Display Replacement'],
  },
  s2: {
    name: 'Sri Murugan Electronics', owner: 'Murugan K', phone: '9845012345', location: 'RS Puram, Coimbatore',
    verified: true, rating: 4.3, reviews: 184, dist: [55, 26, 11, 5, 3], image: '/smart-tv.jpg',
    services: ['OLED TV Repair', 'Sound Issues', 'Power Issues', 'Wall Mounting'],
  },
  s3: {
    name: 'Vision Display Care', owner: 'Karthik Raja', phone: '9786123456', location: 'Peelamedu, Coimbatore',
    verified: false, rating: 4.1, reviews: 96, dist: [48, 28, 14, 6, 4], image: '/smart-tv.jpg',
    services: ['Motherboard Repair', 'Installation & Setup', 'LED TV Repair'],
  },
  s4: {
    name: 'Kovai TV Clinic', owner: 'Senthil Kumar', phone: '9944123456', location: 'Singanallur, Coimbatore',
    verified: true, rating: 4.7, reviews: 412, dist: [72, 16, 7, 3, 2], image: '/smart-tv.jpg',
    services: ['LED TV Repair', 'Smart TV Repair', 'Sound Issues'],
  },
  s5: {
    name: 'Sai Digital Care', owner: 'Sai Ganesh', phone: '9677012345', location: 'Saibaba Colony, Coimbatore',
    verified: true, rating: 4.4, reviews: 150, dist: [60, 22, 10, 5, 3], image: '/smart-tv.jpg',
    services: ['Power Issues', 'LCD TV Repair', 'Wall Mounting'],
  },
  s6: {
    name: 'Ramanathapuram TV Hub', owner: 'Ravi Shankar', phone: '9715123456', location: 'Ramanathapuram, Coimbatore',
    verified: false, rating: 3.9, reviews: 64, dist: [40, 30, 16, 8, 6], image: '/smart-tv.jpg',
    services: ['Wall Mounting', 'Installation & Setup'],
  },
  s7: {
    name: 'Puliyakulam Electronics', owner: 'Mohan Raj', phone: '9842123456', location: 'Puliyakulam, Coimbatore',
    verified: true, rating: 4.5, reviews: 207, dist: [64, 20, 9, 4, 3], image: '/smart-tv.jpg',
    services: ['OLED TV Repair', 'Display Replacement', 'Motherboard Repair'],
  },
  s8: {
    name: 'Pixel Perfect TV Service', owner: 'Anitha R', phone: '9600123456', location: 'Gandhipuram, Coimbatore',
    verified: true, rating: 4.2, reviews: 88, dist: [52, 25, 12, 6, 5], image: '/smart-tv.jpg',
    services: ['LED TV Repair', 'LCD TV Repair', 'Sound Issues', 'Power Issues'],
  },
};
const SHOP_PAGE_SIZE = 5;

// Original PostgreSQL Prisma Booking database records for Coimbatore
const ORIGINAL_DB_LEADS = [
  { id: 22, name: 'Naveen Raj', mobile: '9843210987', area: 'Peelamedu', brand: 'Sony', service: 'LED TV Repair', serviceType: 'LED TV Repair', issue: 'Backlight not glowing, sound audible', status: 'New', ago: 'Just now', prefDate: 'Nov 14, 2026', prefTime: '10:00 AM – 12:00 PM', shopId: 's3' },
  { id: 21, name: 'Divya Bharathi', mobile: '9988776655', area: 'Peelamedu', brand: 'Panasonic', service: 'LED TV Repair', serviceType: 'LED TV Repair', issue: 'Dim display backlight, sound is working fine.', status: 'New', ago: '5 min ago', prefDate: 'Nov 14, 2026', prefTime: '10:00 AM – 12:00 PM', shopId: 's3' },
  { id: 20, name: 'Arun Prasad', mobile: '9012345678', area: 'Saibaba Colony', brand: 'OnePlus', service: 'Power Issues', serviceType: 'Power Issues', issue: 'TV powers off automatically after 10 minutes.', status: 'New', ago: '15 min ago', prefDate: 'Nov 14, 2026', prefTime: '9:00 AM – 11:00 AM', shopId: 's2' },
  { id: 19, name: 'Sneha Patel', mobile: '9123456789', area: 'Singanallur', brand: 'Mi / Xiaomi', service: 'Sound Issues', serviceType: 'Sound Issues', issue: 'No sound coming from built-in speakers.', status: 'Pending', ago: '25 min ago', prefDate: 'Nov 14, 2026', prefTime: '4:00 PM – 6:00 PM', shopId: 's1' },
  { id: 18, name: 'Vikram Singh', mobile: '9988766554', area: 'Peelamedu', brand: 'Sony', service: 'LED TV Repair', serviceType: 'LED TV Repair', issue: 'Horizontal lines on display screen.', status: 'Booked', ago: '40 min ago', prefDate: 'Nov 14, 2026', prefTime: '11:00 AM – 1:00 PM', shopId: 's3' },
  { id: 17, name: 'Priya Sharma', mobile: '8765432109', area: 'RS Puram', brand: 'LG', service: 'Smart TV Repair', serviceType: 'Smart TV Repair', issue: 'Apps keep crashing and Wi-Fi drops.', status: 'Viewed', ago: '1 hr ago', prefDate: 'Nov 14, 2026', prefTime: '2:00 PM – 4:00 PM', shopId: 's2' },
  { id: 16, name: 'Rahul Kumar', mobile: '9876543210', area: 'Gandhipuram', brand: 'Samsung', service: 'LED TV Repair', serviceType: 'LED TV Repair', issue: 'TV not turning ON, red power LED blinking.', status: 'Booked', ago: '2 hr ago', prefDate: 'Nov 14, 2026', prefTime: '10:00 AM – 12:00 PM', shopId: 's1' },
  { id: 15, name: 'arun', mobile: '9187784521', area: 'Town Hall', brand: 'LG', service: 'TV Installation', serviceType: 'TV Installation', issue: 'Need wall mounting for 43 inch LG TV.', status: 'New', ago: '1 day ago', prefDate: 'Nov 13, 2026', prefTime: '11:00 AM – 1:00 PM', shopId: 's1' },
  { id: 14, name: 'Karthik', mobile: '9876543210', area: 'Gandhipuram', brand: 'Samsung', service: 'LED TV Repair', serviceType: 'LED TV Repair', issue: 'Display flickering continuously.', status: 'Resolved', ago: '3 days ago', prefDate: 'Nov 11, 2026', prefTime: '12:00 PM – 2:00 PM', shopId: 's1' },
  { id: 4, name: 'sam', mobile: '7505783057', area: 'Gandhipuram', brand: 'LG', service: 'LED TV Repair', serviceType: 'LED TV Repair', issue: 'Half screen black.', status: 'Resolved', ago: '5 days ago', prefDate: 'Nov 09, 2026', prefTime: '3:00 PM – 5:00 PM', shopId: 's1' },
  { id: 2, name: 'kumar', mobile: '7865776776', area: 'Ukkadam', brand: 'Intex', service: 'LED TV Repair', serviceType: 'LED TV Repair', issue: 'No power, power board issue.', status: 'Resolved', ago: '7 days ago', prefDate: 'Nov 07, 2026', prefTime: '1:00 PM – 3:00 PM', shopId: 's2' },
  { id: 1, name: 'Arun Kumar', mobile: '9876543210', area: 'Gandhipuram', brand: 'Samsung', service: 'TV Repair', serviceType: 'TV Repair', issue: 'General servicing and cleaning.', status: 'Resolved', ago: '10 days ago', prefDate: 'Nov 04, 2026', prefTime: '10:00 AM – 12:00 PM', shopId: 's1' },
];

const STATUS_STYLE = {
  New: 'bg-[rgba(239,68,68,0.12)] text-[#dc2626] dark:text-[#f87171]',
  Viewed: 'bg-[rgba(59,130,246,0.14)] text-[#2563eb] dark:text-[#60a5fa]',
  Booked: 'bg-[rgba(16,185,129,0.14)] text-[#059669] dark:text-[#34d399]',
  Resolved: 'bg-[rgba(16,185,129,0.14)] text-[#059669] dark:text-[#34d399]',
  Pending: 'bg-[color:var(--bg-surface-2)] text-[color:var(--text-secondary)]',
};
const PAGE_SIZE = 5; // leads per page (left / right arrows)
const STATUSES = ['New', 'Viewed', 'Booked', 'Pending', 'Resolved'];
const TONES = ['#6366f1', '#06b6d4', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];
const initials = (n) => (n || '').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

function Avatar({ name, id, size = 'h-11 w-11' }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full text-sm font-bold text-white`} style={{ background: TONES[id % TONES.length] }}>
      {initials(name)}
    </span>
  );
}

function StatusPill({ status }) {
  return <span className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[status]}`}>{status}</span>;
}

/* Small decorative trend line inside each stat card */
function Spark({ color, seed }) {
  const pts = Array.from({ length: 12 }, (_, i) => 22 - (Math.sin((i + seed) * 0.9) * 4 + i * 0.9));
  const d = pts.map((y, i) => `${i ? 'L' : 'M'}${(i * 100) / 11},${y.toFixed(1)}`).join(' ');
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-8 w-full opacity-70" aria-hidden="true">
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Detail({ icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-[color:var(--text-hint)]"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke}>{icon}</svg></span>
      <div className="min-w-0">
        <p className="text-xs text-[color:var(--text-muted)]">{label}</p>
        <p className="text-sm font-semibold text-[color:var(--text-primary)]">{children}</p>
      </div>
    </div>
  );
}

export default function AdminLeadsPage() {
  const [leads, setLeads] = useState(ORIGINAL_DB_LEADS);
  const [selectedId, setSelectedId] = useState(ORIGINAL_DB_LEADS[0]?.id || null);
  const [isLoading, setIsLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [shopPage, setShopPage] = useState(1);
  const detailRef = useRef(null);

  // Fetch real original database leads on mount and poll every 5 seconds so new leads appear in real-time
  useEffect(() => {
    let isMounted = true;
    async function loadLiveLeads() {
      try {
        const res = await fetch('http://localhost:3000/bookings');
        if (res.ok) {
          const liveData = await res.json();
          if (isMounted && Array.isArray(liveData) && liveData.length > 0) {
            setLeads(liveData);
            setSelectedId((prev) => (prev && liveData.some((l) => l.id === prev) ? prev : liveData[0]?.id || null));
          }
        }
      } catch (err) {
        console.error('Error fetching live leads from Prisma database:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadLiveLeads();
    const interval = setInterval(loadLiveLeads, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const lead = leads.find((l) => l.id === selectedId) || leads[0] || null;
  const shop = (lead && SHOPS[lead.shopId]) || SHOPS.s1;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((l) =>
      (statusFilter === 'All' || l.status === statusFilter) &&
      (!q || l.name.toLowerCase().includes(q) || l.mobile.includes(q) || l.area.toLowerCase().includes(q)));
  }, [leads, query, statusFilter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const pageLeads = filtered.slice(start, start + PAGE_SIZE);
  const blanks = filtered.length ? PAGE_SIZE - pageLeads.length : 0; // keeps every page the same height

  const shopList = Object.entries(SHOPS).map(([id, sh]) => ({ id, ...sh, leadCount: leads.filter((l) => l.shopId === id).length }));
  const shopPages = Math.max(1, Math.ceil(shopList.length / SHOP_PAGE_SIZE));
  const shopCurrent = Math.min(shopPage, shopPages);
  const shopStart = (shopCurrent - 1) * SHOP_PAGE_SIZE;
  const pageShops = shopList.slice(shopStart, shopStart + SHOP_PAGE_SIZE);

  // clicking a shop row opens that shop's most recent lead above
  const openShop = (shopId) => {
    const first = leads.find((l) => l.shopId === shopId);
    if (!first) return;
    setQuery(''); setStatusFilter('All');
    setPage(Math.floor(leads.findIndex((l) => l.id === first.id) / PAGE_SIZE) + 1);
    selectLead(first);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const count = (s) => leads.filter((l) => l.status === s).length;
  const stats = [
    { label: 'Total Leads', value: leads.length, color: '#ef4444', bg: 'rgba(239,68,68,0.12)', icon: <><circle cx="9" cy="8" r="3.5" /><path d="M2 21a7 7 0 0 1 14 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3" /></> },
    { label: 'Viewed Shops', value: new Set(leads.map((l) => l.shopId)).size, color: '#3b82f6', bg: 'rgba(59,130,246,0.14)', icon: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></> },
    { label: 'Converted Bookings', value: count('Booked') + count('Resolved'), color: '#10b981', bg: 'rgba(16,185,129,0.14)', icon: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></> },
    { label: 'Pending Leads', value: count('Pending') + count('New'), color: '#8b5cf6', bg: 'rgba(139,92,246,0.14)', icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> },
  ];

  const selectLead = (l) => {
    setSelectedId(l.id);
    // opening a new lead marks it as viewed
    if (l.status === 'New') setLeads((p) => p.map((x) => (x.id === l.id ? { ...x, status: 'Viewed' } : x)));
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    }
  };

  const resolve = () => {
    if (!lead) return;
    setLeads((p) => p.map((x) => (x.id === lead.id ? { ...x, status: 'Resolved' } : x)));
  };

  return (
    <div className="um-layout">
      <Sidebar active="leads" />
      <main className="um-main">
        <div className="um-container">
          {/* Header */}
          <div className="um-card um-header">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[color:var(--accent)] bg-[color:var(--accent-light)] text-[color:var(--accent)]">
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true" {...stroke}><circle cx="9" cy="8" r="3.5" /><path d="M2 21a7 7 0 0 1 14 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3" /></svg>
              </div>
              <div>
                <h1 className="dash-title">Shop <span className="auth-highlight-text">Details</span></h1>
                <p className="text-xs text-[color:var(--text-muted)]">View and manage customer inquiries</p>
              </div>
            </div>
            <ThemeSwitcher />
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {stats.map((s, i) => (
              <div key={s.label} className="um-card relative overflow-hidden p-4 pb-9 sm:p-5 sm:pb-10">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ background: s.bg, color: s.color }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...stroke}>{s.icon}</svg>
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[color:var(--text-muted)]">{s.label}</p>
                    <p className="text-2xl font-extrabold leading-tight text-[color:var(--text-primary)]">{s.value}</p>
                  </div>
                </div>
                <Spark color={s.color} seed={i * 2} />
              </div>
            ))}
          </div>

          {/* ===== Shop details table ===== */}
          <section className="um-card overflow-hidden" aria-label="Shop details table">
            <div className="flex items-center justify-between gap-2 px-4 py-4 sm:px-5">
              <h2 className="text-base font-bold text-[color:var(--text-primary)]">Shop Details</h2>
              <span className="text-xs font-semibold text-[color:var(--accent)]">{shopList.length} shops</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-[color:var(--border)] bg-[color:var(--bg-surface-2)] text-[11px] font-semibold uppercase tracking-wider text-[color:var(--text-muted)]">
                    <th className="py-3.5 pl-5 pr-2 w-12">#</th>
                    <th className="px-4 py-3.5">Shop</th>
                    <th className="px-4 py-3.5">Owner</th>
                    <th className="px-4 py-3.5">Contact</th>
                    <th className="px-4 py-3.5">Location</th>
                    <th className="px-4 py-3.5">Services</th>
                    <th className="px-4 py-3.5">Rating</th>
                    <th className="px-4 py-3.5 text-right pr-5">Leads</th>
                  </tr>
                </thead>
                <tbody>
                  {pageShops.map((sh, i) => {
                    const active = lead ? sh.id === lead.shopId : false;
                    return (
                      <tr key={sh.id} onClick={() => openShop(sh.id)}
                        className={`border-b border-[color:var(--border)] text-sm transition-colors last:border-b-0 ${sh.leadCount ? 'cursor-pointer' : ''} ${active ? 'bg-[color:var(--accent-light)]' : 'hover:bg-[color:var(--bg-surface-2)]'}`}>
                        <td className="py-3.5 pl-5 pr-2 text-xs text-[color:var(--text-hint)]">{shopStart + i + 1}</td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--accent-light)] text-[color:var(--accent)]">
                              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke}><path d="M3 10h18l-2-7H5l-2 7Z" /><path d="M5 10v11h14V10" /><path d="M9 21v-7h6v7" /></svg>
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[color:var(--text-primary)]">{sh.name}</p>
                              <p className={`text-[11px] font-semibold ${sh.verified ? 'text-[#16a34a]' : 'text-[color:var(--text-hint)]'}`}>{sh.verified ? '✓ Verified' : 'Not verified'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[color:var(--text-secondary)]">{sh.owner}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-[color:var(--text-secondary)]">+91 {sh.phone}</td>
                        <td className="px-4 py-3.5 text-[color:var(--text-secondary)]">{sh.location}</td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {sh.services.slice(0, 2).map((sv) => <span key={sv} className="um-pill text-xs">{sv}</span>)}
                            {sh.services.length > 2 && <span className="text-xs font-semibold text-[color:var(--text-muted)]">+{sh.services.length - 2}</span>}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[color:var(--text-primary)]"><span className="text-amber-500">★</span> {sh.rating} <span className="text-xs font-normal text-[color:var(--text-hint)]">({sh.reviews})</span></td>
                        <td className="px-4 py-3.5 pr-5 text-right"><span className={`inline-flex min-w-[2rem] items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold ${sh.leadCount ? 'bg-[rgba(239,68,68,0.12)] text-[#dc2626] dark:text-[#f87171]' : 'bg-[color:var(--bg-surface-2)] text-[color:var(--text-hint)]'}`}>{sh.leadCount}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <nav className="flex items-center justify-between gap-3 border-t border-[color:var(--border)] px-4 py-3 sm:px-5" aria-label="Shops pagination">
              <span className="text-xs text-[color:var(--text-muted)]">{shopStart + 1}–{shopStart + pageShops.length} of {shopList.length}</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setShopPage(shopCurrent - 1)} disabled={shopCurrent === 1} aria-label="Previous shops page"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[color:var(--border)] text-[color:var(--text-secondary)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[color:var(--border)] disabled:hover:text-[color:var(--text-secondary)]">
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke}><path d="m15 18-6-6 6-6" /></svg>
                </button>
                <span className="min-w-[3.25rem] text-center text-xs font-semibold text-[color:var(--text-primary)]">{shopCurrent} / {shopPages}</span>
                <button type="button" onClick={() => setShopPage(shopCurrent + 1)} disabled={shopCurrent === shopPages} aria-label="Next shops page"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[color:var(--border)] text-[color:var(--text-secondary)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[color:var(--border)] disabled:hover:text-[color:var(--text-secondary)]">
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke}><path d="m9 18 6-6-6-6" /></svg>
                </button>
              </div>
            </nav>
          </section>
        </div>
      </main>
    </div>
  );
}