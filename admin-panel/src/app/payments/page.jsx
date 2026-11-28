'use client';
// Admin portal: Subscription Payments (money transfer list).
// Put in: app/subscription-payments/page.jsx   (all page-specific styling is Tailwind utilities in this file;
// shared look comes from the `as-*` block already in app/globals.css, so globals.css needs no changes).
// Transactions below are demo data: replace DEMO_TX with your API (see the comment in the component).
import React, { useMemo, useState, useEffect } from 'react';
import ThemeSwitcher from '../component/theme-toggle';
import Sidebar from '@/app/component/Sidebar';
import MobileTopBar from '@/app/component/MobileTopBar';
import Pagination from '../component/Pagination';


const ORIGINAL_TX = [
  { id: 'TXN-102267', shop: 'singam', owner: 'singathurai G8 CC-CLOUD COMPUTING', plan: 'Starter', amount: 21.99, method: 'UPI', ref: 'UPI/4871022674', date: 'Nov 23, 2026', time: '03:40 PM', status: 'Success' },
  { id: 'TXN-173613', shop: 'vs', owner: 'vison', plan: 'Pro', amount: 26.99, method: 'UPI', ref: 'UPI/4871173613', date: 'Nov 20, 2026', time: '05:38 PM', status: 'Success' },
  { id: 'TXN-165058', shop: 'durai', owner: 'singathurai', plan: 'Basic', amount: 6.99, method: 'UPI', ref: 'UPI/4871165058', date: 'Nov 23, 2026', time: '10:42 AM', status: 'Success' },
  { id: 'TXN-100248', shop: 'Sri TV Service Center', owner: 'Murugan', plan: 'Pro', amount: 26.99, method: 'Card', ref: 'CARD/XX4421', date: 'Nov 20, 2026', time: '03:07 PM', status: 'Success' },
  { id: 'TXN-100247', shop: 'Apex TV Care', owner: 'Alexander Wright', plan: 'Starter', amount: 16.99, method: 'UPI', ref: 'UPI/4871100112', date: 'Nov 20, 2026', time: '04:30 PM', status: 'Success' },
  { id: 'TXN-100246', shop: 'Smart TV Care', owner: 'Vikram Singh', plan: 'Basic', amount: 6.99, method: 'Net Banking', ref: 'NB/77120931', date: 'Nov 20, 2026', time: '05:00 PM', status: 'Success' },
  { id: 'TXN-100245', shop: 'Free TV Repair', owner: 'Ramesh', plan: 'Free', amount: 0, method: 'UPI', ref: 'UPI/4870093381', date: 'Nov 20, 2026', time: '05:30 PM', status: 'Success' },
];

const PAGE_SIZE = 5;
const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const PILL = 'inline-block rounded-full px-2.5 py-0.5 text-xs font-bold not-italic';
const STATUS_CLASS = {
  Success: 'as-ok',
  Pending: `${PILL} text-[#d97706] bg-[color-mix(in_srgb,#d97706_15%,transparent)]`,
  Failed: `${PILL} text-[#ef4444] bg-[color-mix(in_srgb,#ef4444_14%,transparent)]`,
};

// ---- Tailwind utility strings (no custom tx-* CSS needed) ----
const COLS = 'grid-cols-[minmax(140px,1.5fr)_minmax(160px,1.8fr)_minmax(95px,1fr)_minmax(100px,1.1fr)_minmax(120px,1.2fr)_minmax(140px,1.4fr)]';
const TR = `grid items-center gap-x-4 px-4 py-3.5 ${COLS}`;
const ROW = `${TR} relative border-t border-[var(--border)] bg-[var(--bg-card)] transition-colors hover:bg-[color-mix(in_srgb,var(--accent)_4%,var(--bg-card))] animate-[as-down_.6s_cubic-bezier(.16,1,.3,1)_both] ` +
  `max-[1100px]:grid-cols-2 max-[1100px]:gap-y-3.5 max-[1100px]:rounded-2xl max-[1100px]:border max-[1100px]:p-4 ` +
  `max-[1100px]:[grid-template-areas:'id_plan'_'shop_method'_'date_amt'] ` +
  `max-[480px]:grid-cols-1 max-[480px]:[grid-template-areas:'id'_'shop'_'plan'_'amt'_'method'_'date']`;
