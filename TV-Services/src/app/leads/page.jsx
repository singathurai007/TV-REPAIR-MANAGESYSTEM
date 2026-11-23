'use client';
// Mechanic portal: Customer Leads page.
// Put in: app/mechanic-leads/page.jsx
// Styles: `ld-*` classes (+ shared um-* / sb-* / mtb-* / bn-*) in app/globals.css.
// All leads below are demo data: replace DEMO_LEADS / the useEffect with your API call.
import React, { useEffect, useMemo, useState } from 'react';
import ThemeSwitcher from '@/component/theme-toggle';
import MechanicSidebar from '@/component/Sidebar';
import MobileTopBar from '@/component/MobileTopBar';


const TV_LOGO = '/logo.png';
const APP_TITLE = 'TV Repair';
const MECHANIC = { name: 'Arun Kumar', role: 'Mechanic' };

const DEMO_LEADS = [
  { id: 'L-1001', name: 'Rahul Kumar', phone: '+91 98765 43210', area: 'Gandhipuram', city: 'Coimbatore', tv: 'LED TV', service: 'LED TV Repair', issue: 'No Display', date: 'Nov 15, 2026', slot: '6:00 PM – 8:00 PM', status: 'New', message: 'My LED TV is not showing display. Please help!', notes: 'TV suddenly stopped showing display. Need quick service.' },
  { id: 'L-1002', name: 'Suresh Babu', phone: '+91 94444 55667', area: 'Peelamedu', city: 'Coimbatore', tv: 'Smart TV', service: 'Smart TV Repair', issue: 'Sound Problem', date: 'Nov 16, 2026', slot: '5:00 PM – 7:00 PM', status: 'Pending', message: 'No sound from the speakers.', notes: 'Sound stops after a few minutes.' },
  { id: 'L-1003', name: 'Divya Ramesh', phone: '+91 90433 22111', area: 'RS Puram', city: 'Coimbatore', tv: 'LCD TV', service: 'LCD TV Repair', issue: 'Display Issues', date: 'Nov 17, 2026', slot: '10:00 AM – 12:00 PM', status: 'In Progress', message: 'Lines on the screen.', notes: 'Vertical lines appeared after a power cut.' },
  { id: 'L-1004', name: 'Karthik V', phone: '+91 98877 66554', area: 'Singanallur', city: 'Coimbatore', tv: 'LED TV', service: 'LED TV Repair', issue: 'Power Issue', date: 'Nov 18, 2026', slot: '2:00 PM – 4:00 PM', status: 'Viewed', message: 'TV does not switch on.', notes: 'Red light blinks but TV does not start.' },
  { id: 'L-1005', name: 'Meena Lakshmi', phone: '+91 99620 11882', area: 'Saibaba Colony', city: 'Coimbatore', tv: 'Smart TV', service: 'Smart TV Repair', issue: 'Software / Firmware', date: 'Nov 18, 2026', slot: '11:00 AM – 1:00 PM', status: 'New', message: 'Apps keep crashing on my smart TV.', notes: 'Needs a firmware update or reset.' },
  { id: 'L-1006', name: 'Vignesh S', phone: '+91 97890 33445', area: 'Race Course', city: 'Coimbatore', tv: 'LED TV', service: 'Wall-mount Installation', issue: 'Wall mount', date: 'Nov 19, 2026', slot: '9:00 AM – 11:00 AM', status: 'Pending', message: 'Need wall mounting for a 55 inch TV.', notes: 'Bracket already purchased.' },
  { id: 'L-1007', name: 'Anitha Raj', phone: '+91 98430 77889', area: 'Vadavalli', city: 'Coimbatore', tv: 'LCD TV', service: 'LCD TV Repair', issue: 'Backlight', date: 'Nov 19, 2026', slot: '4:00 PM – 6:00 PM', status: 'Converted', message: 'Screen is very dim.', notes: 'Backlight strip replacement agreed.' },
  { id: 'L-1008', name: 'Mohammed Ali', phone: '+91 90950 12345', area: 'Ukkadam', city: 'Coimbatore', tv: 'Smart TV', service: 'Smart TV Repair', issue: 'HDMI Issue', date: 'Nov 20, 2026', slot: '12:00 PM – 2:00 PM', status: 'Viewed', message: 'HDMI ports not detecting devices.', notes: 'All three ports fail.' },
  { id: 'L-1009', name: 'Priya Sharma', phone: '+91 98945 67012', area: 'Gandhipuram', city: 'Coimbatore', tv: 'LED TV', service: 'LED TV Repair', issue: 'Screen Replacement', date: 'Nov 20, 2026', slot: '3:00 PM – 5:00 PM', status: 'New', message: 'Cracked screen, need replacement quote.', notes: 'Child hit the TV with a toy.' },
  { id: 'L-1010', name: 'Naveen Prakash', phone: '+91 94430 90011', area: 'Peelamedu', city: 'Coimbatore', tv: 'LED TV', service: 'LED TV Repair', issue: 'Power Board', date: 'Nov 21, 2026', slot: '10:00 AM – 12:00 PM', status: 'Pending', message: 'TV switches off by itself.', notes: 'Happens after 10 minutes of use.' },
  { id: 'L-1011', name: 'Lavanya K', phone: '+91 97910 44556', area: 'RS Puram', city: 'Coimbatore', tv: 'Smart TV', service: 'Smart TV Repair', issue: 'Sound Problem', date: 'Nov 22, 2026', slot: '6:00 PM – 8:00 PM', status: 'Converted', message: 'Distorted sound.', notes: 'Speaker replacement done last visit.' },
  { id: 'L-1012', name: 'Sathish Kumar', phone: '+91 99944 21098', area: 'Singanallur', city: 'Coimbatore', tv: 'LCD TV', service: 'LCD TV Repair', issue: 'No Display', date: 'Nov 23, 2026', slot: '1:00 PM – 3:00 PM', status: 'Pending', message: 'Sound works but there is no picture.', notes: 'Torch test shows faint image.' },
];
// const demo=DEMO_LEADS.map((item)=>(item.name,item.phone))
// console.log(demo);

