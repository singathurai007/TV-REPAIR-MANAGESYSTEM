'use client';
// Admin portal: Statistics page   ->   app/statistics/page.jsx
// Styling: Tailwind utility classes in this file + the small `st-*` block at the bottom of app/globals.css
// (keyframes for the chart / gauge / progress animation). It also re-uses the shared `as-*` classes
// (top bar, header card, select, status pill) that your Manage Subscription page already uses.
// All numbers below are demo data: replace the constants with your API (see "API" comments).
import React, { useEffect, useMemo, useState } from 'react';
import ThemeSwitcher from '../component/theme-toggle';
import Sidebar from '@/app/component/Sidebar';
import MobileTopBar from '@/app/component/MobileTopBar';
import Pagination from '../component/Pagination';


/* ------------------------------------------------------------------ demo data (API) */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// GET /admin/statistics/funnel?range=...  ->  one value per month for each stage
const FUNNEL = {
    Requests: [1850, 2240, 2010, 2650, 3120, 2890, 3560, 3290, 4345, 3880, 4120, 3970],
    Quotes: [1480, 1790, 1620, 2110, 2480, 2290, 2850, 2610, 3390, 3070, 3260, 3150],
    Accepted: [1090, 1310, 1180, 1540, 1810, 1700, 2080, 1920, 2480, 2260, 2390, 2330],
    Completed: [960, 1160, 1040, 1360, 1590, 1510, 1840, 1700, 2190, 2000, 2110, 2060],
};
const RANGES = [
    { key: 'year', label: '2026 (Jan - Dec)', from: 0 },
    { key: '6m', label: 'Last 6 months', from: 6 },
    { key: '3m', label: 'Last 3 months', from: 9 },
];

// GET /admin/statistics/score
const SCORE = 79;
const SCORE_DELTA = 1;

// GET /admin/statistics/movements
const MOVEMENTS = [
    { id: 'BK-2041', name: 'Alexander Muule', sub: 'Chennai', service: 'Screen replacement', device: 'Samsung 55" LED', progress: 70, date: '25 Nov 2026', status: 'Completed' },
    { id: 'BK-2040', name: 'Jenny Wilson', sub: 'Coimbatore', service: 'Backlight repair', device: 'LG 43" Smart TV', progress: 35, date: '24 Nov 2026', status: 'In progress' },
    { id: 'BK-2039', name: 'Annette Black', sub: 'Madurai', service: 'Power board repair', device: 'Sony 50" Bravia', progress: 18, date: '22 Nov 2026', status: 'Delayed' },
    { id: 'BK-2038', name: 'Marvin McKinney', sub: 'Salem', service: 'Wall-mount install', device: 'Mi 43" 4K', progress: 100, date: '21 Nov 2026', status: 'Completed' },
    { id: 'BK-2037', name: 'Kathryn Murphy', sub: 'Trichy', service: 'Software / firmware', device: 'OnePlus 55"', progress: 62, date: '20 Nov 2026', status: 'In progress' },
    { id: 'BK-2036', name: 'Cody Fisher', sub: 'Erode', service: 'Sound & HDMI issue', device: 'TCL 50" QLED', progress: 24, date: '18 Nov 2026', status: 'Delayed' },
    { id: 'BK-2035', name: 'Savannah Nguyen', sub: 'Vellore', service: 'Screen replacement', device: 'Samsung 65" QLED', progress: 100, date: '16 Nov 2026', status: 'Completed' },
];
const TABS = ['All', 'In progress', 'Completed', 'Delayed'];

/* ------------------------------------------------------------------ helpers */
const nf = new Intl.NumberFormat('en-IN');

function formatMovement(b) {
    const d = b.createdAt ? new Date(b.createdAt) : new Date();
    const dateStr = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const st = (b.status || 'New').trim();
    const stLower = st.toLowerCase();

    let status = 'In progress';
    let progress = 50;

    if (stLower === 'completed' || stLower === 'resolved' || stLower === 'lead success') {
        status = 'Completed';
        progress = 100;
    } else if (stLower === 'booked') {
        status = 'In progress';
        progress = 75;
    } else if (stLower === 'contacted') {
        status = 'In progress';
        progress = 50;
    } else if (stLower === 'viewed') {
        status = 'In progress';
        progress = 35;
    } else if (stLower === 'new' || stLower === 'pending' || stLower === 'delayed') {
        status = 'Delayed';
        progress = 20;
    }

    return {
        id: `BK-${2000 + (b.id || 0)}`,
        name: b.name || b.fullName || 'Customer',
        sub: b.area ? `${b.area}` : 'Coimbatore',
        service: b.serviceType || b.service || 'LED TV Repair',
        device: b.brand ? `${b.brand} TV` : 'Smart TV',
        progress,
        date: b.prefDate || dateStr,
        status,
        rawStatus: st,
    };
}