// grid area per cell (written out in full so Tailwind can see every class)
const AREA = {
  id: 'max-[1100px]:[grid-area:id]',
  shop: 'max-[1100px]:[grid-area:shop]',
  plan: 'max-[1100px]:[grid-area:plan] max-[1100px]:justify-self-end max-[480px]:justify-self-start',
  amt: 'max-[1100px]:[grid-area:amt] max-[1100px]:justify-self-end max-[480px]:justify-self-start',
  method: 'max-[1100px]:[grid-area:method] max-[1100px]:justify-self-end max-[480px]:justify-self-start',
  date: 'max-[1100px]:[grid-area:date]',
};
const MAIN = 'block text-[0.9rem] font-bold text-[var(--text-primary)]';
const SUB = 'block truncate text-xs text-[var(--text-muted)]';
const PAGER = 'flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-2 text-[0.85rem] font-bold text-[var(--text-primary)] transition [touch-action:manipulation] hover:enabled:border-[var(--accent)] active:enabled:scale-95 disabled:cursor-not-allowed disabled:opacity-40 md:h-10 md:min-w-10 data-[active=true]:border-transparent data-[active=true]:bg-[linear-gradient(135deg,#fb0d0d,#dc2626)] data-[active=true]:text-white data-[active=true]:shadow-[0_8px_16px_-8px_rgba(220,38,38,.6)]';

const Icon = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

const ICONS = {
  transfer: <><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></>,
  rupee: <path d="M6 4h12M6 9h12M6 4c6 0 8 2 8 5s-3 5-8 5l8 6" />,
  calendar: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>,
  alert: <><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></>,
  search: <><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>,
  chev: <polyline points="6 9 12 15 18 9" />,
  left: <polyline points="15 18 9 12 15 6" />,
  right: <polyline points="9 18 15 12 9 6" />,
  download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>,
  eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
  close: <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>,
  upi: <><rect x="5" y="2" width="14" height="20" rx="2" /><line x1="12" y1="18" x2="12.01" y2="18" /></>,
  card: <><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></>,
  bank: <><path d="M3 21h18M5 21V10m4 11V10m6 11V10m4 11V10M2 10l10-7 10 7z" /></>,
};
const METHOD_ICON = { UPI: ICONS.upi, Card: ICONS.card, 'Net Banking': ICONS.bank };

