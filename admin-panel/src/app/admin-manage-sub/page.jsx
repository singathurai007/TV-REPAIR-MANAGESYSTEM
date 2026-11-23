'use client';
// Admin portal: Manage Subscription Plans.
// Allows Admin to view and edit subscription plans (Free, Basic, Pro, Starter).
// Changes saved here are reflected dynamically on the Frontend Subscription page.
import React, { useEffect, useMemo, useState } from 'react';
import ThemeSwitcher from '../component/theme-toggle';
import Sidebar from '@/app/component/Sidebar';
import MobileTopBar from '@/app/component/MobileTopBar';
import { getAdminPlans, createPlan, updatePlan, setPlanActive, removePlan as deletePlanApi } from '@/lib/plans-api';

const DEMO_SHOPS = [
  { id: 1, shop: 'Sri TV Service Center', owner: 'Murugan', plan: 'pro', status: 'Active', expiry: 'Dec 31, 2026' },
  { id: 2, shop: 'Apex TV Care', owner: 'Alexander Wright', plan: 'starter', status: 'Active', expiry: 'Jan 15, 2027' },
  { id: 3, shop: 'Smart TV Care', owner: 'Vikram Singh', plan: 'basic', status: 'Active', expiry: 'Feb 10, 2027' },
  { id: 4, shop: 'Free TV Repair', owner: 'Ramesh', plan: 'free', status: 'Active', expiry: '-' },
];

