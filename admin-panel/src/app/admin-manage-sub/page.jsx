'use client';
// Admin portal: Manage Subscription Plans.
// Put in: app/manage-subscription/page.jsx   (styles: the `as-*` block at the bottom of app/globals.css)
// Same shell as your dashboard (Sidebar + MobileTopBar + BottomNav) and the same
// "smooth down-in" load animation as the mechanic subscription page.
// Plans / shops / activity below are demo data: replace with your API (see loadPlans)
import React, { useEffect, useMemo, useState } from 'react';
import ThemeSwitcher from '../component/theme-toggle';
import Sidebar from '@/app/component/Sidebar';
import MobileTopBar from '@/app/component/MobileTopBar';
import { getAdminPlans, createPlan, updatePlan, setPlanActive, removePlan as deletePlanApi } from '@/lib/plans-api';

const DEMO_SHOPS = [
  { id: 1, shop: 'Arun TV Service', owner: 'Arun Prasad', plan: 'pro', status: 'Active', expiry: 'Nov 30, 2026' },
  { id: 2, shop: 'Sri TV Centre', owner: 'Suresh Kumar', plan: 'business', status: 'Active', expiry: 'Dec 15, 2026' },
  { id: 3, shop: 'Smart TV Care', owner: 'Vikram Singh', plan: 'free', status: 'Active', expiry: '-' },
];

const DEMO_ACTIVITY = [
  { id: 1, text: 'Professional Plan purchased by Arun Prasad', time: 'Nov 16, 2026 • 11:20 AM', kind: 'Success' },
  { id: 2, text: 'Business Plan upgraded by Suresh Kumar', time: 'Nov 15, 2026 • 04:35 PM', kind: 'Success' },
  { id: 3, text: 'New plan created: Business Plan', time: 'Nov 14, 2026 • 02:10 PM', kind: 'Info' },
];

const Icon = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

const ICONS = {
  crown: <path d="M2 7l5 5 5-8 5 8 5-5-2 12H4L2 7z" />,
  diamond: <><path d="M6 3h12l4 6-10 13L2 9l4-6z" /><path d="M2 9h20" /></>,
  layers: <><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></>,
  shop: <><path d="M3 9l1-5h16l1 5" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /><path d="M5 12v8h14v-8" /></>,
  rupee: <><path d="M6 4h12M6 9h12M6 4c6 0 8 2 8 5s-3 5-8 5l8 6" /></>,
  card: <><rect x="2" y="5" width="20" height="14" rx="2" /><line x1="2" y1="10" x2="22" y2="10" /></>,
  list: <><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><circle cx="3.5" cy="6" r="1" /><circle cx="3.5" cy="12" r="1" /><circle cx="3.5" cy="18" r="1" /></>,
  search: <><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></>,
  plus: <><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>,
  edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" /></>,
  eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
  dots: <><circle cx="12" cy="5" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="12" cy="19" r="1.4" /></>,
  check: <polyline points="20 6 9 17 4 12" />,
  chev: <polyline points="6 9 12 15 18 9" />,
  arrow: <><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><polyline points="3 3 3 8 8 8" /><polyline points="12 7 12 12 16 14" /></>,
  close: <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>,
  trash: <><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /></>,
};

const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const EMPTY_FORM = { name: '', tagline: '', price: '', leads: '', features: '', active: true };