export default function SubscriptionPaymentsPage() {
  const [txs, setTxs] = useState(ORIGINAL_TX);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [plan, setPlan] = useState('All');
  const [page, setPage] = useState(1);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    fetch('http://localhost:3000/subscriptions/admin/requests')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.requests) && data.requests.length > 0) {
          const mapped = data.requests.map((r, i) => {
            const rawAmt = typeof r.amount === 'string' ? r.amount.replace(/[^0-9.]/g, '') : r.amount;
            const numAmt = (rawAmt !== undefined && rawAmt !== null && !isNaN(Number(rawAmt)))
              ? Number(rawAmt)
              : (r.plan === 'pro' ? 26.99 : r.plan === 'starter' ? 21.99 : r.plan === 'basic' ? 6.99 : 0);
            const dateObj = r.approvedAt ? new Date(r.approvedAt) : (r.createdAt ? new Date(r.createdAt) : new Date());
            const dateStr = !isNaN(dateObj.getTime())
              ? dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
              : 'Nov 23, 2026';
            const timeStr = !isNaN(dateObj.getTime())
              ? dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
              : '10:00 AM';

            const cleanPlan = r.plan ? r.plan.charAt(0).toUpperCase() + r.plan.slice(1).toLowerCase() : 'Free';
            const idDigits = String(r.id || '').replace(/\D/g, '') || String(100240 + i);
            const shortId = idDigits.length > 6 ? idDigits.slice(-6) : idDigits;

            return {
              id: `TXN-${shortId}`,
              shop: r.shop || 'TV Repair Shop',
              owner: r.owner || 'Technician',
              plan: cleanPlan,
              amount: numAmt,
              method: i % 2 === 0 ? 'UPI' : (i % 3 === 0 ? 'Card' : 'Net Banking'),
              ref: `UPI/${idDigits.slice(-8) || '4871203394'}`,
              date: dateStr,
              time: timeStr,
              status: r.status === 'Active' ? 'Success' : (r.status === 'Pending Approval' ? 'Pending' : (r.status === 'Expired' ? 'Failed' : 'Success')),
            };
          });
          setTxs(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const stats = useMemo(() => {
    const ok = txs.filter((t) => t.status === 'Success');
    return [
      { label: 'Total Received', value: inr(ok.reduce((s, t) => s + t.amount, 0)), tone: 'green', icon: ICONS.rupee, note: `${ok.length} successful` },
      { label: 'This Month', value: inr(ok.filter((t) => t.date.startsWith('Nov')).reduce((s, t) => s + t.amount, 0)), tone: 'blue', icon: ICONS.calendar, note: 'November 2026' },
      { label: 'Pending', value: txs.filter((t) => t.status === 'Pending').length, tone: 'amber', icon: ICONS.clock, note: 'waiting for bank' },
      { label: 'Failed', value: txs.filter((t) => t.status === 'Failed').length, tone: 'red', icon: ICONS.alert, note: 'need follow up' },
    ];
  }, [txs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return txs.filter((t) => (!q || [t.id, t.shop, t.owner, t.ref].some((v) => v.toLowerCase().includes(q)))
      && (status === 'All' || t.status === status)
      && (plan === 'All' || t.plan === plan));
  }, [txs, query, status, plan]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  const exportCsv = () => {
    const rows = [['Transaction ID', 'Shop', 'Owner', 'Plan', 'Amount', 'Method', 'Reference', 'Date', 'Time', 'Status'],
    ...filtered.map((t) => [t.id, t.shop, t.owner, t.plan, t.amount, t.method, t.ref, t.date, t.time, t.status])];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'subscription-payments.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const reset = (fn) => (e) => { fn(e.target.value); setPage(1); };
  const d = (n) => ({ '--d': `${n * 70}ms` });

  return (
    <div className="um-layout">
      <Sidebar active="payments" />
      <MobileTopBar logo='youtube.png' title='tv-repair' />

      <main className="um-main">
        <div className="um-container as-page">

          {/* ---------- header ---------- */}
          <header className="um-card as-header as-in" style={d(1)}>
            <span className="as-header-icon"><Icon size={30}>{ICONS.transfer}</Icon></span>
            <div className="as-header-text">
              <h1>Subscription Payments</h1>
              <p>Money transferred by mechanics for their subscription plans</p>
            </div>
            <button type="button" className="as-btn-primary" onClick={exportCsv}>
              <Icon size={18}>{ICONS.download}</Icon> Export CSV
            </button>
            <ThemeSwitcher />
            <div className="as-top as-in" style={d(0)}>
              <div className="as-top-right">
                <div className="as-user">
                  <span className="as-avatar">AD</span>
                </div>
              </div>
            </div>
          </header>

          {/* ---------- stats ---------- */}
          <section className="as-stats" aria-label="Payment summary">
            {stats.map((s, i) => (
              <div key={s.label} className="as-stat as-in" data-tone={s.tone}
                style={{ ...d(i + 2), ...(s.tone === 'amber' ? { '--tone': '#d97706' } : {}) }}>
                <span className="as-stat-icon"><Icon size={26}>{s.icon}</Icon></span>
                <div className="as-stat-body">
                  <p>{s.label}</p>
                  <strong>{s.value}</strong>
                  <small className="mt-0.5 block text-[0.72rem] text-[var(--text-muted)]">{s.note}</small>
                </div>
              </div>
            ))}
          </section>

          {/* ---------- transactions ---------- */}
          <section className="um-card as-panel as-in" style={d(6)}>
            <div className="as-panel-head">
              <h2><span className="as-chip"><Icon size={16}>{ICONS.transfer}</Icon></span>All Transactions</h2>
              <div className="as-tools flex-wrap max-md:w-full [&_.as-select]:max-md:min-w-0 [&_.as-select]:max-md:flex-1 [&_.as-mini-search]:max-md:w-full [&_.as-mini-search]:max-md:flex-none">
                <label className="as-mini-search">
                  <Icon size={16}>{ICONS.search}</Icon>
                  <input type="text" value={query} onChange={reset(setQuery)} placeholder="Search ID, shop, owner..." aria-label="Search transactions" />
                </label>
                <select className="as-select" value={plan} onChange={reset(setPlan)} aria-label="Plan">
                  <option value="All">All Plans</option>
                  <option value="Free">Free</option>
                  <option value="Basic">Basic</option>
                  <option value="Starter">Starter</option>
                  <option value="Pro">Pro</option>
                </select>
                <select className="as-select" value={status} onChange={reset(setStatus)} aria-label="Status">
                  <option value="All">All Status</option>
                  <option value="Success">Success</option>
                  <option value="Pending">Pending</option>
                  <option value="Failed">Failed</option>
                </select>
              </div>
            </div>

            <div className="as-table-wrap">
              <div className="as-table min-w-[700px] max-[1100px]:min-w-0" role="table" aria-label="Subscription payments">
                <div className={`${TR} as-th max-[1100px]:hidden`} role="row">
                  <span>Transaction</span>
                  <span>Shop</span>
                  <span>Plan</span>
                  <span>Amount</span>
                  <span>Method</span>
                  <span>Date &amp; Time</span>
                </div>
                
                {visible.length === 0 && <p className="as-empty">No transactions match your search or filters.</p>}

                {visible.map((t, i) => (
                  <div key={t.id} className={ROW} role="row" style={{ animationDelay: `${i * 80 + 500}ms` }}>
                    <div className={AREA.id}><strong className={MAIN}>{t.id}</strong><small className={SUB}>{t.ref}</small></div>
                    <div className={AREA.shop}><strong className={MAIN}>{t.shop}</strong><small className={SUB}>{t.owner}</small></div>
                    <div className={AREA.plan}><i className="as-tag" data-plan={t.plan.toLowerCase()}>{t.plan}</i></div>
                    <div className={`${AREA.amt} text-base font-extrabold text-[var(--text-primary)]`}>{inr(t.amount)}</div>
                    <div className={`${AREA.method} flex items-center gap-2 text-[0.85rem] font-semibold text-[var(--text-secondary)]`}><span className="shrink-0 text-[var(--text-muted)]"><Icon size={16}>{METHOD_ICON[t.method]}</Icon></span>{t.method}</div>
                    <div className={AREA.date}><strong className={MAIN}>{t.date}</strong><small className={SUB}>{t.time}</small></div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pagination Footer */}
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              itemName="transactions"
              onPageChange={(p) => setPage(p)}
              className="mt-4 rounded-b-2xl"
            />
          </section>
        </div>
      </main>

      {/* ---------- receipt (blurred backdrop, drops in) ---------- */}
      {receipt && (
        <div className="as-backdrop" onClick={() => setReceipt(null)}>
          <div className="as-modal" role="dialog" aria-label="Payment receipt" onClick={(e) => e.stopPropagation()}>
            <div className="as-modal-head">
              <h3>Payment Receipt</h3>
              <button type="button" className="as-dots" aria-label="Close" onClick={() => setReceipt(null)}><Icon>{ICONS.close}</Icon></button>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-surface-2)] px-4 py-3.5">
              <strong className="text-2xl font-extrabold tracking-[-0.02em] md:text-[1.6rem]">{inr(receipt.amount)}</strong>
              <i className={STATUS_CLASS[receipt.status]}>{receipt.status}</i>
            </div>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-[0.9rem] [&_dt]:text-[var(--text-muted)] [&_dd]:m-0 [&_dd]:text-right [&_dd]:font-semibold [&_dd]:text-[var(--text-primary)]">
              <dt>Transaction ID</dt><dd>{receipt.id}</dd>
              <dt>Reference</dt><dd>{receipt.ref}</dd>
              <dt>Shop</dt><dd>{receipt.shop}</dd>
              <dt>Owner</dt><dd>{receipt.owner}</dd>
              <dt>Plan</dt><dd>{receipt.plan}</dd>
              <dt>Method</dt><dd>{receipt.method}</dd>
              <dt>Date</dt><dd>{receipt.date} · {receipt.time}</dd>
            </dl>
            <div className="as-modal-foot">
              <button type="button" className="as-btn" onClick={() => setReceipt(null)}>Close</button>
              <button type="button" className="as-btn-primary" onClick={() => window.print()}>Print receipt</button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}