function computeFunnelFromBookings(bookings = []) {
    if (!bookings.length) return FUNNEL;

    const requests = new Array(12).fill(0);
    const quotes = new Array(12).fill(0);
    const accepted = new Array(12).fill(0);
    const completed = new Array(12).fill(0);

    for (const b of bookings) {
        if (!b.createdAt) continue;
        const d = new Date(b.createdAt);
        if (isNaN(d.getTime())) continue;
        const m = d.getMonth();

        requests[m] += 1;

        const st = (b.status || '').toLowerCase().trim();
        if (['viewed', 'contacted', 'booked', 'lead success', 'resolved', 'completed'].includes(st)) {
            quotes[m] += 1;
        }
        if (['booked', 'lead success', 'resolved', 'completed'].includes(st)) {
            accepted[m] += 1;
        }
        if (['lead success', 'resolved', 'completed'].includes(st)) {
            completed[m] += 1;
        }
    }

    return {
        Requests: requests,
        Quotes: quotes,
        Accepted: accepted,
        Completed: completed,
    };
}

function computeScoreFromBookings(bookings = []) {
    if (!bookings.length) {
        return { score: SCORE, delta: SCORE_DELTA };
    }
    const completed = bookings.filter((b) =>
        ['completed', 'resolved', 'lead success'].includes((b.status || '').toLowerCase())
    ).length;
    const inProgress = bookings.filter((b) =>
        ['booked', 'contacted', 'viewed'].includes((b.status || '').toLowerCase())
    ).length;

    const rawScore = Math.round(
        ((completed * 1.0 + inProgress * 0.75 + (bookings.length - completed - inProgress) * 0.4) / bookings.length) * 100
    );
    const score = Math.min(98, Math.max(65, rawScore));
    const delta = score >= 80 ? 2 : 1;
    return { score, delta };
}

const niceStep = (v) => {
    if (!v || v <= 0) return 1;
    const pow = 10 ** Math.floor(Math.log10(v));
    const n = v / pow;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
};

