'use client';

import React, { useMemo, useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import ThemeSwitcher from '../component/theme-toggle';
import Sidebar from '@/app/component/Sidebar';
import MobileTopBar from '../component/MobileTopBar';
import Pagination from '../component/Pagination';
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
};

const INITIAL_LEADS = [
  ['Rahul Kumar', '9876543210', 'Gandhipuram', 'Samsung', 'LED TV Repair', 'TV not turning ON, no display.', 'New', '2 min ago', 'Oct 28, 2026', '10:00 AM – 12:00 PM', 's1'],
  ['Priya Sharma', '8765432109', 'RS Puram', 'LG', 'Smart TV Repair', 'Apps keep crashing and Wi-Fi drops.', 'Viewed', '5 min ago', 'Oct 28, 2026', '2:00 PM – 4:00 PM', 's2'],
  ['Vikram Singh', '9988766554', 'Peelamedu', 'Sony', 'Display Replacement', 'Cracked screen after a fall.', 'Booked', '12 min ago', 'Oct 29, 2026', '11:00 AM – 1:00 PM', 's3'],
  ['Sneha Patel', '9123456789', 'Singanallur', 'Mi / Xiaomi', 'Sound Issues', 'No sound from the speakers.', 'Pending', '18 min ago', 'Oct 29, 2026', '4:00 PM – 6:00 PM', 's1'],
  ['Arun Prasad', '9012345678', 'Saibaba Colony', 'OnePlus', 'Power Issues', 'Red light blinks 6 times.', 'Pending', '25 min ago', 'Oct 30, 2026', '9:00 AM – 11:00 AM', 's2'],
  ['Meena Kumari', '9894123456', 'Puliyakulam', 'Samsung', 'Motherboard Repair', '', 'New', '40 min ago', 'Oct 30, 2026', '10:00 AM – 12:00 PM', 's3'],
  ['Vignesh S', '9715123456', 'Ramanathapuram', 'TCL', 'Wall Mounting', 'Need a 55 inch TV mounted on the wall.', 'Viewed', '1 hr ago', 'Oct 31, 2026', '3:00 PM – 5:00 PM', 's2'],
  ['Divya Bharathi', '9988776655', 'Gandhipuram', 'Panasonic', 'LCD TV Repair', 'Vertical lines on the screen.', 'Booked', '2 hr ago', 'Nov 1, 2026', '12:00 PM – 2:00 PM', 's1'],
].map(([name, mobile, area, brand, service, issue, status, ago, prefDate, prefTime, shopId], i) => (
  { id: i + 1, name, mobile, area, brand, service, issue, status, ago, prefDate, prefTime, shopId }));

const STATUS_STYLE = {
  New: 'bg-[rgba(239,68,68,0.12)] text-[#dc2626] dark:text-[#f87171]',
  Viewed: 'bg-[rgba(59,130,246,0.14)] text-[#2563eb] dark:text-[#60a5fa]',
  Contacted: 'bg-[rgba(234,179,8,0.16)] text-[#ca8a04]',
  Booked: 'bg-[rgba(16,185,129,0.14)] text-[#059669] dark:text-[#34d399]',
  Resolved: 'bg-[rgba(16,185,129,0.14)] text-[#059669] dark:text-[#34d399]',
  Success: 'bg-[rgba(139,92,246,0.16)] text-[#8b5cf6]',
  'Lead Success': 'bg-[rgba(139,92,246,0.16)] text-[#8b5cf6]',
  Pending: 'bg-[color:var(--bg-surface-2)] text-[color:var(--text-secondary)]',
};
const PAGE_SIZE = 5; // leads per page (left / right arrows)
const PILL_EXTRA = [
  'bg-[rgba(6,182,212,0.16)] text-[#0891b2]',
  'bg-[rgba(236,72,153,0.16)] text-[#db2777]',
  'bg-[rgba(99,102,241,0.16)] text-[#6366f1]',
  'bg-[rgba(20,184,166,0.16)] text-[#0d9488]',
  'bg-[rgba(249,115,22,0.16)] text-[#ea580c]',
];
const TONES = ['#6366f1', '#06b6d4', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];
const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

