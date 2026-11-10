'use client';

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
const uniq = (key) => [...new Set(LEADS.map((l) => l[key]))].sort();
const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();

const AVATAR_TONES = ['#6366f1', '#06b6d4', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];

export default function AdminLeadsPage() {
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('');
  const [area, setArea] = useState('');
  const [service, setService] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LEADS.filter((l) =>
      (!brand || l.brand === brand) && (!area || l.area === area) && (!service || l.service === service) &&
      (!q || l.fullName.toLowerCase().includes(q) || l.mobile.includes(q) || l.issue.toLowerCase().includes(q)));
  }, [query, brand, area, service]);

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
              ['Total customers', LEADS.length, 'All submitted leads'],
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
                    <tr><td colSpan={7} className="px-4 py-14 text-center text-sm text-[color:var(--text-muted)]">No leads match your filters.</td></tr>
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