export default function ManageSubscriptionPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'plan:<id>' | 'status:active' | 'status:inactive'
  const [shopPlan, setShopPlan] = useState('all');
  const [menuId, setMenuId] = useState(null);
  const [modal, setModal] = useState(null); // null | { id: null | planId }
  const [form, setForm] = useState(EMPTY_FORM);

  // plans come from the API (shared with the mechanic subscription page)
  useEffect(() => {
    getAdminPlans().then(setPlans).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  const planName = (id) => plans.find((p) => p.id === id)?.name.replace(' Plan', '') || id;

  const stats = useMemo(() => ([
    { label: 'Total Plans', value: plans.length, tone: 'red', icon: ICONS.crown, glyph: ICONS.layers },
    { label: 'Subscribed Shops', value: DEMO_SHOPS.length * 8, tone: 'blue', icon: ICONS.shop, trend: '+12%' },
    { label: 'Total Revenue', value: '₹12,480', tone: 'green', icon: ICONS.rupee, trend: '+18%' },
    { label: 'Total Payments', value: 32, tone: 'violet', icon: ICONS.card },
  ]), [plans]);

  const visiblePlans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plans.filter((p) => (!q || p.name.toLowerCase().includes(q) || p.tagline.toLowerCase().includes(q))
      && (filter === 'all'
        || (filter.startsWith('plan:') ? p.id === filter.slice(5) : (filter === 'status:active') === p.active)));
  }, [plans, query, filter]);

  const visibleShops = DEMO_SHOPS.filter((s) => shopPlan === 'all' || s.plan === shopPlan);

  const openCreate = () => { setForm(EMPTY_FORM); setModal({ id: null }); };
  const openEdit = (p) => {
    setForm({ name: p.name, tagline: p.tagline, price: String(p.price), leads: p.leads, features: p.features.join(', '), active: p.active });
    setModal({ id: p.id });
    setMenuId(null);
  };

  const savePlan = async (e) => {
    e.preventDefault();
    const data = {
      name: form.name.trim(),
      tagline: form.tagline.trim(),
      price: Number(form.price) || 0,
      leads: form.leads.trim() || '0',
      unit: /^\d+$/.test(form.leads.trim()) ? 'per month' : 'Leads',
      features: form.features.split(',').map((f) => f.trim()).filter(Boolean),
      active: form.active,
    };
    if (!data.name) return;
    try {
      if (modal.id) {
        const saved = await updatePlan(modal.id, data);
        setPlans((prev) => prev.map((p) => (p.id === modal.id ? saved : p)));
      } else {
        const saved = await createPlan(data);
        setPlans((prev) => [...prev, saved]);
      }
      setModal(null);
    } catch (err) { alert(err.message); }
  };

  const toggleActive = async (id) => {
    const plan = plans.find((p) => p.id === id);
    try {
      const saved = await setPlanActive(id, !plan.active);
      setPlans((prev) => prev.map((p) => (p.id === id ? saved : p)));
    } catch (err) { alert(err.message); }
    setMenuId(null);
  };

  const removePlan = async (id) => {
    if (!confirm('Delete this plan? Mechanics will no longer see it.')) return;
    try {
      await deletePlanApi(id);
      setPlans((prev) => prev.filter((p) => p.id !== id));
      setFilter((f) => (f === `plan:${id}` ? 'all' : f));
    } catch (err) { alert(err.message); }
    setMenuId(null);
  };

  const d = (n) => ({ '--d': `${n * 70}ms` });

  return (
    <div className="um-layout">
      <Sidebar active="subscription" />
      <MobileTopBar logo='youtube.png' title='tv-repair' />

      <main className="um-main" onClick={() => setMenuId(null)}>
        <div className="um-container as-page">

          {/* ---------- top bar: search / bell / profile ---------- */}
          <div className="as-top as-in" style={d(0)}>
            <label className="as-search">
              <Icon>{ICONS.search}</Icon>
              <input type="text" placeholder="Search users, shops, or anything..." aria-label="Search" />
            </label>
            <div className="as-top-right">
              <div className="as-user">
                <span className="as-avatar">AD</span>
                <div><strong>Admin</strong><small>Super Admin</small></div>
                <Icon size={15}>{ICONS.chev}</Icon>
              </div>
              <ThemeSwitcher />
            </div>
          </div>

          {/* ---------- header ---------- */}
          <header className="um-card as-header as-in" style={d(1)}>
            <span className="as-header-icon"><Icon size={30}>{ICONS.crown}</Icon></span>
            <div className="as-header-text">
              <h1>Manage Subscription Plans</h1>
              <p>Create and manage subscription plans for mechanics</p>
            </div>
            <button type="button" className="as-btn-primary" onClick={openCreate}>
              <Icon size={18}>{ICONS.plus}</Icon> Create New Plan
            </button>
          </header>

          {/* ---------- stats ---------- */}
          <section className="as-stats" aria-label="Subscription summary">
            {stats.map((s, i) => (
              <div key={s.label} className="as-stat as-in" data-tone={s.tone} style={d(i + 2)}>
                <span className="as-stat-icon"><Icon size={26}>{s.icon}</Icon></span>
                <div className="as-stat-body">
                  <p>{s.label}</p>
                  <strong>{s.value}</strong>
                </div>
                {s.trend && <em className="as-trend">↑ {s.trend}</em>}
                {s.glyph && <span className="as-glyph"><Icon size={20}>{s.glyph}</Icon></span>}
              </div>
            ))}
          </section>
          <section className="um-card as-panel as-in" id="as-shops" style={d(8)}>
            <div className="as-panel-head">
              <h2><span className="as-chip"><Icon size={16}>{ICONS.shop}</Icon></span>Subscribed Shops</h2>
              <button type="button" className="as-link" onClick={() => setShopPlan('all')}>
                {shopPlan === 'all' ? 'View All' : `Showing ${planName(shopPlan)} · Clear`} <Icon size={15}>{ICONS.arrow}</Icon>
              </button>
            </div>
            <div className="as-mini">
              <div className="as-mini-tr as-th"><span>Shop Name</span><span>Owner</span><span>Plan</span><span>Status</span><span>Expiry Date</span></div>
              {visibleShops.length === 0 && <p className="as-empty">No shops on this plan yet.</p>}
              {visibleShops.map((s) => (
                <div key={s.id} className="as-mini-tr">
                  <span data-label="Shop" className="as-strong">{s.shop}</span>
                  <span data-label="Owner">{s.owner}</span>
                  <span data-label="Plan"><i className="as-tag" data-plan={s.plan}>{planName(s.plan)}</i></span>
                  <span data-label="Status"><i className="as-ok">{s.status}</i></span>
                  <span data-label="Expiry">{s.expiry}</span>
                </div>
              ))}
            </div>
          </section>
          {/* ---------- plans table ---------- */}

          <div className="as-duo">
            <section className="um-card as-panel as-in" style={d(6)}>
              <div className="as-panel-head">
                <h2><span className="as-chip"><Icon size={15}>{ICONS.list}</Icon></span>Subscription Plans</h2>
                <div className="as-tools">
                  <label className="as-mini-search">
                    <Icon size={15}>{ICONS.search}</Icon>
                    <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search plans..." aria-label="Search plans" />
                  </label>
                  <select className="as-select" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter plans">
                    <option value="all">All Plans</option>
                    <optgroup label="Plan">
                      {plans.map((p) => <option key={p.id} value={`plan:${p.id}`}>{p.name}</option>)}
                    </optgroup>
                    <optgroup label="Status">
                      <option value="status:active">Active</option>
                      <option value="status:inactive">Inactive</option>
                    </optgroup>
                  </select>
                </div>
              </div>

              <div className="as-table" role="table" aria-label="Subscription plans">
                <div className="as-tr as-th" role="row">
                  <span>Plan Details</span><span>Price</span><span>Lead Limit</span><span>Features</span><span>Status</span><span>Actions</span>
                </div>

                {loading && <p className="as-empty">Loading plans...</p>}
                {error && <p className="as-empty">{error}</p>}
                {!loading && !error && visiblePlans.length === 0 && <p className="as-empty">No plans match your search or filter.</p>}

                {visiblePlans.map((p, i) => (
                  <div key={p.id} className="as-tr as-plan" data-popular={!!p.popular} data-active={p.active} role="row"
                    style={{ animationDelay: `${i * 80 + 500}ms` }}>
                    <div className="as-plan-info" data-label="Plan Details">
                      <span className="as-plan-icon" data-tone={p.tone}><Icon size={20}>{ICONS[p.icon] || ICONS.crown}</Icon></span>
                      <div>
                        <strong>{p.name}{p.popular && <i className="as-badge-pop">Most Popular</i>}</strong>
                        <small>{p.tagline}</small>
                      </div>
                    </div>
                    <div className="as-price" data-label="Price"><strong>{inr(p.price)}</strong> <span>/ month</span></div>
                    <div className="as-leads" data-label="Lead Limit"><strong>{/^\d+$/.test(p.leads) ? `${p.leads} Leads` : p.leads}</strong><span>{/^\d+$/.test(p.leads) ? p.unit : 'Leads'}</span></div>
                    <ul className="as-feats" data-label="Features">
                      {p.features.map((f) => <li key={f}><Icon size={13}>{ICONS.check}</Icon>{f}</li>)}
                    </ul>
                    <div data-label="Status">
                      <span className="as-status " data-on={p.active}><i />{p.active ? 'Active' : 'Inactive'}</span>
                    </div>
                    <div className="as-actions ">
                      <button type="button" className="as-btn" onClick={(e) => { e.stopPropagation(); openEdit(p); }}><Icon size={15}>{ICONS.edit}</Icon></button>
                      <button type="button" className="as-btn" onClick={(e) => { e.stopPropagation(); setShopPlan(p.id); document.getElementById('as-shops')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
                        <Icon size={15}>{ICONS.eye}</Icon>
                      </button>
                      <div className="as-more">
                        <button type="button" className="as-dots" aria-label="More actions" aria-expanded={menuId === p.id}
                          onClick={(e) => { e.stopPropagation(); setMenuId(menuId === p.id ? null : p.id); }}>
                          <Icon>{ICONS.dots}</Icon>
                        </button>
                        {menuId === p.id && (
                          <div className="as-menu" onClick={(e) => e.stopPropagation()}>
                            <button type="button" onClick={() => toggleActive(p.id)}>{p.active ? 'Deactivate' : 'Activate'}</button>
                            <button type="button" data-danger="true" onClick={() => removePlan(p.id)}><Icon size={14}>{ICONS.trash}</Icon>Delete</button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>


            {/* ---------- shops + activity ---------- */}
            <section className="um-card as-panel as-in" style={d(9)}>
              <div className="as-panel-head">
                <h2><span className="as-chip as-chip-plain"><Icon size={18}>{ICONS.history}</Icon></span>Recent Activity</h2>
                <button type="button" className="as-link">View All <Icon size={15}>{ICONS.arrow}</Icon></button>
              </div>
              <div className="as-mini as-activity">
                <div className="as-mini-tr as-th"><span>Activity</span><span>Time</span><span>Status</span></div>
                {DEMO_ACTIVITY.map((a) => (
                  <div key={a.id} className="as-mini-tr">
                    <span className="as-strong">{a.text}</span>
                    <span data-label="Time">{a.time}</span>
                    <span data-label="Status"><i className={a.kind === 'Success' ? 'as-ok' : 'as-info'}>{a.kind}</i></span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* ---------- create / edit plan (blurred backdrop, drops in) ---------- */}
      {modal && (
        <div className="as-backdrop" onClick={() => setModal(null)}>
          <form className="as-modal" onClick={(e) => e.stopPropagation()} onSubmit={savePlan}>
            <div className="as-modal-head">
              <h3>{modal.id ? 'Edit Plan' : 'Create New Plan'}</h3>
              <button type="button" className="as-dots" aria-label="Close" onClick={() => setModal(null)}><Icon>{ICONS.close}</Icon></button>
            </div>

            <label>Plan name
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Professional Plan" />
            </label>
            <label>Short description
              <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} placeholder="e.g. Grow your business" />
            </label>
            <div className="as-two">
              <label>Price (₹ / month)
                <input type="number" min="0" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="499" />
              </label>
              <label>Lead limit
                <input value={form.leads} onChange={(e) => setForm({ ...form, leads: e.target.value })} placeholder="100 or Unlimited" />
              </label>
            </div>
            <label>Features (comma separated)
              <textarea rows={3} value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder="Priority Support, Advanced Analytics" />
            </label>
            <label className="as-check">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Plan is active (mechanics can buy it)
            </label>

            <div className="as-modal-foot">
              <button type="button" className="as-btn" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="as-btn-primary">{modal.id ? 'Save changes' : 'Create plan'}</button>
            </div>
          </form>
        </div>
      )}


    </div>
  );
}