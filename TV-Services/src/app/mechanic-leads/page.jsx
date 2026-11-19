'use client';
// MECHANIC portal: Customer Leads page   ->   app/mechanic-leads/page.jsx
// Same layout as the admin "Customer Leads" page. Everything is styled with Tailwind utilities in this file
// (it only uses your theme variables + the shared um-* / sb-* classes that already exist in globals.css).
//
// PLAN RULE: how many leads the mechanic can open depends on the subscription plan bought
//   Free = 3   Basic = 10   Starter = 20   Pro = all leads
// (the number comes from the admin "Lead Limit" field, see lib/mechanic-plan.js). Leads above the limit stay locked.
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import ThemeSwitcher from '@/component/theme-toggle';
import MechanicSidebar from '@/app/component/MechanicSidebar';
import MobileTopBar from '@/app/component/MobileTopBar';
import { getMyPlan, FREE_PLAN } from '@/lib/mechanic-plan';

/* ------------------------------------------------------------------ demo data (replace with your API) */
// GET /api/mechanic/leads   -> newest first. Send ALL leads; the page decides how many are unlocked.
const DEMO_LEADS = [
  { id: 'L-1001', name: 'Rahul Kumar', phone: '+91 9876543210', area: 'Gandhipuram', city: 'Coimbatore', ago: '2 min ago', status: 'New', issue: 'TV not turning ON, no display.', date: 'Oct 28, 2026', time: '10:00 AM – 12:00 PM', brand: 'Samsung', service: 'LED TV Repair', services: ['LED TV Repair', 'Smart TV Repair'] },
  { id: 'L-1002', name: 'Priya Sharma', phone: '+91 8765432109', area: 'RS Puram', city: 'Coimbatore', ago: '5 min ago', status: 'Viewed', issue: 'Lines on the screen after a power cut.', date: 'Oct 28, 2026', time: '2:00 PM – 4:00 PM', brand: 'LG', service: 'LCD TV Repair', services: ['LCD TV Repair', 'Display Replacement'] },
  { id: 'L-1003', name: 'Vikram Singh', phone: '+91 9988766554', area: 'Peelamedu', city: 'Coimbatore', ago: '12 min ago', status: 'Booked', issue: 'Backlight is very dim.', date: 'Oct 29, 2026', time: '9:00 AM – 11:00 AM', brand: 'Sony', service: 'LED TV Repair', services: ['LED TV Repair', 'Display Replacement'] },
  { id: 'L-1004', name: 'Sneha Patel', phone: '+91 9123456789', area: 'Singanallur', city: 'Coimbatore', ago: '18 min ago', status: 'Pending', issue: 'No sound from the speakers.', date: 'Oct 29, 2026', time: '5:00 PM – 7:00 PM', brand: 'Mi', service: 'Smart TV Repair', services: ['Smart TV Repair'] },
  { id: 'L-1005', name: 'Arun Prasad', phone: '+91 9012345678', area: 'Saibaba Colony', city: 'Coimbatore', ago: '25 min ago', status: 'Pending', issue: 'Apps keep crashing, needs a reset.', date: 'Oct 30, 2026', time: '11:00 AM – 1:00 PM', brand: 'OnePlus', service: 'Smart TV Repair', services: ['Smart TV Repair', 'LED TV Repair'] },
  { id: 'L-1006', name: 'Divya Ramesh', phone: '+91 9043322111', area: 'Race Course', city: 'Coimbatore', ago: '40 min ago', status: 'New', issue: 'Cracked screen, needs a quote.', date: 'Oct 30, 2026', time: '3:00 PM – 5:00 PM', brand: 'Samsung', service: 'Display Replacement', services: ['Display Replacement'] },
  { id: 'L-1007', name: 'Karthik V', phone: '+91 9887766554', area: 'Vadavalli', city: 'Coimbatore', ago: '1 hr ago', status: 'Viewed', issue: 'Wall mounting for a 55 inch TV.', date: 'Oct 31, 2026', time: '10:00 AM – 12:00 PM', brand: 'TCL', service: 'Wall-mount Installation', services: ['Wall-mount Installation'] },
  { id: 'L-1008', name: 'Meena Lakshmi', phone: '+91 9962011882', area: 'Ukkadam', city: 'Coimbatore', ago: '2 hr ago', status: 'Booked', issue: 'HDMI ports are not detecting devices.', date: 'Nov 01, 2026', time: '1:00 PM – 3:00 PM', brand: 'LG', service: 'Smart TV Repair', services: ['Smart TV Repair', 'LCD TV Repair'] },
];