function Avatar({ name, id, size = 'h-11 w-11' }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full text-sm font-bold text-white`} style={{ background: TONES[id % TONES.length] }}>
      {initials(name)}
    </span>
  );
}

function StatusPill({ status }) {
  const st = status || 'New';
  const pillClass =
    STATUS_STYLE[st] ||
    PILL_EXTRA[[...String(st)].reduce((acc, c) => acc + c.charCodeAt(0), 0) % PILL_EXTRA.length];
  return <span className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ${pillClass}`}>{st}</span>;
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
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [selectedId, setSelectedId] = useState(INITIAL_LEADS[0].id);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const detailRef = useRef(null);

  // Load live customer leads from Prisma PostgreSQL database (Deduplicating by customer phone)
  useEffect(() => {
    let isMounted = true;

    const loadLeads = async () => {
      try {
        const res = await fetch('http://localhost:3000/bookings', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data?.leads || []);
        if (list.length > 0 && isMounted) {
          const seen = new Set();
          const unique = [];
          for (const item of list) {
            const cleanPhone = (item.mobile || item.phone || '').replace(/\D/g, '');
            const key = cleanPhone || `lead-${item.id}`;
            if (!seen.has(key)) {
              seen.add(key);
              unique.push({
                ...item,
                id: item.id,
                name: item.name || item.fullName || 'Customer',
                mobile: item.mobile || item.phone || '',
                area: item.area || 'Coimbatore',
                brand: item.brand || 'TV',
                service: item.service || item.serviceType || 'LED TV Repair',
                issue: item.issue || '',
                status: item.status || 'New',
                ago: item.ago || 'Recent',
                prefDate: item.prefDate || 'Today',
                prefTime: item.prefTime || '10:00 AM',
                shop: item.shop || null,
                shopId: item.shopId || null,
                shopName: item.shopName,
                shopOwner: item.shopOwner,
                shopPhone: item.shopPhone,
                shopLocation: item.shopLocation,
                shopServices: item.shopServices,
                shopVerified: item.shopVerified,
              });
            }
          }
          if (unique.length > 0) {
            setLeads(unique);
            setSelectedId((prev) => (prev ? prev : unique[0].id));
          }
        }
      } catch (err) {
        console.error('Error fetching leads from database:', err);
      }
    };

    loadLeads();
    const interval = setInterval(loadLeads, 3000);
    window.addEventListener('focus', loadLeads);

    return () => {
      isMounted = false;
      clearInterval(interval);
      window.removeEventListener('focus', loadLeads);
    };
  }, []);

  const lead = leads.find((l) => l.id === selectedId) || leads[0];
  const shop = lead?.shop || (lead?.shopName && lead.shopName !== 'No Shop Assigned' ? {
    name: lead.shopName,
    owner: lead.shopOwner || '—',
    phone: lead.shopPhone || '—',
    location: lead.shopLocation || lead.area || 'Gandhipuram, Coimbatore',
    verified: lead.shopVerified ?? true,
    services: Array.isArray(lead.shopServices) && lead.shopServices.length > 0 ? lead.shopServices : ['LED TV Repair', 'LCD TV Repair', 'Smart TV Repair', 'Display Replacement'],
    image: '/smart-tv.jpg',
  } : null) || (lead?.shopId && SHOPS[lead.shopId]) || SHOPS.s1;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((l) =>
      (statusFilter === 'All' || l.status === statusFilter) &&
      (!q || l.name.toLowerCase().includes(q) || l.mobile.includes(q) || l.area.toLowerCase().includes(q)));
  }, [leads, query, statusFilter]);
  console.log(filtered);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const start = (current - 1) * PAGE_SIZE;
  const pageLeads = filtered.slice(start, start + PAGE_SIZE);
  const blanks = filtered.length ? PAGE_SIZE - pageLeads.length : 0; // keeps every page the same height

  const count = (s) => leads.filter((l) => l.status === s).length;
  const stats = [
    { label: 'Total Leads', value: leads.length, color: '#ef4444', bg: 'rgba(239,68,68,0.12)', icon: <><circle cx="9" cy="8" r="3.5" /><path d="M2 21a7 7 0 0 1 14 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3" /></> },
    { label: 'Viewed Shops', value: new Set(leads.map((l) => l.shopId)).size, color: '#3b82f6', bg: 'rgba(59,130,246,0.14)', icon: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></> },
    { label: 'Converted Bookings', value: count('Booked') + count('Resolved'), color: '#10b981', bg: 'rgba(16,185,129,0.14)', icon: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></> },
    { label: 'Pending Leads', value: count('Pending') + count('New'), color: '#8b5cf6', bg: 'rgba(139,92,246,0.14)', icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> },
  ];
  const availableStatuses = useMemo(() => {
    const defaults = ['New', 'Viewed', 'Booked', 'Contacted', 'Pending', 'Resolved', 'Success'];
    const custom = (leads || []).map((l) => l.status).filter((s) => s && !defaults.includes(s));
    return Array.from(new Set([...defaults, ...custom]));
  }, [leads]);

  const selectLead = (l) => {
    setSelectedId(l.id);
    // opening a new lead marks it as viewed
    if (l.status === 'New') {
      setLeads((p) => p.map((x) => (x.id === l.id ? { ...x, status: 'Viewed' } : x)));
      fetch(`http://localhost:3000/bookings/${l.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Viewed' }),
      }).catch(() => {});
    }
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    }
  };

  const resolve = async () => {
    if (!lead?.id) return;
    setLeads((p) => p.map((x) => (x.id === lead.id ? { ...x, status: 'Resolved' } : x)));
    try {
      await fetch(`http://localhost:3000/bookings/${lead.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Resolved' }),
      });
    } catch (err) {
      console.error('Failed to update status to Resolved:', err);
    }
  };
  return (
    <div className="um-layout">
      <Sidebar active="leads" />
      <MobileTopBar logo='youtube.png' title='tv-repair' />
      <main className="um-main">
        <div className="um-container as-page">
          {/* Header */}
          <header className="um-card as-header as-in" >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[color:var(--accent)] bg-[color:var(--accent-light)] text-[color:var(--accent)]">
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true" {...stroke}><circle cx="9" cy="8" r="3.5" /><path d="M2 21a7 7 0 0 1 14 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 21a7 7 0 0 0-4-6.3" /></svg>
            </div>
            <div className="as-header-text">
              <h1 className="dash-title">Customer <span className="auth-highlight-text">Leads</span></h1>
              <p className="text-xs text-[color:var(--text-muted)]">View and manage customer inquiries</p>
            </div>
            <ThemeSwitcher />
            {/* top bar */}
            <div className="as-top as-in" >
              <div className="as-top-right">
                <div className="as-user">
                  <span className="as-avatar">AD</span>

                </div>
              </div>
            </div>
          </header>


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

          {/* Lead list + selected shop */}
          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
            {/* ===== Recent leads ===== */}
            <section className="um-card flex flex-col p-4 sm:p-5" aria-label="Recent customer leads">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-[color:var(--text-primary)]">Recent Customer Leads</h2>
                <span className="text-xs font-semibold text-[color:var(--accent)]">{filtered.length} of {leads.length}</span>
              </div>
              <div className="mb-3 grid grid-cols-[1fr_auto] gap-2">
                <div className="relative">
                  <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--text-hint)]" viewBox="0 0 24 24" aria-hidden="true" {...stroke}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
                  <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search name, mobile, area" aria-label="Search leads" className="um-input um-input-sm !pl-9" />
                </div>
                <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} aria-label="Filter by status" className="um-input um-input-sm w-auto cursor-pointer">
                  <option value="All">All Status</option>
                  {availableStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <ul className="flex flex-1 flex-col gap-1">
                {pageLeads.map((l) => {
                  const active = l.id === lead.id;
                  return (
                    <li key={l.id} className="flex min-h-[78px] flex-1">
                      <button type="button" onClick={() => selectLead(l)} aria-current={active ? 'true' : undefined}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border p-3 text-left transition-colors ${active ? 'border-[color:var(--accent)] bg-[color:var(--accent-light)]' : 'border-transparent hover:bg-[color:var(--bg-surface-2)]'}`}>
                        <Avatar name={l.name} id={l.id} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-[color:var(--text-primary)]">{l.name}</span>
                            <span className="shrink-0 text-[11px] text-[color:var(--text-hint)]">{l.ago}</span>
                          </span>
                          <span className="mt-0.5 flex items-center justify-between gap-2">
                            <span className="min-w-0">
                              <span className="block text-xs text-[color:var(--text-secondary)]">+91 {l.mobile}</span>
                              <span className="block truncate text-xs text-[color:var(--text-muted)]">{l.area}</span>
                            </span>
                            <StatusPill status={l.status} />
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
                {Array.from({ length: blanks }, (_, i) => <li key={`blank-${i}`} aria-hidden="true" className="hidden min-h-[78px] flex-1 lg:block" />)}
                {filtered.length === 0 && <li className="py-10 text-center text-sm text-[color:var(--text-muted)]">No leads match your filters.</li>}
              </ul>

              {/* Pagination Footer */}
              <Pagination
                currentPage={current}
                totalPages={pages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                itemName="leads"
                onPageChange={(p) => setPage(p)}
                className="mt-4 rounded-xl"
              />
            </section>

            {/* ===== Selected lead's shop ===== */}
            <div ref={detailRef} className="flex min-w-0 scroll-mt-20 flex-col gap-5">
              <section className="um-card overflow-hidden" aria-label="Shop details">
                {/* red header */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[linear-gradient(135deg,#dc2626_0%,#b91c1c_100%)] px-4 py-3.5 text-white sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <svg className="shrink-0" width="26" height="26" viewBox="0 0 24 24" aria-hidden="true" {...stroke}><path d="M3 10h18l-2-7H5l-2 7Z" /><path d="M5 10v11h14V10" /><path d="M9 21v-7h6v7" /></svg>
                    <h2 className="truncate text-lg font-extrabold">{shop.name}</h2>
                    {shop.verified && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#16a34a] px-2.5 py-0.5 text-[11px] font-bold">✓ Verified</span>}
                  </div>
                  <div className="flex gap-2">
                    <a href={`tel:+91${shop.phone}`} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-bold text-[#dc2626] no-underline">Call Shop</a>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 md:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_200px]">
                  <div className="relative h-[170px] overflow-hidden rounded-xl md:h-full md:min-h-[200px]">
                    <Image src={shop.image || '/smart-tv.jpg'} alt={shop.name || 'Shop'} fill sizes="220px" className="object-cover" />
                    <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">✓ Trusted Shop</span>
                  </div>

                  <div className="min-w-0 pl-35 w-170">
                    <h3 className="mb-2 text-base font-bold text-[color:var(--text-primary)]">Shop Information</h3>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-1 gap-y-1.5 text-sm ">
                      <dt className="text-[color:var(--text-muted)]">Shop Owner : </dt><dd className="font-semibold text-[color:var(--text-primary)]">{shop.owner || '—'}</dd>
                      <dt className="text-[color:var(--text-muted)]">Contact :</dt><dd className="font-semibold text-[color:var(--text-primary)]">{shop.phone ? `+91 ${shop.phone}` : '—'}</dd>
                      <dt className="text-[color:var(--text-muted)]">Location :</dt><dd className="font-semibold text-[color:var(--text-primary)]">{shop.location || '—'}</dd>
                    </dl>
                    <h3 className="mb-2 mt-4 border-t border-[color:var(--border)] pt-4 text-base font-bold text-[color:var(--text-primary)]">Services Offered</h3>
                    <ul className="grid grid-cols-1 gap-1.5 text-sm text-[color:var(--text-secondary)] sm:grid-cols-2">
                      {(shop.services || ['LED TV Repair', 'Smart TV Repair']).map((s) => (
                        <li key={s} className="flex items-center gap-2"><span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#16a34a] text-[10px] text-white">✓</span>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* Customer lead details for the chosen lead */}
              <section className="um-card flex flex-1 flex-col p-4 sm:p-5" aria-label="Customer lead details">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-base font-bold text-[color:var(--text-primary)]">
                    <span className="text-[color:var(--accent)]"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" {...stroke}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg></span>
                    Customer Lead Details
                  </h2>
                  <StatusPill status={lead.status} />
                </div>

                <div className="mb-5 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                  <Detail label="Customer Name" icon={<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>}>{lead.name}</Detail>
                  <Detail label="Issue Description" icon={<><path d="M5 3h14v18H5z" /><path d="M9 8h6M9 12h6M9 16h3" /></>}>{lead.issue || 'No description provided.'}</Detail>
                  <Detail label="Phone Number" icon={<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 8.9a16 16 0 0 0 6 6l1.2-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.8 2.1Z" />}>+91 {lead.mobile}</Detail>
                  <Detail label="Preferred Date" icon={<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>}>{lead.prefDate}</Detail>
                  <Detail label="Location" icon={<><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>}>{lead.area}</Detail>
                  <Detail label="Preferred Time" icon={<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>}>{lead.prefTime}</Detail>
                  <Detail label="TV Brand" icon={<><rect x="3" y="5" width="18" height="13" rx="2" /><path d="m8 2 4 3 4-3M8 22h8m-4-4v4" /></>}>{lead.brand}</Detail>
                  <Detail label="Service Type" icon={<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.6-.6-.6-2.6 2.6-2.2Z" />}>{lead.service}</Detail>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-end gap-3 border-t border-[color:var(--border)] pt-4">
                  <button type="button" onClick={resolve} disabled={lead.status === 'Resolved'} className="cursor-pointer rounded-xl border border-[color:var(--border)] px-4 py-2 text-xs font-semibold text-[color:var(--text-secondary)] transition-colors hover:bg-[color:var(--bg-surface-2)] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm">
                    {lead.status === 'Resolved' ? '✓ Resolved' : 'Mark as Resolved'}
                  </button>
                  <a href={`tel:+91${lead.mobile}`} className="um-btn-primary no-underline">Contact Customer</a>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}