'use client';

<<<<<<< admin-ui
import React, { useMemo, useRef, useState } from 'react';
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
    Booked: 'bg-[rgba(16,185,129,0.14)] text-[#059669] dark:text-[#34d399]',
    Resolved: 'bg-[rgba(16,185,129,0.14)] text-[#059669] dark:text-[#34d399]',
    Pending: 'bg-[color:var(--bg-surface-2)] text-[color:var(--text-secondary)]',
};
const PAGE_SIZE = 5; // leads per page (left / right arrows)
const STATUSES = ['New', 'Viewed', 'Booked', 'Pending', 'Resolved'];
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
    const [leads, setLeads] = useState(INITIAL_LEADS);
    const [selectedId, setSelectedId] = useState(INITIAL_LEADS[0].id);
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [page, setPage] = useState(1);
    const detailRef = useRef(null);

    const lead = leads.find((l) => l.id === selectedId) || leads[0];
    const shop = SHOPS[lead.shopId];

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

    const resolve = () => setLeads((p) => p.map((x) => (x.id === lead.id ? { ...x, status: 'Resolved' } : x)));
=======
import React, { useMemo, useState } from 'react';
=======
import React, { useMemo, useState, useEffect } from 'react';
>>>>>>> main
    import ThemeSwitcher from '@/component/theme-toggle';
    import Sidebar from '@/app/component/Sidebar';
    const resolve = () => setLeads((p) => p.map((x) => (x.id === lead.id ? { ...x, status: 'Resolved' } : x)));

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
                                <h1 className="dash-title">Customer <span className="auth-highlight-text">Leads</span></h1>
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
                                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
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

                            {/* Pagination: left / right arrows */}
                            <nav className="mt-3 flex items-center justify-between gap-3 border-t border-[color:var(--border)] pt-3" aria-label="Leads pagination">
                                <span className="text-xs text-[color:var(--text-muted)]">
                                    {filtered.length ? `${start + 1}–${start + pageLeads.length} of ${filtered.length}` : '0 of 0'}
                                </span>
                                <div className="flex items-center gap-2">
                                    <button type="button" onClick={() => setPage(current - 1)} disabled={current === 1} aria-label="Previous page"
                                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[color:var(--border)] text-[color:var(--text-secondary)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[color:var(--border)] disabled:hover:text-[color:var(--text-secondary)]">
                                        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke}><path d="m15 18-6-6 6-6" /></svg>
                                    </button>
                                    <span className="min-w-[3.25rem] text-center text-xs font-semibold text-[color:var(--text-primary)]">{current} / {pages}</span>
                                    <button type="button" onClick={() => setPage(current + 1)} disabled={current === pages} aria-label="Next page"
                                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[color:var(--border)] text-[color:var(--text-secondary)] transition-colors hover:border-[color:var(--accent)] hover:text-[color:var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[color:var(--border)] disabled:hover:text-[color:var(--text-secondary)]">
                                        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" {...stroke}><path d="m9 18 6-6-6-6" /></svg>
                                    </button>
                                </div>
                            </nav>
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
                                        <button type="button" className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/70 px-3.5 py-1.5 text-xs font-bold text-white">View Profile</button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-5 p-4 sm:p-5 md:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_200px]">
                                    <div className="relative h-[170px] overflow-hidden rounded-xl md:h-full md:min-h-[200px]">
                                        <Image src={shop.image} alt={shop.name} fill sizes="220px" className="object-cover" />
                                        <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">✓ Trusted Shop</span>
                                    </div>

                                    <div className="min-w-0">
                                        <h3 className="mb-2 text-base font-bold text-[color:var(--text-primary)]">Shop Information</h3>
                                        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
                                            <dt className="text-[color:var(--text-muted)]">Shop Owner</dt><dd className="font-semibold text-[color:var(--text-primary)]">{shop.owner}</dd>
                                            <dt className="text-[color:var(--text-muted)]">Contact</dt><dd className="font-semibold text-[color:var(--text-primary)]">+91 {shop.phone}</dd>
                                            <dt className="text-[color:var(--text-muted)]">Location</dt><dd className="font-semibold text-[color:var(--text-primary)]">{shop.location}</dd>
                                        </dl>
                                        <h3 className="mb-2 mt-4 border-t border-[color:var(--border)] pt-4 text-base font-bold text-[color:var(--text-primary)]">Services Offered</h3>
                                        <ul className="grid grid-cols-1 gap-1.5 text-sm text-[color:var(--text-secondary)] sm:grid-cols-2">
                                            {shop.services.map((s) => (
                                                <li key={s} className="flex items-center gap-2"><span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#16a34a] text-[10px] text-white">✓</span>{s}</li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="md:col-span-2 xl:col-span-1 xl:border-l xl:border-[color:var(--border)] xl:pl-5">
                                        <p className="text-xs font-semibold text-[color:var(--text-secondary)]">★ Shop Ratings</p>
                                        <p className="mt-1 flex items-end gap-2"><span className="text-3xl font-extrabold text-[color:var(--text-primary)]">{shop.rating}</span><span className="pb-1 text-amber-500" aria-hidden="true">★★★★★</span></p>
                                        <p className="text-xs text-[color:var(--text-muted)]">({shop.reviews} Reviews)</p>
                                        <ul className="mt-3 space-y-1.5">
                                            {shop.dist.map((pct, i) => (
                                                <li key={i} className="flex items-center gap-2 text-xs text-[color:var(--text-secondary)]">
                                                    <span className="w-6 shrink-0">{5 - i} ★</span>
                                                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[color:var(--bg-surface-2)]"><span className="block h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} /></span>
                                                    <span className="w-8 shrink-0 text-right">{pct}%</span>
                                                </li>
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
    import React, { useMemo, useState } from 'react';
    import ThemeSwitcher from '@/component/theme-toggle';
    import Sidebar from '@/app/component/Sidebar';
    // Customer leads table. All rows are DEMO data: replace `LEADS` with your API response.
    // Styles: shared `um-*` classes + `sb-*` sidebar classes in app/globals.css (no new CSS needed).

    const LEADS = [
        ['Arun Kumar', '9876543210', 'Samsung', 'Gandhipuram', 'LED TV Repair', 'Screen flickers after 10 minutes'],
        ['Priya Lakshmi', '9845012345', 'LG', 'RS Puram', 'Smart TV Repair', 'Apps keep crashing and Wi-Fi drops'],
        ['Karthik Raja', '9786123456', 'Sony', 'Peelamedu', 'Display Replacement', 'Cracked screen after a fall'],
        ['Divya Bharathi', '9988776655', 'Mi / Xiaomi', 'Singanallur', 'Sound Issues', 'No sound from speakers'],
        ['Suresh Babu', '9677012345', 'OnePlus', 'Saibaba Colony', 'Power Issues', 'TV does not switch on'],
        ['Meena Kumari', '9894123456', 'Samsung', 'Puliyakulam', 'Motherboard Repair', ''],
        ['Vignesh S', '9715123456', 'TCL', 'Ramanathapuram', 'Wall Mounting', 'Need a 55 inch TV mounted on the wall'],
        ['Anitha R', '9600123456', 'Panasonic', 'Gandhipuram', 'LCD TV Repair', 'Vertical lines on the screen'],
        ['Mohan Raj', '9842123456', 'LG', 'Peelamedu', 'OLED TV Repair', 'Dark patches in the corners'],
        ['Lakshmi Devi', '9751123456', 'Vu', 'RS Puram', 'Installation & Setup', 'New TV, need setup and a soundbar connection'],
        ['Naveen Kumar', '9655443322', 'Sony', 'Singanallur', 'Power Issues', 'Red light blinks 6 times'],
        ['Revathi M', '9442123456', 'Samsung', 'Saibaba Colony', 'Sound Issues', 'Sound is crackling at high volume'],
        ['Prakash J', '9003123456', 'Other', 'Other areas', 'LED TV Repair', ''],
        ['Sangeetha K', '9363123456', 'LG', 'Puliyakulam', 'Display Replacement', 'Backlight is dim'],
        ['Dinesh Kumar', '9524123456', 'Mi / Xiaomi', 'Ramanathapuram', 'Smart TV Repair', 'Remote not pairing'],
        ['Gayathri S', '9655123456', 'Samsung', 'Gandhipuram', 'Motherboard Repair', 'Turns off by itself'],
        ['Rajesh Kannan', '9789123456', 'TCL', 'RS Puram', 'LCD TV Repair', 'Half of the screen is black'],
        ['Kavitha P', '9566123456', 'Sony', 'Peelamedu', 'Sound Issues', ''],
    ].map(([fullName, mobile, brand, area, service, issue], i) => ({ id: i + 1, fullName, mobile, brand, area, service, issue }));

    const PAGE_SIZE = 8;
    const initials = (n) => (n || '').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

    const AVATAR_TONES = ['#6366f1', '#06b6d4', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];

    export default function AdminLeadsPage() {
        const [leads, setLeads] = useState([]);
        const [isLoading, setIsLoading] = useState(true);
        const [query, setQuery] = useState('');
        const [brand, setBrand] = useState('');
        const [area, setArea] = useState('');
        const [service, setService] = useState('');
        const [page, setPage] = useState(1);
        const [selected, setSelected] = useState(null);

        useEffect(() => {
            async function fetchLeads() {
                try {
                    setIsLoading(true);
                    const res = await fetch('http://localhost:3000/bookings');
                    if (res.ok) {
                        const data = await res.json();
                        const formatted = (data || []).map((b, index) => ({
                            id: b.id ?? (index + 1),
                            fullName: b.name || 'Anonymous Customer',
                            mobile: b.phone || '—',
                            brand: b.brand || 'Other',
                            area: b.area || 'Coimbatore',
                            service: b.serviceType || 'TV Repair',
                            issue: b.issue || '',
                        }));
                        setLeads(formatted);
                    }
                } catch (err) {
                    console.error('Failed to load leads from backend:', err);
                } finally {
                    setIsLoading(false);
                }
            }
            fetchLeads();
        }, []);

        const uniq = (key) => [...new Set(leads.map((l) => l[key]).filter(Boolean))].sort();

        const filtered = useMemo(() => {
            const q = query.trim().toLowerCase();
            return leads.filter((l) =>
                (!brand || l.brand === brand) && (!area || l.area === area) && (!service || l.service === service) &&
                (!q || l.fullName.toLowerCase().includes(q) || l.mobile.includes(q) || (l.issue && l.issue.toLowerCase().includes(q))));
        }, [leads, query, brand, area, service]);

        const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
        const current = Math.min(page, pages);
        const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
        const hasFilter = query || brand || area || service;
        const reset = (setter) => (e) => { setter(e.target.value); setPage(1); };
        const clear = () => { setQuery(''); setBrand(''); setArea(''); setService(''); setPage(1); };

        const filterSelect = (label, value, setter, options) => (
            <div>
                <label className="um-label um-label-caps">{label}</label>
                <select value={value} onChange={reset(setter)} className="um-input um-input-sm cursor-pointer">
                    <option value="">All</option>
                    {options.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
            </div>
        );

        return (
            <div className="um-layout">
                <Sidebar active="leads" />
                <main className="um-main">
                    <div className="um-container">
                        {/* Header */}
                        <div className="um-card um-header">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[color:var(--accent)] bg-[color:var(--accent-light)] text-[color:var(--accent)]">
                                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M19 8v6M22 11h-6" /></svg>
                                </div>
                                <div>
                                    <h1 className="dash-title">Customer <span className='auth-highlight-text'>Leads</span></h1>
                                    <p className="text-xs text-[color:var(--text-muted)]">Customer details submitted from the booking form</p>
                                </div>
                            </div>
                            <ThemeSwitcher />
                        </div>

                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                            {[
                                ['Total customers', leads.length, 'All submitted leads'],
                                ['Areas covered', uniq('area').length, 'In Coimbatore'],
                                ['TV brands', uniq('brand').length, 'Reported by customers'],
                                ['Service types', uniq('service').length, 'Requested'],
                            ].map(([label, value, hint]) => (
                                <div key={label} className="um-card um-stat">
                                    <div>
                                        <p className="text-xs font-medium uppercase tracking-wider text-[color:var(--text-muted)]">{label}</p>
                                        <h3 className="mt-1 text-2xl font-bold text-[color:var(--text-primary)]">{value}</h3>
                                        <p className="mt-0.5 text-xs text-[color:var(--text-hint)]">{hint}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Filters */}
                        <div className="um-card space-y-4 p-4 sm:p-5">
                            <div className="relative">
                                <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--text-hint)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
                                <input value={query} onChange={reset(setQuery)} placeholder="Search by name, mobile or issue" className="um-input um-input-sm !pl-10" aria-label="Search leads" />
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                {filterSelect('TV Brand', brand, setBrand, uniq('brand'))}
                                {filterSelect('Area', area, setArea, uniq('area'))}
                                {filterSelect('Service Type', service, setService, uniq('service'))}
                            </div>
                            {hasFilter && (
                                <div className="flex items-center justify-between text-xs text-[color:var(--text-muted)]">
                                    <span>{filtered.length} result{filtered.length === 1 ? '' : 's'}</span>
                                    <button type="button" onClick={clear} className="um-btn-ghost !px-3 !py-1">Clear filters</button>
                                </div>
                            )}
                        </div>

                        {/* Table */}
                        <div className="um-card overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[960px] border-collapse text-left">
                                    <thead>
                                        <tr className="border-b border-[color:var(--border)] bg-[color:var(--bg-surface-2)] text-[11px] font-semibold uppercase tracking-wider text-[color:var(--text-muted)]">
                                            <th className="py-3.5 pl-5 pr-2 w-12">#</th>
                                            <th className="px-4 py-3.5">Full Name</th>
                                            <th className="px-4 py-3.5">Mobile Number</th>
                                            <th className="px-4 py-3.5">TV Brand</th>
                                            <th className="px-4 py-3.5">Area</th>
                                            <th className="px-4 py-3.5">Service Type</th>
                                            <th className="px-4 py-3.5">Issue</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map((l) => (
                                            <tr key={l.id} onClick={() => setSelected(l)} className="cursor-pointer border-b border-[color:var(--border)] text-sm transition-colors last:border-b-0 hover:bg-[color:var(--bg-surface-2)]">
                                                <td className="py-3.5 pl-5 pr-2 text-xs text-[color:var(--text-hint)]">{l.id}</td>
                                                <td className="px-4 py-3.5">
                                                    <div className="flex items-center gap-3">
                                                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: AVATAR_TONES[l.id % AVATAR_TONES.length] }}>{initials(l.fullName)}</span>
                                                        <span className="font-semibold text-[color:var(--text-primary)]">{l.fullName}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3.5 text-[color:var(--text-secondary)]">+91 {l.mobile}</td>
                                                <td className="px-4 py-3.5"><span className="um-pill text-xs">{l.brand}</span></td>
                                                <td className="px-4 py-3.5 text-[color:var(--text-secondary)]">{l.area}</td>
                                                <td className="px-4 py-3.5 text-[color:var(--text-secondary)]">{l.service}</td>
                                                <td className="max-w-[240px] truncate px-4 py-3.5 text-[color:var(--text-muted)]" title={l.issue}>{l.issue || '—'}</td>
                                            </tr>
                                        ))}
                                        {rows.length === 0 && (
                                            <tr><td colSpan={7} className="px-4 py-14 text-center text-sm text-[color:var(--text-muted)]">{isLoading ? 'Loading customer leads from database...' : 'No leads match your filters.'}</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            <div className="flex flex-col items-center justify-between gap-3 border-t border-[color:var(--border)] px-5 py-3 text-xs text-[color:var(--text-muted)] sm:flex-row">
                                <span>Showing {filtered.length ? (current - 1) * PAGE_SIZE + 1 : 0}–{Math.min(current * PAGE_SIZE, filtered.length)} of {filtered.length}</span>
                                <div className="flex items-center gap-2">
                                    <button type="button" className="um-btn-ghost" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
                                    <span className="font-semibold text-[color:var(--text-primary)]">{current} / {pages}</span>
                                    <button type="button" className="um-btn-ghost" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Detail modal */}
                    {selected && (
                        <div className="um-overlay" onClick={() => setSelected(null)}>
                            <div className="um-modal" role="dialog" aria-modal="true" aria-label="Customer details" onClick={(e) => e.stopPropagation()}>
                                <div className="um-modal-head">
                                    <h2 className="text-base font-bold text-[color:var(--text-primary)]">Customer Details</h2>
                                    <button type="button" className="um-close" onClick={() => setSelected(null)} aria-label="Close">
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                                    </button>
                                </div>
                                <dl className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
                                    {[
                                        ['Full Name', selected.fullName], ['Mobile Number', `+91 ${selected.mobile}`],
                                        ['TV Brand', selected.brand], ['Area in Coimbatore', selected.area],
                                        ['Service Type', selected.service],
                                    ].map(([k, v]) => (
                                        <div key={k}>
                                            <dt className="um-label um-label-caps">{k}</dt>
                                            <dd className="text-sm font-semibold text-[color:var(--text-primary)]">{v}</dd>
                                        </div>
                                    ))}
                                    <div className="sm:col-span-2">
                                        <dt className="um-label um-label-caps">Issue</dt>
                                        <dd className="text-sm text-[color:var(--text-secondary)]">{selected.issue || 'No description provided.'}</dd>
                                    </div>
                                </dl>
                                <div className="um-modal-foot px-6 pb-4">
                                    <a href={`tel:+91${selected.mobile}`} className="um-btn-primary no-underline">Call customer</a>
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        );
    }