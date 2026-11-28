const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export const FREE_PLAN = {
  id: 'free',
  name: 'Free',
  limit: 3,
};

export const PLANS = [
  FREE_PLAN,
  { id: 'basic', name: 'Basic', limit: 5 },
  { id: 'starter', name: 'Starter', limit: 7 },
  { id: 'pro', name: 'Pro', limit: 9 },
];

export function getMyPlan() {
  if (typeof window === 'undefined') return FREE_PLAN;
  try {
    const saved = localStorage.getItem('mechanic_plan') || sessionStorage.getItem('mechanic_plan');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed;
    }
  } catch {
    // fallback
  }
  return FREE_PLAN;
}

export function setMyPlan(plan) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('mechanic_plan', JSON.stringify(plan));
    sessionStorage.setItem('mechanic_plan', JSON.stringify(plan));
  } catch {
    // fallback
  }
}

/**
 * Fetches all platform customer leads, prioritizes the shop's local leads,
 * and splits them into UNLOCKED and LOCKED (blur type) based on the mechanic's plan limit.
 * - Free: 3 Unlocked, rest Locked
 * - Basic: 5 Unlocked, rest Locked
 * - Starter: 7 Unlocked, rest Locked
 * - Pro: 9 Unlocked, rest Locked
 */
export async function getMyLeads() {
  const parentShop = typeof window !== 'undefined'
    ? (sessionStorage.getItem('auth_parent_shop') || localStorage.getItem('auth_parent_shop') || '')
    : '';
  const email = parentShop || (typeof window !== 'undefined'
    ? (localStorage.getItem('auth_user_email') || sessionStorage.getItem('auth_user_email') || '')
    : '');
  const token = typeof window !== 'undefined'
    ? (sessionStorage.getItem('accessToken') || localStorage.getItem('accessToken') || '')
    : '';

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let plan = getMyPlan();
  let shopLeads = [];
  let allPlatformLeads = [];

  // 1. Fetch all customer leads available in the platform
  try {
    const allRes = await fetch(`${API_BASE}/bookings`, { cache: 'no-store' });
    if (allRes.ok) {
      const allData = await allRes.json();
      allPlatformLeads = Array.isArray(allData) ? allData : (allData?.leads || []);
    }
  } catch (err) {
    console.error('Failed to fetch all platform leads:', err);
  }

  // 2. If logged in, fetch the shop's specific prioritized leads & subscription details
  if (email) {
    try {
      const myRes = await fetch(`${API_BASE}/bookings/my-leads?email=${encodeURIComponent(email)}`, {
        headers,
        cache: 'no-store',
      });
      if (myRes.ok) {
        const myData = await myRes.json();
        shopLeads = Array.isArray(myData) ? myData : (myData?.leads || []);

        if (myData?.subscription?.leadLimit) {
          plan = {
            id: (myData.subscription.planName || 'Free').toLowerCase(),
            name: myData.subscription.planName || 'Free Plan',
            limit: Number(myData.subscription.leadLimit),
          };
          setMyPlan(plan);
        }
      }
    } catch (err) {
      console.error('Failed to fetch shop-specific leads:', err);
    }

    // 3. Check active subscription request for real-time lead quota & expiry set by Admin
    try {
      const reqRes = await fetch(
        `${API_BASE}/subscriptions/my-request?email=${encodeURIComponent(email)}`,
        { cache: 'no-store' }
      );
      if (reqRes.ok) {
        const reqData = await reqRes.json();
        const isReqExpired = Boolean(
          reqData?.request?.status === 'Expired' ||
            (() => {
              const exp = reqData?.request?.expiry;
              if (!exp || exp === '-' || exp.toLowerCase() === 'forever') return false;
              const d = new Date(exp);
              if (isNaN(d.getTime())) return false;
              if (!exp.includes(':')) {
                d.setHours(23, 59, 59, 999);
              }
              return Date.now() > d.getTime();
            })()
        );

        if (reqData?.request?.status === 'Active' && !isReqExpired) {
          const reqLimit =
            reqData.request.leadLimit !== undefined && reqData.request.leadLimit !== null
              ? Number(reqData.request.leadLimit)
              : reqData.request.plan === 'basic'
              ? 5
              : reqData.request.plan === 'starter'
              ? 7
              : reqData.request.plan === 'pro'
              ? 9
              : 3;

          plan = {
            id: (reqData.request.plan || 'free').toLowerCase(),
            name: reqData.request.plan ? `${reqData.request.plan.toUpperCase()} Plan` : plan.name,
            limit: reqLimit,
            expiry: reqData.request.expiry,
            isExpired: false,
          };
          setMyPlan(plan);
        } else if (isReqExpired) {
          plan = {
            ...plan,
            limit: 0,
            isExpired: true,
            expiry: reqData?.request?.expiry,
          };
        }
      }
    } catch {
      // ignore
    }
  }

  // 4. Combine: Local shop leads first, then all remaining platform leads
  const combinedRaw = [...shopLeads, ...allPlatformLeads];
  const seen = new Set();
  const uniqueLeads = [];

  for (const item of combinedRaw) {
    const cleanPhone = (item.mobile || item.phone || '').replace(/\D/g, '');
    const key = cleanPhone || `id-${item.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueLeads.push({
        id: item.id || `L-${1000 + uniqueLeads.length}`,
        name: item.name || item.fullName || 'Customer',
        phone: item.mobile || item.phone || '+91 98765 43210',
        area: item.area || 'Coimbatore',
        city: item.city || 'Coimbatore',
        ago: item.ago || 'Recent',
        status: item.status || 'New',
        brand: item.brand || 'Smart TV',
        service: item.service || item.serviceType || 'LED TV Repair',
        services: Array.isArray(item.services) && item.services.length > 0
          ? item.services
          : [item.service || item.serviceType || 'LED TV Repair'],
        issue: item.issue || item.issueDescription || 'TV display / power issue',
        date: item.prefDate || 'Today',
        time: item.prefTime || 'Flexible',
      });
    }
  }

  // 5. Slice strictly by Admin's plan limit
  const limit = plan.isExpired ? 0 : plan.limit == null ? Infinity : Number(plan.limit);
  const unlocked = plan.isExpired ? [] : Number.isFinite(limit) ? uniqueLeads.slice(0, limit) : uniqueLeads;
  const locked = plan.isExpired ? uniqueLeads : Number.isFinite(limit) ? uniqueLeads.slice(limit) : [];

  const userRole = typeof window !== 'undefined'
    ? (sessionStorage.getItem('auth_user_role') || localStorage.getItem('auth_user_role') || '')
    : '';
  const isStaff = userRole === 'TENANT_STAFF' || Boolean(parentShop);
  const resolvedRole = isStaff ? 'employee' : 'owner';

  return {
    role: resolvedRole,
    plan,
    leads: unlocked,
    locked,
  };
}

const getStoredEmail = () => {
  if (typeof window === 'undefined') return '';
  return (
    sessionStorage.getItem('auth_parent_shop') ||
    localStorage.getItem('auth_parent_shop') ||
    localStorage.getItem('auth_user_email') ||
    sessionStorage.getItem('auth_user_email') ||
    ''
  );
};

const DEFAULT_STATUSES = [
  { name: 'Contacted', rank: 1, used: 0 },
  { name: 'Booked', rank: 2, used: 0 },
  { name: 'Lead Success', rank: 3, used: 0 },
];

/**
 * Fetch shop-specific lead statuses
 */
export async function getStatuses() {
  const email = getStoredEmail();
  try {
    const res = await fetch(`${API_BASE}/shop-statuses?email=${encodeURIComponent(email)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) return data;
    }
  } catch (err) {
    console.error('Failed to get statuses:', err);
  }
  return DEFAULT_STATUSES;
}

/**
 * Add a new custom status for this shop
 */
export async function addStatus(name, rank) {
  const email = getStoredEmail();
  const res = await fetch(`${API_BASE}/shop-statuses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, name, rank }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to add status');
  }
  return data;
}

/**
 * Move or re-order status rank
 */
export async function moveStatus(name, rank) {
  const email = getStoredEmail();
  const res = await fetch(`${API_BASE}/shop-statuses/rank`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, name, rank }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to move status');
  }
  return data;
}

/**
 * Remove status (will fail if used by leads)
 */
export async function removeStatus(name) {
  const email = getStoredEmail();
  const res = await fetch(
    `${API_BASE}/shop-statuses/${encodeURIComponent(name)}?email=${encodeURIComponent(email)}`,
    {
      method: 'DELETE',
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || 'Failed to delete status');
  }
  return data;
}

/**
 * Update lead status on backend (e.g. 'Viewed', 'Booked', 'Contacted', etc.)
 */
export async function updateLeadStatus(id, status) {
  const cleanId = String(id).replace(/\D/g, '') || id;
  const res = await fetch(`${API_BASE}/bookings/${cleanId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.message || 'Failed to update lead status');
  }
  return true;
}

export const setLeadStatus = updateLeadStatus;