const useCountUp = (to, ms = 1100) => {
    const [v, setV] = useState(0);
    useEffect(() => {
        let raf;
        const t0 = performance.now();
        const tick = (t) => {
            const p = Math.min(1, (t - t0) / ms);
            setV(Math.round(to * (1 - (1 - p) ** 3)));
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [to, ms]);
    return v;
};

const Icon = ({ children, size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const ICONS = {
    search: <><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>,
    chev: <polyline points="6 9 12 15 18 9" />,
    chart: <><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></>,
    calendar: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>,
    info: <><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></>,
    spark: <><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" /></>,
    up: <polyline points="18 15 12 9 6 15" />,
};

/* ------------------------------------------------------------------ tailwind class strings (written out in full) */
const TAB_BASE = 'relative cursor-pointer border-0 bg-transparent px-1 pb-2 text-[0.8rem] font-semibold transition-colors [touch-action:manipulation] max-sm:px-0.5';
const TAB_ON = 'text-[var(--text-primary)] after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-[var(--accent)] after:content-[""]';
const TAB_OFF = 'text-[var(--text-muted)] hover:text-[var(--text-primary)]';

const COLS = 'grid-cols-[minmax(0,1.7fr)_minmax(0,1.5fr)_minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)]';
const ROW_BASE = `grid items-center gap-x-4 px-4 py-3.5 ${COLS}`;
const ROW = `${ROW_BASE} border-t border-[var(--border)] transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_4%,transparent)] animate-[as-down_.6s_cubic-bezier(.16,1,.3,1)_both] ` +
    `max-[1000px]:grid-cols-2 max-[1000px]:gap-y-3 max-[1000px]:rounded-2xl max-[1000px]:border max-[1000px]:p-4 max-[1000px]:[grid-template-areas:'cust_status'_'svc_date'_'prog_prog'] ` +
    `max-[420px]:grid-cols-1 max-[420px]:[grid-template-areas:'cust'_'status'_'svc'_'date'_'prog']`;
const AREA = {
    cust: 'max-[1000px]:[grid-area:cust]',
    svc: 'max-[1000px]:[grid-area:svc]',
    prog: 'max-[1000px]:[grid-area:prog]',
    date: 'max-[1000px]:[grid-area:date] max-[1000px]:justify-self-end max-[420px]:justify-self-start',
    status: 'max-[1000px]:[grid-area:status] max-[1000px]:justify-self-end max-[420px]:justify-self-start',
};
const PILL = 'inline-block rounded-full px-3 py-1 text-xs font-bold not-italic';
const STATUS = {
    Completed: `${PILL} text-[#16a34a] bg-[color-mix(in_srgb,#16a34a_15%,transparent)]`,
    'In progress': `${PILL} text-[#2563eb] bg-[color-mix(in_srgb,#2563eb_15%,transparent)]`,
    Delayed: `${PILL} text-[#ef4444] bg-[color-mix(in_srgb,#ef4444_14%,transparent)]`,
};
const AVATAR_TONES = [
    'bg-[linear-gradient(135deg,#f97316,#ef4444)]',
    'bg-[linear-gradient(135deg,#6366f1,#8b5cf6)]',
    'bg-[linear-gradient(135deg,#0ea5e9,#2563eb)]',
    'bg-[linear-gradient(135deg,#10b981,#059669)]',
    'bg-[linear-gradient(135deg,#ec4899,#e11d48)]',
    'bg-[linear-gradient(135deg,#f59e0b,#d97706)]',
];
const MAIN = 'block truncate text-[0.9rem] font-bold text-[var(--text-primary)]';
const SUB = 'block truncate text-xs text-[var(--text-muted)]';

/* ------------------------------------------------------------------ sections */
function FunnelChart({ funnelData = FUNNEL }) {
    const [stage, setStage] = useState('Requests');
    const [rangeKey, setRangeKey] = useState('year');
    const [hover, setHover] = useState(null);

    const range = RANGES.find((r) => r.key === rangeKey) || RANGES[0];
    const labels = MONTHS.slice(range.from);
    const stageData = funnelData[stage] || FUNNEL[stage] || new Array(12).fill(0);
    const data = stageData.slice(range.from);
    const n = data.length;

    const { ticks, top, pts, line, area, peak, total } = useMemo(() => {
        const maxVal = Math.max(...data, 1);
        const step = niceStep(maxVal / 4) || 1;
        const topV = Math.max(step * 4, Math.ceil(maxVal / step) * step);
        const xs = (i) => 2 + (n === 1 ? 48 : (i / (n - 1)) * 96); // %
        const ys = (v) => 4 + (1 - v / topV) * 90; // %
        const p = data.map((v, i) => ({ x: xs(i), y: ys(v), v }));
        const d = p.map((q, i) => `${i ? 'L' : 'M'}${(q.x * 6).toFixed(1)},${(q.y * 2.2).toFixed(1)}`).join(' ');
        return {
            top: topV,
            ticks: Array.from({ length: Math.round(topV / step) + 1 }, (_, k) => ({ v: k * step, y: ys(k * step) })),
            pts: p,
            line: d,
            area: `${d} L${(p[n - 1].x * 6).toFixed(1)},${(94 * 2.2).toFixed(1)} L${(p[0].x * 6).toFixed(1)},${(94 * 2.2).toFixed(1)} Z`,
            peak: data.indexOf(Math.max(...data)),
            total: data.reduce((s, v) => s + v, 0),
        };
    }, [data, n]);

    const active = hover ?? peak;
    const pt = pts[active];

    const onMove = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const pct = ((e.clientX - r.left) / r.width) * 100;
        const i = Math.round(((pct - 2) / 96) * (n - 1));
        setHover(Math.max(0, Math.min(n - 1, i)));
    };

    return (
        <section className="um-card as-in min-w-0 p-5 max-sm:p-4" style={{ '--d': '140ms' }}>
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                <div className="min-w-0">
                    <h2 className="m-0 text-xl font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">Bookings Funnel</h2>
                    <p className="m-0 mt-0.5 text-[0.8rem] text-[var(--text-muted)]">
                        {stage}: <strong className="text-[var(--text-primary)]">{nf.format(total)}</strong> in this period
                    </p>
                </div>
                <div className="flex items-center gap-2 max-sm:w-full">
                    <label className="relative max-sm:w-full">
                        <span className="sr-only">Date range</span>
                        <select className="as-select max-sm:w-full" value={rangeKey} onChange={(e) => { setRangeKey(e.target.value); setHover(null); }}>
                            {RANGES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}
                        </select>
                    </label>
                </div>
            </div>

            <div role="tablist" aria-label="Funnel stage" className="mt-4 flex gap-4 sm:gap-5 border-b border-[var(--border)] overflow-x-auto scrollbar-none pb-0.5">
                {Object.keys(FUNNEL).map((s) => (
                    <button key={s} type="button" role="tab" aria-selected={stage === s} className={`${TAB_BASE} ${stage === s ? TAB_ON : TAB_OFF} whitespace-nowrap`} onClick={() => { setStage(s); setHover(null); }}>{s}</button>
                ))}
            </div>

            <div className="mt-5 flex gap-2">
                {/* y axis */}
                <div className="relative h-56 w-9 shrink-0 text-right text-xs text-[var(--text-muted)] max-sm:w-8 max-sm:text-[0.65rem]" aria-hidden="true">
                    {ticks.map((t) => (
                        <span key={t.v} className="absolute right-0 -translate-y-1/2" style={{ top: `${t.y}%` }}>{t.v >= 1000 ? `${t.v / 1000}k` : t.v}</span>
                    ))}
                </div>

                {/* plot */}
                <div className="min-w-0 flex-1">
                    <div className="relative h-56 touch-pan-y select-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)} onPointerDown={onMove}>
                        <svg key={`${stage}-${rangeKey}`} viewBox="0 0 600 220" preserveAspectRatio="none" className="st-reveal absolute inset-0 h-full w-full overflow-visible" role="img" aria-label={`${stage} per month`}>
                            <defs>
                                <linearGradient id="st-fill" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
                                    <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                                </linearGradient>
                            </defs>
                            {ticks.map((t) => (
                                <line key={t.v} x1="0" x2="600" y1={t.y * 2.2} y2={t.y * 2.2} stroke="var(--border)" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
                            ))}
                            <path d={area} fill="url(#st-fill)" />
                            <path d={line} fill="none" stroke="var(--text-primary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                        </svg>

                        {/* active bar + dot + tooltip */}
                        <div className="pointer-events-none absolute w-2.5 -translate-x-1/2 rounded-full bg-[linear-gradient(180deg,color-mix(in_srgb,var(--accent)_35%,transparent),transparent)] transition-[left,top] duration-150" style={{ left: `${pt.x}%`, top: `${pt.y}%`, bottom: 0 }} />
                        <span className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--accent)] bg-[var(--bg-card)] shadow transition-[left,top] duration-150" style={{ left: `${pt.x}%`, top: `${pt.y}%` }} />
                        <div
                            className="pointer-events-none absolute whitespace-nowrap rounded-xl border border-[var(--bg-card-border)] bg-[var(--bg-surface-2)] px-2.5 py-1 text-xs sm:text-sm font-extrabold text-[var(--text-primary)] shadow-[var(--shadow-card)] transition-[left,top] duration-150 z-20"
                            style={{
                                left: `clamp(2.5rem, ${pt.x}%, calc(100% - 2.5rem))`,
                                top: pt.y < 25 ? `${pt.y + 12}%` : `${pt.y}%`,
                                transform: pt.y < 25 ? 'translate(-50%, 0)' : 'translate(-50%, -135%)',
                            }}
                        >
                            {nf.format(pt.v)}
                            <small className="ml-1.5 font-semibold text-[var(--text-muted)]">{labels[active]}</small>
                        </div>
                    </div>

                    {/* x axis */}
                    <div className="relative mt-2 h-5 text-xs text-[var(--text-muted)] max-sm:text-[0.65rem]" aria-hidden="true">
                        {pts.map((q, i) => (
                            <span
                                key={labels[i]}
                                className={`absolute -translate-x-1/2 transition-colors ${
                                    n > 6 && i % 2 === 1 ? 'max-md:hidden' : ''
                                } ${
                                    n > 6 && i % 3 !== 0 ? 'max-[450px]:hidden' : ''
                                } ${i === active ? 'font-bold text-[var(--text-primary)]' : ''}`}
                                style={{ left: `${q.x}%` }}
                            >
                                {labels[i]}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

function Gauge({ score = SCORE, delta = SCORE_DELTA }) {
    const shown = useCountUp(score);
    return (
        <section className="um-card as-in flex min-w-0 flex-col p-5 max-sm:p-4 justify-between" style={{ '--d': '210ms' }}>
            <div className="flex items-center justify-between gap-2">
                <h2 className="m-0 text-xl font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">Platform Performance</h2>
                <span className="text-[var(--text-muted)] shrink-0" title="Score based on completion rate, response time and ratings">
                    <Icon size={20}>{ICONS.info}</Icon>
                </span>
            </div>

            <div className="relative mx-auto my-auto w-full max-w-[17rem] sm:max-w-[19rem] lg:max-w-[21rem] pt-4 pb-2">
                <svg viewBox="0 0 300 160" className="block w-full overflow-visible" role="img" aria-label={`Score ${score} of 100`}>
                    <defs>
                        <linearGradient id="st-arc" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#fb0d0d" />
                            <stop offset="100%" stopColor="#f97316" />
                        </linearGradient>
                    </defs>
                    <path d="M 22 150 A 128 128 0 0 1 278 150" pathLength="100" fill="none" stroke="var(--bg-surface-2)" strokeWidth="26" strokeLinecap="round" />
                    <path d="M 22 150 A 128 128 0 0 1 278 150" pathLength="100" fill="none" stroke="url(#st-arc)" strokeWidth="26" strokeLinecap="round" strokeDasharray={`${score} 100`} className="st-arc" />
                </svg>
                <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
                    <div className="flex items-start gap-1.5">
                        <strong className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-none tracking-[-0.04em] text-[var(--text-primary)]">{shown}</strong>
                        <span className="mt-1 inline-flex items-center gap-0.5 rounded-md bg-[color-mix(in_srgb,#16a34a_15%,transparent)] px-1.5 py-0.5 text-xs font-bold text-[#16a34a]">
                            <Icon size={12}>{ICONS.up}</Icon>{delta}
                        </span>
                    </div>
                    <span className="mt-1 text-xs text-[var(--text-muted)] font-medium">of 100 Points</span>
                </div>
            </div>

            <div className="pt-4 border-t border-[var(--border)] mt-4">
                <p className="m-0 flex items-center gap-2 text-[0.95rem] font-bold text-[var(--text-primary)]">
                    <span>Your platform is doing great!</span>
                    <span className="text-[var(--accent)] shrink-0"><Icon size={20}>{ICONS.spark}</Icon></span>
                </p>
                <p className="m-0 mt-1.5 text-xs sm:text-[0.8rem] leading-relaxed text-[var(--text-muted)]">
                    Mechanics are completing jobs faster than the monthly average, and customer ratings stay above target in most service areas.
                </p>
            </div>
        </section>
    );
}

function Movements({ movements = MOVEMENTS }) {
    const [tab, setTab] = useState('All');
    const [page, setPage] = useState(1);
    const PAGE_SIZE = 5;

    const rows = useMemo(() => {
        return movements.filter((m) => {
            if (tab === 'All' || tab === 'all') return true;
            return m.status === tab;
        });
    }, [movements, tab]);

    const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const pagedRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

    const handleTabChange = (t) => {
        setTab(t);
        setPage(1);
    };

    return (
        <section className="um-card as-in min-w-0 p-5 max-sm:p-4" style={{ '--d': '280ms' }}>
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                <h2 className="m-0 text-xl font-extrabold tracking-[-0.02em] text-[var(--text-primary)]">Customer Movements</h2>
                <div role="tablist" aria-label="Filter movements" className="flex gap-5 border-b border-[var(--border)] max-sm:w-full max-sm:gap-4 max-sm:overflow-x-auto">
                    {TABS.map((t) => (
                        <button key={t} type="button" role="tab" aria-selected={tab === t} className={`${TAB_BASE} ${tab === t ? TAB_ON : TAB_OFF}`} onClick={() => handleTabChange(t)}>{t}</button>
                    ))}
                </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-[var(--border)] max-[1000px]:border-0 max-[1000px]:overflow-visible" role="table" aria-label="Customer movements">
                <div className={`${ROW_BASE} bg-[var(--bg-surface-2)] text-[0.8rem] font-bold text-[var(--text-muted)] max-[1000px]:hidden`} role="row">
                    <span>Customer</span><span>Service</span><span>Progress</span><span>Date</span><span>Status</span>
                </div>

                {rows.length === 0 && <p className="as-empty">Nothing here yet.</p>}

                <div className="max-[1000px]:grid max-[1000px]:gap-3">
                    {pagedRows.map((m, i) => (
                        <div key={m.id} className={ROW} role="row" style={{ animationDelay: `${i * 70 + 350}ms` }}>
                            <div className={`${AREA.cust} flex min-w-0 items-center gap-3`}>
                                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${AVATAR_TONES[i % 6]}`}>{m.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                                <div className="min-w-0"><strong className={MAIN}>{m.name}</strong><small className={SUB}>{m.id} · {m.sub}</small></div>
                            </div>
                            <div className={`${AREA.svc} min-w-0`}><strong className={MAIN}>{m.service}</strong><small className={SUB}>{m.device}</small></div>
                            <div className={`${AREA.prog} flex items-center gap-3`}>
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-surface-2)]">
                                    <div className="st-grow h-full rounded-full bg-[linear-gradient(90deg,#fb0d0d,#f97316)]" style={{ width: `${m.progress}%`, animationDelay: `${i * 70 + 500}ms` }} />
                                </div>
                                <span className="w-10 shrink-0 text-right text-xs font-bold text-[var(--text-secondary)]">{m.progress}%</span>
                            </div>
                            <div className={AREA.date}><strong className={`${MAIN} text-[0.85rem]`}>{m.date}</strong></div>
                            <div className={AREA.status}><i className={STATUS[m.status] || STATUS['In progress']}>{m.status}</i></div>
                        </div>
                    ))}
                </div>

                {/* Pagination Footer */}
                <Pagination
                    currentPage={safePage}
                    totalPages={totalPages}
                    totalItems={rows.length}
                    pageSize={PAGE_SIZE}
                    itemName="movements"
                    onPageChange={(p) => setPage(p)}
                />
            </div>
        </section>
    );
}

/* ------------------------------------------------------------------ page */
export default function StatisticsPage() {
    const [bookings, setBookings] = useState([]);

    useEffect(() => {
        let isMounted = true;
        const loadData = async () => {
            try {
                const res = await fetch('http://localhost:3000/bookings', { cache: 'no-store' });
                if (res.ok) {
                    const data = await res.json();
                    if (isMounted && Array.isArray(data)) {
                        setBookings(data);
                    }
                }
            } catch (err) {
                console.error('Failed to load statistics bookings:', err);
            }
        };

        loadData();
        window.addEventListener('focus', loadData);
        const interval = setInterval(loadData, 10000);
        return () => {
            isMounted = false;
            window.removeEventListener('focus', loadData);
            clearInterval(interval);
        };
    }, []);

    const funnelData = useMemo(() => computeFunnelFromBookings(bookings), [bookings]);
    const movements = useMemo(() => {
        if (!bookings.length) return MOVEMENTS;
        return bookings.map(formatMovement);
    }, [bookings]);
    const scoreData = useMemo(() => computeScoreFromBookings(bookings), [bookings]);

    const d = (n) => ({ '--d': `${n * 70}ms` });
    return (
        <div className="um-layout">
            <Sidebar active="statistics" />
            <MobileTopBar logo='youtube.png' title='tv-repair' />

            <main className="um-main">
                <div className="um-container as-page">

                    {/* header */}
                    <header className="um-card as-header as-in" style={d(1)}>
                        <span className="as-header-icon"><Icon size={30}>{ICONS.chart}</Icon></span>
                        <div className="as-header-text">
                            <h1>Statistics</h1>
                            <p>Bookings, mechanics and customer activity across the platform</p>
                        </div>
                        {/* top bar */}
                        <ThemeSwitcher />
                        <div className="as-top as-in" style={d(0)}>
                            <div className="as-top-right">
                                <div className="as-user">
                                    <span className="as-avatar">AD</span>
                                </div>
                            </div>
                        </div>
                    </header>

                    {/* funnel chart + gauge */}
                    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] items-stretch gap-5">
                        <FunnelChart funnelData={funnelData} />
                        <Gauge score={scoreData.score} delta={scoreData.delta} />
                    </div>

                    <Movements movements={movements} />
                </div>
            </main>

        </div>
    );
}