const DEMO_ACTIVITY = [
  { id: 1, text: 'Pro Plan activated by Sri TV Service Center', time: 'Just now', kind: 'Success' },
  { id: 2, text: 'Starter Plan purchased by Apex TV Care', time: '2 hours ago', kind: 'Success' },
  { id: 3, text: 'Subscription plan pricing updated by Admin', time: 'Today', kind: 'Info' },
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
  dollar: <><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>,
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

const EMPTY_FORM = {
  name: '',
  subtext: 'one-time payment + Local taxes',
  monthlyPrice: '9.99',
  yearlyPrice: '6.99',
  originalPrice: '',
  buttonText: 'Buy now',
  features: 'Income Tracking, Expense Tracking',
  popular: false,
  active: true,
};

export default function ManageSubscriptionPage() {
  const [plans, setPlans] = useState([]);
  const [shops, setShops] = useState(DEMO_SHOPS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [shopPlan, setShopPlan] = useState('all');
  const [menuId, setMenuId] = useState(null);
  const [modal, setModal] = useState(null);
  const [editShop, setEditShop] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    getAdminPlans()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setPlans(data);
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

    fetch('http://localhost:3000/subscriptions/admin/requests')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.requests) && data.requests.length > 0) {
          setShops(data.requests);
        }
      })
      .catch(() => { });
  }, []);

  const handleApproveShop = async (shopId) => {
    try {
      const res = await fetch(`http://localhost:3000/subscriptions/admin/requests/${encodeURIComponent(shopId)}/approve`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        setShops((prev) =>
          prev.map((s) => (s.id === shopId ? { ...s, status: 'Active', expiry: data.request?.expiry || '1 Year' } : s)),
        );
      } else {
        setShops((prev) =>
          prev.map((s) => (s.id === shopId ? { ...s, status: 'Active', expiry: '1 Year' } : s)),
        );
      }
    } catch {
      setShops((prev) =>
        prev.map((s) => (s.id === shopId ? { ...s, status: 'Active', expiry: '1 Year' } : s)),
      );
    }
  };

  const planName = (id) => plans.find((p) => p.id === id)?.name || id;

  const stats = useMemo(() => ([
    { label: 'Active Plans', value: plans.filter(p => p.active !== false).length, tone: 'red', icon: ICONS.crown, glyph: ICONS.layers },
    { label: 'Subscribed Shops', value: shops.length * 8, tone: 'blue', icon: ICONS.shop, trend: '+14%' },
    { label: 'Total Revenue', value: '$1,480', tone: 'green', icon: ICONS.dollar, trend: '+22%' },
    { label: 'Active Subscriptions', value: shops.filter(s => s.status === 'Active').length, tone: 'violet', icon: ICONS.card },
  ]), [plans, shops]);

  const visiblePlans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plans.filter((p) => {
      const matchQ = !q || p.name?.toLowerCase().includes(q) || (p.subtext || p.tagline || '').toLowerCase().includes(q);
      const matchF = filter === 'all'
        || (filter.startsWith('plan:') ? p.id === filter.slice(5) : (filter === 'status:active') === (p.active !== false));
      return matchQ && matchF;
    });
  }, [plans, query, filter]);

  const visibleShops = shops.filter((s) => shopPlan === 'all' || s.plan === shopPlan);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModal({ id: null });
  };

  const openEdit = (p) => {
    setForm({
      name: p.name || '',
      subtext: p.subtext || p.tagline || '',
      monthlyPrice: (p.monthlyPrice || '').replace(/^\$/, ''),
      yearlyPrice: (p.yearlyPrice || '').replace(/^\$/, ''),
      originalPrice: (p.originalPrice || '').replace(/^\$/, ''),
      buttonText: p.buttonText || 'Buy now',
      features: Array.isArray(p.features) ? p.features.join(', ') : '',
      popular: Boolean(p.popular),
      active: p.active !== false,
    });
    setModal({ id: p.id });
    setMenuId(null);
  };

  const savePlan = async (e) => {
    e.preventDefault();
    const data = {
      name: form.name.trim(),
      subtext: form.subtext.trim(),
      monthlyPrice: form.monthlyPrice.trim().startsWith('$') ? form.monthlyPrice.trim() : `$${form.monthlyPrice.trim()}`,
      yearlyPrice: form.yearlyPrice.trim().startsWith('$') ? form.yearlyPrice.trim() : `$${form.yearlyPrice.trim()}`,
      originalPrice: form.originalPrice.trim() ? (form.originalPrice.trim().startsWith('$') ? form.originalPrice.trim() : `$${form.originalPrice.trim()}`) : '',
      buttonText: form.buttonText.trim() || 'Buy now',
      features: form.features.split(',').map((f) => f.trim()).filter(Boolean),
      popular: form.popular,
      active: form.active,
    };
    if (!data.name) return;
    try {
      if (modal.id) {
        const saved = await updatePlan(modal.id, data);
        setPlans((prev) => prev.map((p) => (p.id === modal.id ? { ...p, ...saved } : p)));
      } else {
        const saved = await createPlan(data);
        setPlans((prev) => [...prev, saved]);
      }
      setModal(null);
    } catch (err) {
      alert(err.message);
    }
  };

  const toggleActive = async (id) => {
    const plan = plans.find((p) => p.id === id);
    try {
      const saved = await setPlanActive(id, !plan.active);
      setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...saved } : p)));
    } catch (err) {
      alert(err.message);
    }
    setMenuId(null);
  };

  const removePlan = async (id) => {
    if (!confirm('Delete this plan? Users on frontend will no longer see it.')) return;
    try {
      await deletePlanApi(id);
      setPlans((prev) => prev.filter((p) => p.id !== id));
      setFilter((f) => (f === `plan:${id}` ? 'all' : f));
    } catch (err) {
      alert(err.message);
    }
    setMenuId(null);
  };

  const d = (n) => ({ '--d': `${n * 70}ms` });

  return (
    <div className="um-layout">
      <Sidebar active="subscription" />
      <MobileTopBar logo="logo.png" title="TV Repair" />

      <main className="um-main" onClick={() => setMenuId(null)}>
        <div className="um-container as-page">

          
          

          {/* ---------- Header ---------- */}
          <header className="um-card as-header as-in" style={d(1)}>
            <span className="as-header-icon"><Icon size={30}>{ICONS.crown}</Icon></span>
            <div className="as-header-text">
              <h1>Manage Subscription Plans</h1>
              <p>Configure pricing plans (Free, Basic, Pro, Starter) synced in real-time with Frontend</p>
            </div>
            <button type="button" className="as-btn-primary cursor-pointer" onClick={openCreate}>
              <Icon size={18}>{ICONS.plus}</Icon> Create New Plan
            </button>
            <ThemeSwitcher />
            <div className="as-top as-in" style={d(0)}>
              <div className="as-top-right">
                <div className="as-user">
                  <span className="as-avatar">AD</span>
                  <div><strong>Admin</strong><small>Super Admin</small></div>
                  <Icon size={15}>{ICONS.chev}</Icon>
                </div>
              </div>
            </div>
          </header>

          {/* ---------- Stats ---------- */}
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
          {/* ---------- Flexible Pricing Plans table ---------- */}
          <section className="um-card as-panel as-in mt-6" style={d(6)}>
            <div className="as-panel-head">
              <h2><span className="as-chip"><Icon size={15}>{ICONS.list}</Icon></span>Flexible Pricing Plans</h2>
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
                <span>Plan Details</span>
                <span>Monthly Price</span>
                <span>Yearly Price</span>
                <span>Features</span>
                <span>Status</span>
                <span>Actions</span>
              </div>

              {loading && <p className="as-empty">Loading plans...</p>}
              {error && <p className="as-empty">{error}</p>}
              {!loading && !error && visiblePlans.length === 0 && <p className="as-empty">No plans match your search or filter.</p>}

              {visiblePlans.map((p, i) => (
                <div key={p.id} className="as-tr as-plan" data-popular={!!p.popular} data-active={p.active !== false} role="row"
                  style={{ animationDelay: `${i * 80 + 300}ms` }}>
                  <div className="as-plan-info" data-label="Plan Details">
                    <span className="as-plan-icon" data-tone={p.popular ? 'red' : 'slate'}>
                      <Icon size={20}>{p.popular ? ICONS.crown : ICONS.layers}</Icon>
                    </span>
                    <div>
                      <strong>{p.name}{p.popular && <i className="as-badge-pop">🔥 Most Popular</i>}</strong>
                      <small>{p.subtext || p.tagline}</small>
                    </div>
                  </div>
                  <div className="as-price" data-label="Monthly Price">
                    <strong>{p.monthlyPrice || '$0'}</strong> <span>/ mo</span>
                  </div>
                  <div className="as-price" data-label="Yearly Price">
                    {p.originalPrice && <span className="line-through text-xs text-slate-400 mr-1.5">{p.originalPrice}</span>}
                    <strong>{p.yearlyPrice || '$0'}</strong> <span>/ mo</span>
                  </div>
                  <ul className="as-feats" data-label="Features">
                    {(p.features || []).map((f) => <li key={f}><Icon size={13}>{ICONS.check}</Icon>{f}</li>)}
                  </ul>
                  <div data-label="Status">
                    <span className="as-status" data-on={p.active !== false}>
                      <i />{p.active !== false ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="as-actions">
                    <button type="button" className="as-btn cursor-pointer" title="Edit Plan Details & Prices" onClick={(e) => { e.stopPropagation(); openEdit(p); }}>
                      <Icon size={15}>{ICONS.edit}</Icon>
                    </button>
                    <button type="button" className="as-btn cursor-pointer" title="View Subscribed Shops" onClick={(e) => { e.stopPropagation(); setShopPlan(p.id); document.getElementById('as-shops')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
                      <Icon size={15}>{ICONS.eye}</Icon>
                    </button>
                    <div className="as-more">
                      <button type="button" className="as-dots cursor-pointer" aria-label="More actions" aria-expanded={menuId === p.id}
                        onClick={(e) => { e.stopPropagation(); setMenuId(menuId === p.id ? null : p.id); }}>
                        <Icon>{ICONS.dots}</Icon>
                      </button>
                      {menuId === p.id && (
                        <div className="as-menu" onClick={(e) => e.stopPropagation()}>
                          <button type="button" onClick={() => toggleActive(p.id)}>{p.active !== false ? 'Deactivate' : 'Activate'}</button>
                          <button type="button" data-danger="true" onClick={() => removePlan(p.id)}><Icon size={14}>{ICONS.trash}</Icon>Delete</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ---------- Subscribed Shops Panel ---------- */}
          <section className="um-card as-panel as-in mt-6" id="as-shops" style={d(8)}>
            <div className="as-panel-head">
              <h2><span className="as-chip"><Icon size={16}>{ICONS.shop}</Icon></span>Subscribed Shops</h2>
              <button type="button" className="as-link cursor-pointer" onClick={() => setShopPlan('all')}>
                {shopPlan === 'all' ? 'View All' : `Showing ${planName(shopPlan)} · Clear`} <Icon size={15}>{ICONS.arrow}</Icon>
              </button>
            </div>
            <div className="as-mini">
              <div className="as-mini-tr as-th">
                <span>Shop Name</span>
                <span>Owner</span>
                <span>Plan</span>
                <span>Status</span>
                <span>Expiry Date</span>
                <span>Actions</span>
              </div>
              {visibleShops.length === 0 && <p className="as-empty">No shops on this plan yet.</p>}
              {visibleShops.map((s) => (
                <div key={s.id} className="as-mini-tr">
                  <span data-label="Shop" className="as-strong">{s.shop}</span>
                  <span data-label="Owner">{s.owner}</span>
                  <span data-label="Plan"><i className="as-tag" data-plan={s.plan}>{planName(s.plan)}</i></span>
                  <span data-label="Status">
                    <i className={s.status === 'Active' ? 'as-ok' : 'as-pending'}>{s.status}</i>
                  </span>
                  <span data-label="Expiry">{s.expiry}</span>
                  <span data-label="Actions">
                    <button
                      type="button"
                      className="as-btn cursor-pointer"
                      title="Edit Shop & Give Approve Permission"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditShop({ ...s });
                      }}
                    >
                      <Icon size={15}>{ICONS.edit}</Icon>
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </section>

        </div>
      </main>

      {/* ---------- Create / Edit Plan Modal ---------- */}
      {modal && (
        <div className="as-backdrop" onClick={() => setModal(null)}>
          <form className="as-modal" onClick={(e) => e.stopPropagation()} onSubmit={savePlan}>
            <div className="as-modal-head">
              <h3>{modal.id ? `Edit Plan: ${form.name}` : 'Create New Plan'}</h3>
              <button type="button" className="as-dots cursor-pointer" aria-label="Close" onClick={() => setModal(null)}>
                <Icon>{ICONS.close}</Icon>
              </button>
            </div>

            <label>Plan Name
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Pro, Basic, Starter" />
            </label>
            <label>Subtext / Tagline
              <input value={form.subtext} onChange={(e) => setForm({ ...form, subtext: e.target.value })} placeholder="e.g. one-time payment + Local taxes" />
            </label>
            <div className="as-two">
              <label>Monthly Price ($)
                <input required value={form.monthlyPrice} onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })} placeholder="34.99 or 0" />
              </label>
              <label>Yearly Price ($)
                <input required value={form.yearlyPrice} onChange={(e) => setForm({ ...form, yearlyPrice: e.target.value })} placeholder="26.99 or 0" />
              </label>
            </div>
            <div className="as-two">
              <label>Original / Strike Price ($) [Optional]
                <input value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} placeholder="46.99 (or leave blank)" />
              </label>
              <label>Button Text
                <input value={form.buttonText} onChange={(e) => setForm({ ...form, buttonText: e.target.value })} placeholder="Buy now or Get started" />
              </label>
            </div>
            <label>Features (comma separated)
              <textarea rows={3} value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder="Income Tracking, Expense Tracking, Warranty Tracking" />
            </label>
            <label className="as-check cursor-pointer">
              <input type="checkbox" checked={form.popular} onChange={(e) => setForm({ ...form, popular: e.target.checked })} />
              🔥 Mark as Most Popular plan
            </label>
            <label className="as-check cursor-pointer">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Plan is active (visible to users on Subscription page)
            </label>

            <div className="as-modal-foot">
              <button type="button" className="as-btn cursor-pointer" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="as-btn-primary cursor-pointer">{modal.id ? 'Save changes' : 'Create plan'}</button>
            </div>
          </form>
        </div>
      )}

      {/* ---------- Edit Shop & Give Approve Permission Modal ---------- */}
      {editShop && (
        <div className="as-backdrop" onClick={() => setEditShop(null)}>
          <div className="as-modal max-w-lg" onClick={(e) => e.stopPropagation()}>
            <div className="as-modal-head">
              <div className="flex items-center gap-2">
                <span className="as-chip !w-8 !h-8"><Icon size={16}>{ICONS.edit}</Icon></span>
                <h3>Shop Subscription & Approval Permission</h3>
              </div>
              <button
                type="button"
                className="as-dots cursor-pointer"
                aria-label="Close"
                onClick={() => setEditShop(null)}
              >
                <Icon>{ICONS.close}</Icon>
              </button>
            </div>

            <div className="flex flex-col gap-3 py-2 text-sm">
              <label className="text-xs font-bold text-slate-400">
                Shop Name
                <input
                  type="text"
                  className="w-full mt-1 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                  value={editShop.shop}
                  onChange={(e) => setEditShop({ ...editShop, shop: e.target.value })}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-bold text-slate-400">
                  Owner Name
                  <input
                    type="text"
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                    value={editShop.owner}
                    onChange={(e) => setEditShop({ ...editShop, owner: e.target.value })}
                  />
                </label>
                <label className="text-xs font-bold text-slate-400">
                  Email
                  <input
                    type="email"
                    className="w-full mt-1 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                    value={editShop.email || ''}
                    onChange={(e) => setEditShop({ ...editShop, email: e.target.value })}
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-bold text-slate-400">
                  Subscription Plan
                  <select
                    className="as-select w-full mt-1"
                    value={editShop.plan}
                    onChange={(e) => setEditShop({ ...editShop, plan: e.target.value })}
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-400">
                  Current Status
                  <div className="mt-2.5">
                    <span className={editShop.status === 'Active' ? 'as-ok' : 'as-pending'}>
                      {editShop.status}
                    </span>
                  </div>
                </label>
              </div>

              <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-surface-2)] mt-2">
                <p className="text-xs text-slate-400 m-0">
                  Plan Quota: <strong>{editShop.plan === 'pro' ? '9 Leads' : editShop.plan === 'starter' ? '7 Leads' : editShop.plan === 'basic' ? '5 Leads' : '3 Leads'}</strong>
                </p>
                <p className="text-xs text-slate-400 m-0 mt-1">
                  Once approve permission is granted, technician will immediately receive access to customer leads.
                </p>
              </div>
            </div>

            <div className="as-modal-foot mt-4 flex items-center justify-between">
              <button
                type="button"
                className="as-btn cursor-pointer"
                onClick={() => setEditShop(null)}
              >
                Cancel
              </button>

              <div className="flex items-center gap-2">
                {editShop.status === 'Active' ? (
                  <button
                    type="button"
                    className="as-btn cursor-pointer text-amber-500 hover:text-amber-600"
                    onClick={() => {
                      setShops((prev) =>
                        prev.map((s) => (s.id === editShop.id ? { ...s, status: 'Pending Approval' } : s)),
                      );
                      setEditShop((prev) => ({ ...prev, status: 'Pending Approval' }));
                    }}
                  >
                    Revoke Permission
                  </button>
                ) : null}

                <button
                  type="button"
                  className="as-btn-primary cursor-pointer !bg-green-600 hover:!bg-green-700"
                  onClick={async () => {
                    await handleApproveShop(editShop.id);
                    setEditShop(null);
                  }}
                >
                  <Icon size={16}>{ICONS.check}</Icon> Give Approve Permission
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
