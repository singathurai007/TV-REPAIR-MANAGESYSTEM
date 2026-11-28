'use client';
// Admin portal: Manage Subscription Plans.
// Allows Admin to view and edit subscription plans (Free, Basic, Pro, Starter).
// Changes saved here are reflected dynamically on the Frontend Subscription page.
import React, { useEffect, useMemo, useState } from 'react';
import ThemeSwitcher from '../component/theme-toggle';
import Sidebar from '@/app/component/Sidebar';
import MobileTopBar from '@/app/component/MobileTopBar';
import Pagination from '../component/Pagination';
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

const PLAN_ORDER = ['free', 'basic', 'starter', 'pro'];
const sortPlansByOrder = (list) =>
  [...list].sort((a, b) => {
    const idxA = PLAN_ORDER.indexOf((a.id || '').toLowerCase());
    const idxB = PLAN_ORDER.indexOf((b.id || '').toLowerCase());
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });

const toDateInputValue = (str) => {
  if (!str || str === '-' || str.toLowerCase() === 'forever') return '';
  const d = new Date(str);
  if (isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const formatDateFromPicker = (isoDateStr) => {
  if (!isoDateStr) return '';
  const [yyyy, mm, dd] = isoDateStr.split('-');
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const addDaysToNowFormatted = (days) => {
  const d = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const EMPTY_FORM = {
  name: '',
  subtext: 'one-time payment + Local taxes',
  monthlyPrice: '9.99',
  leadLimit: 5,
  originalPrice: '',
  buttonText: 'Buy now',
  features: 'Income Tracking, Expense Tracking',
  popular: false,
  active: true,
};

export default function ManageSubscriptionPage() {
  const [plans, setPlans] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [shopPlan, setShopPlan] = useState('all');
  const [planPage, setPlanPage] = useState(1);
  const [shopPage, setShopPage] = useState(1);
  const PLANS_PAGE_SIZE = 10;
  const SHOPS_PAGE_SIZE = 5;
  const [menuId, setMenuId] = useState(null);
  const [modal, setModal] = useState(null);
  const [editShop, setEditShop] = useState(null);
  const [confirmDeleteShop, setConfirmDeleteShop] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    getAdminPlans()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setPlans(sortPlansByOrder(data));
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

    fetch('http://localhost:3000/subscriptions/admin/requests')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.requests) && data.requests.length > 0) {
          setShops(data.requests);
        } else {
          return fetch('/api/admin/requests')
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => {
              if (Array.isArray(d?.requests) && d.requests.length > 0) {
                setShops(d.requests);
              }
            });
        }
      })
      .catch(() => {
        fetch('/api/admin/requests')
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (Array.isArray(d?.requests) && d.requests.length > 0) {
              setShops(d.requests);
            }
          })
          .catch(() => { });
      });
  }, []);

  const handleApproveShop = async (shopId, customData = {}) => {
    try {
      const res = await fetch(`http://localhost:3000/subscriptions/admin/requests/${encodeURIComponent(shopId)}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(customData),
      });
      if (res.ok) {
        const data = await res.json();
        setShops((prev) =>
          prev.map((s) => (s.id === shopId ? { ...s, ...data.request, status: 'Active' } : s)),
        );
      } else {
        setShops((prev) =>
          prev.map((s) => (s.id === shopId ? { ...s, status: 'Active', expiry: customData.expiry || '1 Year', leadLimit: customData.leadLimit || s.leadLimit } : s)),
        );
      }
    } catch {
      setShops((prev) =>
        prev.map((s) => (s.id === shopId ? { ...s, status: 'Active', expiry: customData.expiry || '1 Year', leadLimit: customData.leadLimit || s.leadLimit } : s)),
      );
    }
  };

  const handleRevokeShop = async (shopId) => {
    try {
      await fetch(`http://localhost:3000/subscriptions/admin/requests/${encodeURIComponent(shopId)}/revoke`, {
        method: 'POST',
      });
    } catch {
      // ignore
    }
    setShops((prev) =>
      prev.map((s) => (s.id === shopId ? { ...s, status: 'Pending Approval' } : s)),
    );
    setEditShop((prev) => (prev && prev.id === shopId ? { ...prev, status: 'Pending Approval' } : prev));
  };

  const executeDeleteShop = async (shop) => {
    if (!shop) return;
    try {
      await fetch(`http://localhost:3000/subscriptions/admin/requests/${encodeURIComponent(shop.id)}`, {
        method: 'DELETE',
      });
      if (shop.email) {
        await fetch(`http://localhost:3000/subscriptions/admin/users/${encodeURIComponent(shop.email)}`, {
          method: 'DELETE',
        }).catch(() => { });
      }
      setShops((prev) => prev.filter((s) => s.id !== shop.id));
      setEditShop(null);
      setConfirmDeleteShop(false);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const planName = (id) => plans.find((p) => p.id === id)?.name || id;

  const stats = useMemo(() => {
    const totalRev = shops
      .filter((s) => s.status === 'Active')
      .reduce((sum, s) => {
        const plan = plans.find((p) => p.id === s.plan);
        const raw = s.amount || plan?.monthlyPrice || '0';
        const num = Number(String(raw).replace(/[^0-9.]/g, '')) || 0;
        return sum + num;
      }, 0);

    return [
      { label: 'Active Plans', value: plans.filter(p => p.active !== false).length, tone: 'red', icon: ICONS.crown, glyph: ICONS.layers },
      { label: 'Subscribed Shops', value: shops.length, tone: 'blue', icon: ICONS.shop },
      { label: 'Total Revenue', value: `₹${totalRev.toLocaleString('en-IN')}`, tone: 'green', icon: ICONS.rupee },
      { label: 'Active Subscriptions', value: shops.filter(s => s.status === 'Active').length, tone: 'violet', icon: ICONS.card },
    ];
  }, [plans, shops]);

  const visiblePlans = useMemo(() => {
    const q = query.trim().toLowerCase();
    return plans.filter((p) => {
      const matchQ = !q || p.name?.toLowerCase().includes(q) || (p.subtext || p.tagline || '').toLowerCase().includes(q);
      const matchF = filter === 'all'
        || (filter.startsWith('plan:') ? p.id === filter.slice(5) : (filter === 'status:active') === (p.active !== false));
      return matchQ && matchF;
    });
  }, [plans, query, filter]);

  const visibleShops = useMemo(() => {
    if (!shopPlan || shopPlan === 'all') return shops;
    const target = String(shopPlan).trim().toLowerCase();
    return shops.filter((s) => {
      const p = String(s.plan || s.planId || s.subscriptionPlan || '').trim().toLowerCase();
      return p === target;
    });
  }, [shops, shopPlan]);

  const handleSelectShopPlan = (planId) => {
    setShopPlan(planId);
    setShopPage(1);
  };

  const totalPlanPages = Math.max(1, Math.ceil(visiblePlans.length / PLANS_PAGE_SIZE));
  const safePlanPage = Math.min(planPage, totalPlanPages);
  const pagedPlans = visiblePlans.slice((safePlanPage - 1) * PLANS_PAGE_SIZE, safePlanPage * PLANS_PAGE_SIZE);

  const totalShopPages = Math.max(1, Math.ceil(visibleShops.length / SHOPS_PAGE_SIZE));
  const safeShopPage = Math.min(shopPage, totalShopPages);
  const pagedShops = visibleShops.slice((safeShopPage - 1) * SHOPS_PAGE_SIZE, safeShopPage * SHOPS_PAGE_SIZE);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModal({ id: null });
  };

  const openEdit = (p) => {
    setForm({
      name: p.name || '',
      subtext: p.subtext || p.tagline || '',
      monthlyPrice: (p.monthlyPrice || '').replace(/^[₹\$]/, ''),
      leadLimit: p.leadLimit !== undefined && p.leadLimit !== null ? p.leadLimit : (p.id === 'free' ? 3 : p.id === 'basic' ? 5 : p.id === 'starter' ? 7 : p.id === 'pro' ? 9 : 5),
      userLimit: p.userLimit !== undefined && p.userLimit !== null ? p.userLimit : (p.id === 'free' ? 0 : p.id === 'basic' ? 2 : p.id === 'starter' ? 3 : p.id === 'pro' ? 5 : 2),
      durationDays: p.durationDays !== undefined && p.durationDays !== null ? p.durationDays : 30,
      originalPrice: (p.originalPrice || '').replace(/^[₹\$]/, ''),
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
    const isFree = form.name.trim().toLowerCase() === 'free';
    const leadLimitNum = Number(form.leadLimit) >= 0 ? Number(form.leadLimit) : 0;
    const userLimitNum = isFree ? 0 : (Number(form.userLimit) >= 0 ? Number(form.userLimit) : 0);
    const rawFeatures = form.features.split(',').map((f) => f.trim()).filter(Boolean);
    const hasLeadFeat = rawFeatures.some((f) => /Exclusive Customer Leads/i.test(f));
    const syncedFeatures = hasLeadFeat
      ? rawFeatures.map((f) => (/Exclusive Customer Leads/i.test(f) ? `${leadLimitNum} Exclusive Customer Leads` : f))
      : [`${leadLimitNum} Exclusive Customer Leads`, ...rawFeatures];

    const data = {
      name: form.name.trim(),
      subtext: form.subtext.trim(),
      monthlyPrice: form.monthlyPrice.trim().startsWith('₹') ? form.monthlyPrice.trim() : `₹${form.monthlyPrice.trim().replace(/^[\$₹]/, '')}`,
      leadLimit: leadLimitNum,
      userLimit: userLimitNum,
      durationDays: Number(form.durationDays) > 0 ? Number(form.durationDays) : 30,
      originalPrice: form.originalPrice.trim() ? (form.originalPrice.trim().startsWith('₹') ? form.originalPrice.trim() : `₹${form.originalPrice.trim().replace(/^[\$₹]/, '')}`) : '',
      buttonText: form.buttonText.trim() || 'Buy now',
      features: syncedFeatures,
      popular: form.popular,
      active: form.active,
    };
    if (!data.name) return;
    try {
      if (modal.id) {
        const saved = await updatePlan(modal.id, data);
        setPlans((prev) => sortPlansByOrder(prev.map((p) => (p.id === modal.id ? { ...p, ...saved } : p))));
      } else {
        const saved = await createPlan(data);
        setPlans((prev) => sortPlansByOrder([...prev, saved]));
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

            <div className="as-table-wrap">
            <div className="as-table" role="table" aria-label="Subscription plans">
              <div className="as-tr as-th" role="row">
                <span>Plan Details</span>
                <span>Monthly Price</span>
                <span>Leads / Users</span>
                <span>Features</span>
                <span>Status</span>
                <span className="text-right pr-2" style={{ textAlign: 'right', display: 'block', width: '100%' }}>Actions</span>
              </div>

              {loading && <p className="as-empty">Loading plans...</p>}
              {error && <p className="as-empty">{error}</p>}
              {!loading && !error && visiblePlans.length === 0 && <p className="as-empty">No plans match your search or filter.</p>}

              {pagedPlans.map((p, i) => (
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
                    <strong>{(p.monthlyPrice || '₹0').replace('$', '₹')}</strong> <span>/ mo</span>
                  </div>
                  <div className="as-leads" data-label="Leads & Users">
                    <strong className="text-base font-bold text-[#ef4444]">
                      {p.leadLimit !== undefined && p.leadLimit !== null ? p.leadLimit : (p.id === 'free' ? 3 : p.id === 'basic' ? 5 : p.id === 'starter' ? 7 : p.id === 'pro' ? 9 : 5)} Leads
                    </strong>
                    <span className="text-[0.78rem] font-semibold text-[#3b82f6]">
                      {p.userLimit !== undefined && p.userLimit !== null ? p.userLimit : (p.id === 'free' ? 0 : p.id === 'basic' ? 2 : p.id === 'starter' ? 3 : p.id === 'pro' ? 5 : 2)} Users
                    </span>
                  </div>
                  <ul className="as-feats" data-label="Features">
                    {(p.features || []).map((f) => <li key={f}><Icon size={13}>{ICONS.check}</Icon>{f}</li>)}
                  </ul>
                  <div data-label="Status">
                    <span className="as-status" data-on={p.active !== false}>
                      <i />{p.active !== false ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div
                    className="as-actions ml-auto flex items-center justify-end gap-2 w-full"
                    data-label="Actions"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      marginLeft: 'auto',
                      justifySelf: 'end',
                      gap: '8px',
                      width: '100%',
                    }}
                  >
                    <button
                      type="button"
                      className="as-action-btn cursor-pointer"
                      data-action="edit"
                      title="Edit Plan Details & Prices"
                      onClick={(e) => { e.stopPropagation(); openEdit(p); }}
                    >
                      <Icon size={16}>{ICONS.edit}</Icon>
                    </button>
                    <div
                      className="as-more relative shrink-0"
                      style={{ position: 'relative', margin: 0, marginLeft: 0 }}
                    >
                      <button
                        type="button"
                        className="as-action-btn cursor-pointer"
                        data-action="more"
                        aria-label="More actions"
                        aria-expanded={menuId === p.id}
                        onClick={(e) => { e.stopPropagation(); setMenuId(menuId === p.id ? null : p.id); }}
                      >
                        <Icon size={16}>{ICONS.dots}</Icon>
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
            </div>

            {/* Pagination Footer for Plans */}
            <Pagination
              currentPage={safePlanPage}
              totalPages={totalPlanPages}
              totalItems={visiblePlans.length}
              pageSize={PLANS_PAGE_SIZE}
              itemName="plans"
              onPageChange={(p) => setPlanPage(p)}
              className="rounded-b-2xl"
            />
          </section>

          {/* ---------- Subscribed Shops Panel ---------- */}
          <section className="um-card as-panel as-in mt-6 scroll-mt-8" id="as-shops" style={d(8)}>
            <div className="as-panel-head flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2><span className="as-chip"><Icon size={16}>{ICONS.shop}</Icon></span>Subscribed Shops</h2>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20">
                  {visibleShops.length} {visibleShops.length === 1 ? 'Shop' : 'Shops'}
                </span>
              </div>

              {/* Segmented Pill Buttons matching screenshot */}
              <div
                className="flex items-center rounded-xl border border-[var(--bg-card-border)] bg-[var(--bg-card)] p-1 text-xs font-semibold shadow-inner flex-wrap gap-1"
                role="group"
                aria-label="Filter subscribed mechanics by plan"
              >
                <button
                  type="button"
                  onClick={() => handleSelectShopPlan('all')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 transition-all whitespace-nowrap ${
                    shopPlan === 'all'
                      ? 'bg-[var(--bg-surface-2)] text-[#ef4444] font-bold shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  View All ({shops.length})
                </button>
                {plans.map((p) => {
                  const pId = p.id.toLowerCase();
                  const count = shops.filter((s) => {
                    const sp = String(s.plan || s.planId || '').trim().toLowerCase();
                    return sp === pId;
                  }).length;
                  const isActive = shopPlan.toLowerCase() === pId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectShopPlan(pId)}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 transition-all flex items-center gap-1.5 whitespace-nowrap ${
                        isActive
                          ? 'bg-[var(--bg-surface-2)] text-[#ef4444] font-bold shadow-sm'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{p.name}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                          isActive
                            ? 'bg-red-500/20 text-[#ef4444]'
                            : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)]'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="as-mini">
              <div className="as-mini-tr as-th">
                <span>Shop Name</span>
                <span>Owner</span>
                <span>Plan</span>
                <span>Status</span>
                <span>Expiry Date</span>
                <span className="text-right pr-2">Actions</span>
              </div>
              {visibleShops.length === 0 && (
                <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                  <p className="m-0 font-medium">No mechanics found for {shopPlan === 'all' ? 'any plan' : `${planName(shopPlan)} plan`}.</p>
                  <button
                    type="button"
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[#ef4444] hover:text-[#ef4444] cursor-pointer transition-colors"
                    onClick={() => handleSelectShopPlan('all')}
                  >
                    View All Subscribed Shops ({shops.length})
                  </button>
                </div>
              )}
              {pagedShops.map((s) => (
                <div key={s.id} className="as-mini-tr">
                  <span data-label="Shop" className="as-strong">{s.shop}</span>
                  <span data-label="Owner">{s.owner}</span>
                  <span data-label="Plan"><i className="as-tag" data-plan={s.plan}>{planName(s.plan)}</i></span>
                  <span data-label="Status">
                    <i className={s.status === 'Active' ? 'as-ok' : 'as-pending'}>{s.status}</i>
                  </span>
                  <span data-label="Expiry">{s.expiry}</span>
                  <span data-label="Actions" className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      className="as-action-btn cursor-pointer"
                      data-action="edit"
                      title="Edit Shop & Give Approve Permission"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteShop(false);
                        setEditShop({
                          ...s,
                          expiry: (!s.expiry || s.expiry === '-' || s.expiry.toLowerCase() === 'forever')
                            ? addDaysToNowFormatted(30)
                            : s.expiry,
                        });
                      }}
                    >
                      <Icon size={15}>{ICONS.edit}</Icon>
                    </button>
                  </span>
                </div>
              ))}
            </div>

            {/* Pagination Footer for Subscribed Shops */}
            <Pagination
              currentPage={safeShopPage}
              totalPages={totalShopPages}
              totalItems={visibleShops.length}
              pageSize={SHOPS_PAGE_SIZE}
              itemName="shops"
              onPageChange={(p) => setShopPage(p)}
              className="rounded-b-2xl"
            />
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
              <label>Monthly Price (₹)
                <input required value={form.monthlyPrice} onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })} placeholder="34.99 or 0" />
              </label>
              <label>Leads Count
                <input type="number" min="0" required value={form.leadLimit} onChange={(e) => setForm({ ...form, leadLimit: e.target.value })} placeholder="e.g. 3, 5, 7, 9" />
              </label>
            </div>
            <div className="as-two">
              <label>Original / Strike Price (₹) [Optional]
                <input value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} placeholder="46.99 (or leave blank)" />
              </label>
              <label>Validity / Duration (Days)
                <input type="number" min="1" value={form.durationDays || 30} onChange={(e) => setForm({ ...form, durationDays: e.target.value })} placeholder="30 (1 Month)" />
              </label>
            </div>
            <div className="as-two">
              <label>Allowed Users / Staff Limit
                <input
                  type="number"
                  min="0"
                  value={form.name?.toLowerCase() === 'free' ? 0 : (form.userLimit ?? 0)}
                  disabled={form.name?.toLowerCase() === 'free'}
                  onChange={(e) => setForm({ ...form, userLimit: Number(e.target.value) })}
                  placeholder="0 for Free, 2 for Basic, 5 for Pro"
                />
                {form.name?.toLowerCase() === 'free' && (
                  <span className="text-[0.72rem] text-amber-500 font-medium">Free plan users cannot add staff</span>
                )}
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
        <div className="as-backdrop" onClick={() => { setEditShop(null); setConfirmDeleteShop(false); }}>
          <div className="as-modal !max-w-[34rem] w-full !overflow-x-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="as-modal-head">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/15 text-red-400 border border-red-500/30"><Icon size={15}>{ICONS.edit}</Icon></span>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)] leading-tight">
                    Edit Shop &amp; Give Approve Permission
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] m-0 mt-0.5">
                    Manage shop subscription plan, expiry date, and permissions
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="as-dots cursor-pointer hover:bg-[var(--bg-surface-2)] transition-colors"
                aria-label="Close"
                onClick={() => { setEditShop(null); setConfirmDeleteShop(false); }}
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
                    className={`as-select w-full mt-1 ${editShop.status === 'Active' ? 'cursor-not-allowed opacity-80' : ''}`}
                    value={editShop.plan}
                    disabled={editShop.status === 'Active'}
                    onChange={(e) => setEditShop({ ...editShop, plan: e.target.value })}
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  {editShop.status === 'Active' && (
                    <span className="text-[11px] text-amber-500 font-medium mt-1 block">
                      🔒 Subscribed plan is locked to shop owner. Only the owner can upgrade from their portal.
                    </span>
                  )}
                </label>
                <label className="text-xs font-bold text-slate-400">
                  Current Status
                  <div className={`mt-1 flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold ${
                    editShop.status === 'Active'
                      ? 'border-red-500/30 bg-red-500/15 text-red-400'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
                  }`}>
                    <span className={`h-2 w-2 rounded-full ${editShop.status === 'Active' ? 'bg-red-500 animate-pulse' : 'bg-amber-400'}`} />
                    <span>{editShop.status === 'Active' ? 'Active Subscription' : 'Pending Approval'}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-normal mt-1 block">
                    {editShop.status === 'Active' ? '✓ Verified customer leads access' : '⏳ Awaiting admin approval'}
                  </span>
                </label>
              </div>

              <div className="mt-1">
                <label className="text-xs font-bold text-slate-400 flex items-center justify-between">
                  <span>Plan Validity / Expiry Date</span>
                  <span className="text-emerald-500 font-semibold">1 Month (30 Days)</span>
                </label>
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <div>
                    <span className="text-[11px] text-slate-400 font-medium mb-1 block">Pick Calendar Date:</span>
                    <input
                      type="date"
                      className="!h-10 !w-full rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)] text-xs cursor-pointer px-2.5 py-2"
                      value={toDateInputValue(editShop.expiry || addDaysToNowFormatted(30))}
                      onChange={(e) => {
                        const formatted = formatDateFromPicker(e.target.value);
                        if (formatted) setEditShop({ ...editShop, expiry: formatted });
                      }}
                      title="Select date on calendar"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 font-medium mb-1 block">Formatted Expiry Text:</span>
                    <input
                      type="text"
                      className="!h-10 !w-full rounded-lg border border-[var(--border)] bg-[var(--bg-input)] text-[var(--text-primary)] text-xs font-semibold px-3 py-2"
                      placeholder={addDaysToNowFormatted(30)}
                      value={editShop.expiry || addDaysToNowFormatted(30)}
                      onChange={(e) => setEditShop({ ...editShop, expiry: e.target.value })}
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 m-0 mt-1.5 flex items-center gap-1">
                  <span>📅</span> Sets expiration date for customer leads access.
                </p>
              </div>

              <div className="p-3 rounded-lg border border-[var(--border)] bg-[var(--bg-surface-2)] mt-1">
                <p className="text-xs text-slate-400 m-0">
                  Plan Quota: <strong>{editShop.leadLimit !== undefined && editShop.leadLimit !== null ? editShop.leadLimit : (plans.find(p => p.id === editShop.plan)?.leadLimit ?? (editShop.plan === 'pro' ? 9 : editShop.plan === 'starter' ? 7 : editShop.plan === 'basic' ? 5 : 3))} Leads</strong> (Fixed by {(editShop.plan || 'Free').toUpperCase()} Plan) · Validity: <strong>({editShop.expiry || addDaysToNowFormatted(30)})</strong>
                </p>
                <p className="text-xs text-slate-400 m-0 mt-1">
                  {editShop.status === 'Active'
                    ? 'Active plan is locked. Admin can update expiry validity or revoke access.'
                    : 'Once approve permission is granted, technician will receive access to customer leads.'}
                </p>
              </div>
            </div>

            <div className="as-modal-foot mt-5 pt-4 border-t border-[var(--border)]">
              {confirmDeleteShop ? (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full p-3 rounded-xl bg-rose-500/10 border border-rose-500/30">
                  <div className="flex items-center gap-2 text-xs text-rose-400 font-semibold">
                    <Icon size={16}>{ICONS.trash}</Icon>
                    <span>Permanently delete this shop subscription &amp; customer leads access?</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[var(--bg-surface-2)] text-[var(--text-secondary)] hover:bg-[var(--border)] transition-colors cursor-pointer border border-[var(--border)]"
                      onClick={() => setConfirmDeleteShop(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer shadow-sm shadow-rose-900/30"
                      onClick={async () => {
                        await executeDeleteShop(editShop);
                      }}
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 w-full">
                  <button
                    type="button"
                    className="cursor-pointer h-10 px-3.5 text-xs font-semibold text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-xl transition-all inline-flex items-center gap-1.5"
                    onClick={() => setConfirmDeleteShop(true)}
                    title="Delete this subscribed shop"
                  >
                    <Icon size={14}>{ICONS.trash}</Icon>
                    <span>Delete Shop</span>
                  </button>

                  <div className="flex items-center gap-2.5">
                    {editShop.status === 'Active' ? (
                      <button
                        type="button"
                        className="cursor-pointer h-10 px-4 text-xs font-semibold text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-xl transition-all"
                        onClick={async () => {
                          await handleRevokeShop(editShop.id);
                        }}
                      >
                        Revoke Permission
                      </button>
                    ) : null}

                    <button
                      type="button"
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-xs font-bold text-white cursor-pointer transition-all hover:brightness-110 active:scale-95 shadow-md"
                      style={{
                        background: 'linear-gradient(135deg, #fb0d0d, #dc2626)',
                        boxShadow: '0 8px 18px -6px rgba(220, 38, 38, 0.55)',
                      }}
                      onClick={async () => {
                        const targetPlan = plans.find(p => p.id === editShop.plan);
                        const realLeadLimit = editShop.leadLimit !== undefined && editShop.leadLimit !== null
                          ? Number(editShop.leadLimit)
                          : (targetPlan?.leadLimit ?? (editShop.plan === 'pro' ? 9 : editShop.plan === 'starter' ? 7 : editShop.plan === 'basic' ? 5 : 3));
                        await handleApproveShop(editShop.id, {
                          plan: editShop.plan,
                          leadLimit: realLeadLimit,
                          expiry: editShop.expiry || addDaysToNowFormatted(30),
                        });
                        setEditShop(null);
                        setConfirmDeleteShop(false);
                      }}
                    >
                      <Icon size={16}>{ICONS.check}</Icon>
                      <span>{editShop.status === 'Active' ? 'Save & Update Expiry' : 'Give Approve Permission'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