const STATUS_TONE = { New: 'red', Pending: 'amber', 'In Progress': 'blue', Viewed: 'green', Converted: 'violet' };
const STATUS_LABEL = { New: 'New Lead' };

/* ---- tiny helpers ---- */
const Icon = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

const ICONS = {
  search: <><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></>,
  phone: <><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" /></>,
  pin: <><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></>,
  tv: <><rect x="2" y="7" width="20" height="13" rx="2" /><polyline points="17 2 12 7 7 2" /></>,
  calendar: <><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></>,
  clock: <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>,
  eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
  chevDown: <polyline points="6 9 12 15 18 9" />,
  chevUp: <polyline points="18 15 12 9 6 15" />,
  chevLeft: <polyline points="15 18 9 12 15 6" />,
  chevRight: <polyline points="9 18 15 12 9 6" />,
  refresh: <><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></>,
  users: <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
  user: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>,
  bolt: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
  check: <><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></>,
  info: <><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></>,
  wrench: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />,
  note: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></>,
};

const TONES = ['#6366f1', '#06b6d4', '#ec4899', '#f59e0b', '#10b981', '#ef4444'];
const initials = (name) => name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase();

function Avatar({ name, id, size = 'h-11 w-11' }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full text-sm font-bold text-white`} style={{ background: TONES[(parseInt(String(id).replace(/\D/g, ''), 10) || 0) % TONES.length] }}>
      {initials(name)}
    </span>
  );
}

export default function MechanicLeadsPage() {
  const [leads, setLeads] = useState(DEMO_LEADS);
  const [refreshing, setRefreshing] = useState(false);

  const [query, setQuery] = useState('');
  const [globalQuery, setGlobalQuery] = useState('');
  const [area, setArea] = useState('All');
  const [service, setService] = useState('All');
  const [status, setStatus] = useState('All');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(() => new Set(['L-1001'])); // expanded rows

  // Load real leads from Prisma database (deduplicating repeat entries by phone number)
  const loadLeads = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('http://localhost:3000/bookings').catch(() => null);
      if (res && res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data?.leads || []);
        if (list.length > 0) {
          const seen = new Set();
          const unique = [];
          for (const item of list) {
            const cleanPhone = (item.mobile || item.phone || '').replace(/\D/g, '');
            const key = cleanPhone || `id-${item.id}`;
            if (!seen.has(key)) {
              seen.add(key);
              unique.push({
                id: `L-${1000 + item.id}`,
                name: item.name || item.fullName || 'Customer',
                phone: item.mobile || item.phone || '',
                area: item.area || 'Coimbatore',
                city: 'Coimbatore',
                tv: item.brand || 'LED TV',
                service: item.service || item.serviceType || 'TV Repair',
                issue: item.issue || 'No Display',
                date: item.prefDate || 'Today',
                slot: item.prefTime || '10:00 AM',
                status: item.status || 'New',
                message: item.issue || 'Inquiry received for TV repair.',
                notes: item.issue || '',
              });
            }
          }
          if (unique.length > 0) {
            setLeads(unique);
          }
        }
      }
    } catch (err) {
      console.error('Error fetching leads from Prisma database:', err);
    } finally {
      setRefreshing(false);
    }
  };
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const res = await fetch('http://localhost:3000/bookings').catch(() => null);
        if (res && res.ok && isMounted) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : (data?.leads || []);
          if (list.length > 0) {
            const seen = new Set();
            const unique = [];
            for (const item of list) {
              const cleanPhone = (item.mobile || item.phone || '').replace(/\D/g, '');
              const key = cleanPhone || `id-${item.id}`;
              if (!seen.has(key)) {
                seen.add(key);
                unique.push({
                  id: `L-${1000 + item.id}`,
                  name: item.name || item.fullName || 'Customer',
                  phone: item.mobile || item.phone || '',
                  area: item.area || 'Coimbatore',
                  city: 'Coimbatore',
                  tv: item.brand || 'LED TV',
                  service: item.service || item.serviceType || 'TV Repair',
                  issue: item.issue || 'No Display',
                  date: item.prefDate || 'Today',
                  slot: item.prefTime || '10:00 AM',
                  status: item.status || 'New',
                  message: item.issue || 'Inquiry received for TV repair.',
                  notes: item.issue || '',
                });
              }
            }
            if (unique.length > 0 && isMounted) {
              setLeads(unique);
            }
          }
        }
      } catch (err) {
        console.error('Error fetching leads:', err);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const areas = useMemo(() => ['All', ...Array.from(new Set(leads.map((l) => l.area)))], [leads]);
  const services = useMemo(() => ['All', ...Array.from(new Set(leads.map((l) => l.service)))], [leads]);

  const stats = useMemo(() => ({
    total: leads.length,
    fresh: leads.filter((l) => l.status === 'New').length,
    viewed: leads.filter((l) => l.status === 'Viewed').length,
    converted: leads.filter((l) => l.status === 'Converted').length,
    pending: leads.filter((l) => l.status === 'Pending').length,
  }), [leads]);

  const filtered = useMemo(() => {
    const q = `${query} ${globalQuery}`.trim().toLowerCase();
    return leads.filter((l) => {
      const hit = !q || q.split(/\s+/).every((w) =>
        l.name.toLowerCase().includes(w) || l.area.toLowerCase().includes(w) || l.phone.replace(/\s/g, '').includes(w));
      return hit
        && (area === 'All' || l.area === area)
        && (service === 'All' || l.service === service)
        && (status === 'All' || l.status === status);
    });
  }, [leads, query, globalQuery, area, service, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const visible = filtered.slice(startIdx, startIdx + pageSize);

  const toggle = (id) => setOpen((prev) => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  // Opening a lead marks a "New" lead as "Viewed"
  const markViewed = (id) => setLeads((prev) => prev.map((l) => (l.id === id && l.status === 'New' ? { ...l, status: 'Viewed' } : l)));

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1);

  const STAT_CARDS = [
    { label: 'Total Leads', value: stats.total, tone: 'red', icon: ICONS.user },
    { label: 'New Leads', value: stats.fresh, tone: 'blue', icon: ICONS.bolt, dot: stats.fresh > 0 },
    { label: 'Viewed Leads', value: stats.viewed, tone: 'green', icon: ICONS.eye },
    { label: 'Converted Bookings', value: stats.converted, tone: 'violet', icon: ICONS.check },
    { label: 'Pending Leads', value: stats.pending, tone: 'amber', icon: ICONS.clock },
  ];

  return (
    <div className="um-layout">

      <MechanicSidebar />
      {/* mobile only: [burger] [logo + title] [theme toggle] */}
      <MobileTopBar logo="/logo.png" title="TV Repair" />

      <main className="um-main">
        <div className="um-container">

          {/* ---------- top bar: search / bell / profile ---------- */}
          {/* <div className="ld-top"> */}
          {/* <label className="ld-search">
              <Icon>{ICONS.search}</Icon>
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => { setGlobalQuery(e.target.value); setPage(1); }}
                placeholder="Search leads by name, location..."
                aria-label="Search leads"
              />
            </label> */}
          {/* <div className="ld-top-right">
              <button type="button" className="ld-bell" aria-label={`${stats.fresh} new notifications`}>
                <Icon size={22}>{ICONS.bell}</Icon>
                {stats.fresh > 0 && <span>{stats.fresh}</span>}
              </button>
              <div className="ld-user">
                <span className="ld-avatar ld-avatar-sm">{initials(MECHANIC.name)}</span>
                <div>
                  <strong>{MECHANIC.name}</strong>
                  <small>{MECHANIC.role}</small>
                </div>
                <Icon size={16}>{ICONS.chevDown}</Icon>
              </div>
              <ThemeSwitcher />
            </div> */}
          {/* </div> */}

          {/* ---------- banner ---------- */}
          <section className="ld-banner">
            <span className="ld-banner-icon">
              <Icon size={34}>{ICONS.users}</Icon>
            </span>

            <div className="ld-title">
              <h1>Customer Leads</h1>
              <p>Find and respond to customer repair requests in your service area.</p>
            </div>

            <div className="ld-top-right">
              <div className="ld-user">
                <span className="ld-avatar ld-avatar-sm">
                  {initials(MECHANIC.name)}
                </span>

                <div className="ld-user-info">
                  <strong>{MECHANIC.name}</strong>
                  <small>{MECHANIC.role}</small>
                </div>

                <Icon size={16}>{ICONS.chevDown}</Icon>
              </div>

              <ThemeSwitcher />
            </div>
          </section>

          {/* ---------- stats ---------- */}
          <section className="ld-stats" aria-label="Lead summary">
            {STAT_CARDS.map((s) => (
              <div key={s.label} className="ld-stat" data-tone={s.tone}>
                <span className="ld-stat-icon"><Icon size={22}>{s.icon}</Icon></span>
                <div>
                  <p>{s.label}{s.dot && <i className="ld-dot" />}</p>
                  <strong>{s.value}</strong>
                </div>
              </div>
            ))}
          </section>

          {/* ---------- filters ---------- */}
          <section className="ld-filters">
            <label className="ld-filter-search">
              <Icon>{ICONS.search}</Icon>
              <input
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search by customer name or location..."
                aria-label="Search by customer name or location"
              />
            </label>
            <select className="ld-select" value={area} onChange={(e) => { setArea(e.target.value); setPage(1); }} aria-label="Area">
              {areas.map((a) => <option key={a} value={a}>{a === 'All' ? 'All Areas' : a}</option>)}
            </select>
            <select className="ld-select" value={service} onChange={(e) => { setService(e.target.value); setPage(1); }} aria-label="Service">
              {services.map((s) => <option key={s} value={s}>{s === 'All' ? 'All Services' : s}</option>)}
            </select>
            <select className="ld-select" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Status">
              {['All', 'New', 'Pending', 'In Progress', 'Viewed', 'Converted'].map((s) => (
                <option key={s} value={s}>{s === 'All' ? 'All Status' : s}</option>
              ))}
            </select>
            <button type="button" className="ld-refresh" onClick={loadLeads} data-busy={refreshing}>
              <Icon>{ICONS.refresh}</Icon> Refresh
            </button>
          </section>

          {/* ---------- leads list ---------- */}
          {visible.length === 0 ? (
            <div className="um-card ld-empty">
              <p>No leads match your filters.</p>
              <button type="button" className="um-btn-primary"
                onClick={() => { setQuery(''); setGlobalQuery(''); setArea('All'); setService('All'); setStatus('All'); setPage(1); }}>
                Clear filters
              </button>
            </div>
          ) : (
            <ul className="ld-list">
              {visible.map((l, i) => {
                const isOpen = open.has(l.id);
                const isNew = l.status === 'New';
                return (
                  <li key={l.id} className="ld-card" data-new={isNew} data-open={isOpen} style={{ animationDelay: `${i * 40}ms` }}>
                    <div className="ld-row">
                      <div className="ld-cust" >
                        <Avatar name={l.name} id={l.id} />
                        <div>
                          <strong>{l.name}</strong>
                          <span><Icon size={13}>{ICONS.phone}</Icon>{l.phone}</span>
                          <span><Icon size={13}>{ICONS.pin}</Icon>{l.area}</span>
                        </div>
                      </div>


                      {/* service */}
                      <div className="ld-svc">
                        <span><Icon size={15}>{ICONS.tv}</Icon><b>{l.tv}</b></span>
                        <span className={isNew ? 'ld-issue' : ''}>
                          {isNew && <Icon size={14}>{ICONS.info}</Icon>}{l.issue}
                        </span>
                      </div>

                      {/* schedule */}
                      <div className="ld-when">
                        <span><Icon size={15}>{ICONS.calendar}</Icon>{l.date}</span>
                        <span><Icon size={15}>{ICONS.clock}</Icon>{l.slot}</span>
                      </div>

                      {/* status + message */}
                      <div className="ld-state">
                        <span className="ld-pill" data-tone={STATUS_TONE[l.status]}>{STATUS_LABEL[l.status] || l.status}</span>
                        {isNew && <p>{l.message}</p>}
                      </div>

                      {/* actions */}
                      <div className="ld-actions">
                        <a href={`tel:${l.phone.replace(/\s/g, '')}`} className="ld-btn" data-primary={isNew}
                          onClick={() => markViewed(l.id)}>
                          <Icon size={16}>{ICONS.phone}</Icon>{isNew ? 'Contact Customer' : 'Contact'}
                        </a>
                        <button type="button" className="ld-btn" aria-expanded={isOpen}
                          onClick={() => { toggle(l.id); markViewed(l.id); }}>
                          <Icon size={16}>{ICONS.eye}</Icon>{isNew ? 'View Details' : 'View'}
                        </button>
                        <button type="button" className="ld-chev" aria-label={isOpen ? 'Collapse' : 'Expand'}
                          onClick={() => toggle(l.id)}>
                          <Icon>{isOpen ? ICONS.chevUp : ICONS.chevDown}</Icon>
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="ld-details">
                        <div>
                          <h3><Icon size={16}>{ICONS.info}</Icon>Customer Details</h3>
                          <dl>
                            <dt>Name</dt><dd>{l.name}</dd>
                            <dt>Phone</dt><dd>{l.phone}</dd>
                            <dt>Location</dt><dd>{l.area}, {l.city}</dd>
                          </dl>
                        </div>
                        <div>
                          <h3><Icon size={16}>{ICONS.wrench}</Icon>Service Details</h3>
                          <dl>
                            <dt>Service</dt><dd>{l.service}</dd>
                            <dt>Issue</dt><dd>{l.issue}</dd>
                            <dt>Preferred Date</dt><dd>{l.date} ({l.slot.replace(' PM', '').replace(' AM', '')} {l.slot.includes('PM') ? 'PM' : 'AM'})</dd>
                          </dl>
                        </div>
                        <div>
                          <h3><Icon size={16}>{ICONS.note}</Icon>Additional Notes</h3>
                          <p>{l.notes}</p>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {/* ---------- footer: count + pagination ---------- */}
          <footer className="ld-foot">
            <p>
              Showing {filtered.length === 0 ? 0 : startIdx + 1} – {Math.min(startIdx + pageSize, filtered.length)} of {filtered.length} leads
            </p>
            <nav className="ld-pager" aria-label="Leads pagination">
              <button type="button" onClick={() => setPage(Math.max(1, safePage - 1))} disabled={safePage === 1} aria-label="Previous page">
                <Icon>{ICONS.chevLeft}</Icon>
              </button>
              {pageNumbers.map((n) => (
                <button key={n} type="button" data-active={n === safePage} aria-current={n === safePage ? 'page' : undefined}
                  onClick={() => setPage(n)}>{n}</button>
              ))}
              <button type="button" onClick={() => setPage(Math.min(totalPages, safePage + 1))} disabled={safePage >= totalPages} aria-label="Next page">
                <Icon>{ICONS.chevRight}</Icon>
              </button>
              <select className="ld-select ld-size" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }} aria-label="Rows per page">
                {[5, 10, 20].map((n) => <option key={n} value={n}>{n} / page</option>)}
              </select>
            </nav>
          </footer>

        </div>
      </main>
    </div>
  );
}