/* ------------------------------------------------------------------ small helpers */
const Icon = ({ children, size = 18, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{children}</svg>
);
const I = {
  users: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
  eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
  check: <><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>,
  search: <><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>,
  chev: <polyline points="6 9 12 15 18 9" />,
  user: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>,
  phone: <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />,
  pin: <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>,
  doc: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></>,
  cal: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>,
  tv: <><rect x="2" y="7" width="20" height="13" rx="2" /><polyline points="17 2 12 7 7 2" /></>,
  wrench: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />,
  lock: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
  crown: <path d="M2 7l5 5 5-8 5 8 5-5-2 12H4L2 7z" />,
  store: <><path d="M3 9l1-5h16l1 5" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /><path d="M5 21V12M19 21V12M3 21h18" /></>,
};

const AV = ['#06b6d4', '#ec4899', '#f59e0b', '#10b981', '#6366f1', '#ef4444', '#8b5cf6', '#0ea5e9'];
const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const avColor = (id) => AV[(parseInt(String(id).replace(/\D/g, ''), 10) || 0) % AV.length];

// Tailwind needs the full class text, so every tone is written out in full here.
const PILL = {
  New: 'bg-[rgba(220,38,38,0.14)] text-[#ef4444]',
  Viewed: 'bg-[rgba(59,130,246,0.14)] text-[#3b82f6]',
  Booked: 'bg-[rgba(22,163,74,0.16)] text-[#16a34a]',
  Pending: 'bg-[rgba(245,158,11,0.16)] text-[#d97706]',
};
const STAT_TONE = {
  red: { c: 'text-[#ef4444]', bg: 'bg-[rgba(239,68,68,0.14)]', st: '#ef4444' },
  blue: { c: 'text-[#3b82f6]', bg: 'bg-[rgba(59,130,246,0.14)]', st: '#3b82f6' },
  green: { c: 'text-[#16a34a]', bg: 'bg-[rgba(22,163,74,0.16)]', st: '#16a34a' },
  violet: { c: 'text-[#8b5cf6]', bg: 'bg-[rgba(139,92,246,0.16)]', st: '#8b5cf6' },
};
const SPARK = [
  'M0 30 C 20 22, 35 34, 55 26 S 90 14, 110 22 S 150 30, 170 24 S 200 20, 220 26',
  'M0 34 C 25 36, 40 20, 65 24 S 100 34, 125 22 S 165 18, 190 26 S 210 24, 220 24',
  'M0 36 C 20 34, 40 26, 70 28 S 110 20, 140 14 S 190 12, 220 8',
  'M0 32 C 25 30, 45 20, 75 24 S 120 30, 150 20 S 195 14, 220 20',
];

const CARD = 'rounded-2xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] shadow-[var(--shadow-card)]';

/* ------------------------------------------------------------------ page */
export default function MechanicLeadsPage() {
  const [leads, setLeads] = useState(DEMO_LEADS);
  const [plan, setPlan] = useState(FREE_PLAN);       // read the bought plan after the page loads (localStorage)
  const [selectedId, setSelectedId] = useState(DEMO_LEADS[0].id);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');

  useEffect(() => { setPlan(getMyPlan()); }, []);
  // GET /api/mechanic/leads here and call setLeads(data) (the server should also cut the list to the plan limit)

  const limit = plan.limit;                           // 3 | 10 | 20 | Infinity
  const unlimited = !Number.isFinite(limit);
  const unlocked = unlimited ? leads : leads.slice(0, limit);
  const lockedCount = leads.length - unlocked.length;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return unlocked.filter((l) =>
      (status === 'All' || l.status === status) &&
      (!q || l.name.toLowerCase().includes(q) || l.area.toLowerCase().includes(q) || l.phone.replace(/\s/g, '').includes(q.replace(/\s/g, ''))));
  }, [unlocked, query, status]);

  const lead = unlocked.find((l) => l.id === selectedId) || unlocked[0];
  const open = (id) => {
    setSelectedId(id);
    setLeads((p) => p.map((l) => (l.id === id && l.status === 'New' ? { ...l, status: 'Viewed' } : l)));
  };
  const setLeadStatus = (id, s) => setLeads((p) => p.map((l) => (l.id === id ? { ...l, status: s } : l)));

  const count = (s) => unlocked.filter((l) => l.status === s).length;
  const stats = [
    { label: 'Total Leads', value: unlocked.length, tone: 'red', icon: I.users },
    { label: 'Viewed Leads', value: count('Viewed'), tone: 'blue', icon: I.eye },
    { label: 'Converted Bookings', value: count('Booked'), tone: 'green', icon: I.check },
    { label: 'Pending Leads', value: count('Pending') + count('New'), tone: 'violet', icon: I.clock },
  ];
  const pct = unlimited ? 100 : Math.min(100, Math.round((unlocked.length / Math.max(1, leads.length)) * 100));

  return (
    <div className="um-layout">
      <MechanicSidebar active="leads" />
      <MobileTopBar logo="/logo.png" title="TV Repair" />

      <main className="um-main">
        <div className="um-container flex flex-col gap-5">

          {/* ---------------- header ---------------- */}
          <header className={`${CARD} flex items-center gap-4 px-5 py-4`}>
            <span className="flex h-[3.4rem] w-[3.4rem] shrink-0 items-center justify-center rounded-2xl border border-[rgba(239,68,68,0.45)] bg-[rgba(239,68,68,0.1)] text-[#ef4444]">
              <Icon size={26}>{I.users}</Icon>
            </span>
            <div className="min-w-0 flex-auto">
              <h1 className="m-0 text-[1.65rem] font-extrabold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
                Customer <span className="text-[#ef4444]">Leads</span>
              </h1>
              <p className="m-0 mt-0.5 truncate text-[0.85rem] text-[var(--text-muted)]">View and manage customer inquiries</p>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.1)] px-3 py-1.5 text-[0.78rem] font-bold text-[#ef4444] sm:inline-flex">
              <Icon size={14}>{I.crown}</Icon>{plan.name}
            </span>
            <ThemeSwitcher />
          </header>

          {/* ---------------- stats ---------------- */}
          <section aria-label="Lead summary" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {stats.map((s, i) => {
              const t = STAT_TONE[s.tone];
              return (
                <div key={s.label} className={`${CARD} relative flex min-h-[7.4rem] items-start gap-3.5 overflow-hidden px-4 py-4 max-sm:flex-col max-sm:gap-2`}>
                  <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${t.bg} ${t.c}`}>
                    <Icon size={22}>{s.icon}</Icon>
                  </span>
                  <div className="min-w-0">
                    <p className="m-0 text-[0.85rem] font-semibold text-[var(--text-secondary)]">{s.label}</p>
                    <strong className="block text-[1.9rem] font-extrabold leading-tight text-[var(--text-primary)]">{s.value}</strong>
                  </div>
                  <svg viewBox="0 0 220 44" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-9 w-full" aria-hidden="true">
                    <path d={SPARK[i]} fill="none" stroke={t.st} strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  </svg>
                </div>
              );
            })}
          </section>

          {/* ---------------- plan banner ---------------- */}
          <section className={`${CARD} flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4`} aria-label="Your plan">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[rgba(239,68,68,0.12)] text-[#ef4444]">
              <Icon size={22}>{I.crown}</Icon>
            </span>
            <div className="min-w-[12rem] flex-1">
              <p className="m-0 text-[0.95rem] font-extrabold text-[var(--text-primary)]">
                {plan.name}
                <span className="ml-2 font-semibold text-[var(--text-muted)]">
                  {unlimited ? 'All leads unlocked' : `You can open ${limit} leads`}
                </span>
              </p>
              <div className="mt-2 h-2 w-full max-w-md overflow-hidden rounded-full bg-[var(--bg-surface-2)]">
                <div className="h-full rounded-full bg-gradient-to-r from-[#fb0d0d] to-[#dc2626] transition-[width] duration-700" style={{ width: `${pct}%` }} />
              </div>
              <p className="m-0 mt-1.5 text-[0.78rem] text-[var(--text-muted)]">
                {unlimited
                  ? `${leads.length} of ${leads.length} leads available`
                  : `${unlocked.length} of ${leads.length} leads unlocked${lockedCount ? ` · ${lockedCount} locked` : ''}`}
              </p>
            </div>
            {!unlimited && (
              <Link href="/subscription" className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-br from-[#fb0d0d] to-[#e11d1d] px-5 text-[0.85rem] font-bold text-white no-underline shadow-[0_10px_20px_-8px_rgba(220,38,38,0.65)] transition hover:brightness-110">
                <Icon size={16}>{I.crown}</Icon>Upgrade Plan
              </Link>
            )}
          </section>

          {/* ---------------- list + details ---------------- */}
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(20rem,26rem)_minmax(0,1fr)]">

            {/* ===== left: recent leads ===== */}
            <section className={`${CARD} flex min-w-0 flex-col p-5 xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)]`} aria-label="Recent customer leads">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="m-0 text-[1.05rem] font-extrabold text-[var(--text-primary)]">Recent Customer Leads</h2>
                <span className="text-[0.82rem] font-bold text-[#ef4444]">{unlocked.length} of {leads.length}</span>
              </div>

              <div className="mb-3 flex gap-2.5">
                <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-[var(--text-muted)] focus-within:border-[var(--accent)]">
                  <Icon size={16}>{I.search}</Icon>
                  <input
                    type="text" value={query} onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search name, mobile, area"
                    aria-label="Search leads"
                    className="min-w-0 flex-1 border-0 bg-transparent text-[0.85rem] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
                  />
                </label>
                <select
                  value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"
                  className="h-11 shrink-0 cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-[0.85rem] font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                >
                  {['All', 'New', 'Viewed', 'Pending', 'Booked'].map((s) => <option key={s} value={s}>{s === 'All' ? 'All Status' : s}</option>)}
                </select>
              </div>

              <ul className="m-0 flex min-h-0 list-none flex-col gap-2 overflow-y-auto p-0 pr-1 max-xl:max-h-[28rem]">
                {shown.length === 0 && (
                  <li className="rounded-xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-[0.85rem] text-[var(--text-muted)]">No leads match your search.</li>
                )}
                {shown.map((l) => {
                  const on = lead && l.id === lead.id;
                  return (
                    <li key={l.id}>
                      <button
                        type="button" onClick={() => open(l.id)} aria-current={on ? 'true' : undefined}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${on
                          ? 'border-[#ef4444] bg-[rgba(239,68,68,0.1)]'
                          : 'border-transparent bg-transparent hover:bg-[var(--bg-surface)]'}`}
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[0.85rem] font-extrabold text-white" style={{ background: avColor(l.id) }}>{initials(l.name)}</span>
                        <span className="min-w-0 flex-1">
                          <strong className="block truncate text-[0.95rem] font-bold text-[var(--text-primary)]">{l.name}</strong>
                          <span className="block truncate text-[0.8rem] text-[var(--text-secondary)]">{l.phone}</span>
                          <span className="block truncate text-[0.78rem] text-[var(--text-muted)]">{l.area}</span>
                        </span>
                        <span className="flex shrink-0 flex-col items-end gap-1.5">
                          <span className="text-[0.72rem] text-[var(--text-muted)]">{l.ago}</span>
                          <span className={`rounded-full px-2.5 py-1 text-[0.72rem] font-bold ${PILL[l.status]}`}>{l.status}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}

                {/* locked leads (above the plan limit) */}
                {lockedCount > 0 && !query && status === 'All' && leads.slice(limit).map((l) => (
                  <li key={l.id}>
                    <Link href="/subscription" className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--border)] px-3.5 py-3 no-underline transition hover:border-[#ef4444]" title="Upgrade your plan to unlock this lead">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--bg-surface-2)] text-[var(--text-muted)]"><Icon size={18}>{I.lock}</Icon></span>
                      <span className="min-w-0 flex-1 select-none">
                        <strong className="block truncate text-[0.95rem] font-bold text-[var(--text-primary)] blur-[5px]">{l.name}</strong>
                        <span className="block truncate text-[0.8rem] text-[var(--text-secondary)] blur-[5px]">{l.phone}</span>
                        <span className="block truncate text-[0.78rem] text-[var(--text-muted)]">{l.area}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-[rgba(239,68,68,0.12)] px-2.5 py-1 text-[0.72rem] font-bold text-[#ef4444]">Locked</span>
                    </Link>
                  </li>
                ))}
              </ul>

              {lockedCount > 0 && (
                <Link href="/subscription" className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-[rgba(239,68,68,0.1)] px-4 py-3 text-[0.82rem] font-bold text-[#ef4444] no-underline transition hover:bg-[rgba(239,68,68,0.18)]">
                  <Icon size={15}>{I.lock}</Icon>Upgrade to unlock {lockedCount} more {lockedCount === 1 ? 'lead' : 'leads'}
                </Link>
              )}
            </section>

            {/* ===== right: details ===== */}
            {lead ? (
              <div className="flex min-w-0 flex-col gap-5">

                {/* customer card */}
                <section className={`${CARD} overflow-hidden`} aria-label="Customer">
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#d41f1f] to-[#c21414] px-5 py-3.5 text-white">
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon size={24}>{I.user}</Icon>
                      <h2 className="m-0 truncate text-[1.15rem] font-extrabold">{lead.name}</h2>
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[0.72rem] font-bold">{lead.status}</span>
                    </div>
                    <div className="flex gap-2.5">
                      <a href={`tel:${lead.phone.replace(/\s/g, '')}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-4 text-[0.82rem] font-bold text-[#c21414] no-underline transition hover:brightness-95">
                        <Icon size={15}>{I.phone}</Icon>Call Customer
                      </a>
                      <button type="button" onClick={() => setLeadStatus(lead.id, 'Booked')} disabled={lead.status === 'Booked'}
                        className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-white/80 bg-transparent px-4 text-[0.82rem] font-bold text-white transition hover:bg-white/15 disabled:cursor-default disabled:opacity-60">
                        <Icon size={15}>{I.check}</Icon>{lead.status === 'Booked' ? 'Booked' : 'Mark Booked'}
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-6 p-5 md:grid-cols-[minmax(11rem,16rem)_minmax(0,1fr)]">
                    {/* illustration */}
                    <div className="relative mx-auto flex w-full max-w-[16rem] items-center justify-center rounded-2xl bg-[var(--bg-surface)] py-6">
                      <svg viewBox="0 0 200 170" className="h-auto w-[88%]" aria-hidden="true">
                        <path d="M70 34c18-16 42-16 60 0M82 46c11-9 25-9 36 0" fill="none" stroke="#22c55e" strokeWidth="6" strokeLinecap="round" />
                        <circle cx="100" cy="58" r="5" fill="#22c55e" />
                        <rect x="14" y="70" width="172" height="88" rx="10" fill="#1d4ed8" />
                        <rect x="22" y="78" width="156" height="68" rx="6" fill="#38bdf8" />
                        <text x="34" y="124" fontSize="40" fontWeight="800" fill="#e0f2fe" fontFamily="system-ui, sans-serif">TV</text>
                        <rect x="150" y="96" width="14" height="40" rx="5" fill="#1e293b" />
                        <circle cx="157" cy="104" r="2.5" fill="#ef4444" />
                        <rect x="70" y="158" width="60" height="6" rx="3" fill="#1d4ed8" />
                      </svg>
                      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/80 px-2.5 py-1 text-[0.7rem] font-bold text-white">
                        <Icon size={12}>{I.check}</Icon>Verified Lead
                      </span>
                    </div>

                    <div className="min-w-0">
                      <h3 className="m-0 mb-2 text-[1.05rem] font-extrabold text-[var(--text-primary)]">Customer Information</h3>
                      <dl className="m-0 grid grid-cols-[6.2rem_minmax(0,1fr)] gap-y-1.5 text-[0.9rem]">
                        <dt className="text-[var(--text-muted)]">Name :</dt><dd className="m-0 font-bold text-[var(--text-primary)]">{lead.name}</dd>
                        <dt className="text-[var(--text-muted)]">Contact :</dt><dd className="m-0 font-bold text-[var(--text-primary)]">{lead.phone}</dd>
                        <dt className="text-[var(--text-muted)]">Location :</dt><dd className="m-0 font-bold text-[var(--text-primary)]">{lead.area}, {lead.city}</dd>
                      </dl>
                      <hr className="my-4 border-0 border-t border-[var(--border)]" />
                      <h3 className="m-0 mb-2.5 text-[1.05rem] font-extrabold text-[var(--text-primary)]">Services Requested</h3>
                      <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
                        {lead.services.map((s) => (
                          <li key={s} className="flex items-center gap-2 text-[0.9rem] font-medium text-[var(--text-primary)]">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#16a34a] text-white"><Icon size={12}>{<polyline points="20 6 9 17 4 12" />}</Icon></span>{s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </section>

                {/* lead details */}
                <section className={`${CARD} p-5`} aria-label="Customer lead details">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 className="m-0 flex items-center gap-2.5 text-[1.05rem] font-extrabold text-[var(--text-primary)]">
                      <span className="text-[#ef4444]"><Icon size={20}>{I.user}</Icon></span>Customer Lead Details
                    </h2>
                    <span className={`rounded-full px-3 py-1 text-[0.75rem] font-bold ${PILL[lead.status]}`}>{lead.status}</span>
                  </div>
                  <dl className="m-0 grid gap-x-8 gap-y-4 sm:grid-cols-2">
                    {[
                      [I.user, 'Customer Name', lead.name],
                      [I.doc, 'Issue Description', lead.issue],
                      [I.phone, 'Phone Number', lead.phone],
                      [I.cal, 'Preferred Date', lead.date],
                      [I.pin, 'Location', `${lead.area}, ${lead.city}`],
                      [I.clock, 'Preferred Time', lead.time],
                      [I.tv, 'TV Brand', lead.brand],
                      [I.wrench, 'Service Type', lead.service],
                    ].map(([ic, k, v]) => (
                      <div key={k} className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 shrink-0 text-[var(--text-muted)]"><Icon size={18}>{ic}</Icon></span>
                        <div className="min-w-0">
                          <dt className="text-[0.78rem] text-[var(--text-muted)]">{k}</dt>
                          <dd className="m-0 break-words text-[0.95rem] font-bold text-[var(--text-primary)]">{v}</dd>
                        </div>
                      </div>
                    ))}
                  </dl>
                </section>
              </div>
            ) : (
              <section className={`${CARD} p-10 text-center text-[var(--text-muted)]`}>Select a lead to see its details.</section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}