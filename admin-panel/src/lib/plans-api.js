const json = { 'Content-Type': 'application/json' };
const ok = async (r) => {
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Request failed');
  return r.json();
};

const BACKEND_URL = 'http://localhost:3000';

// PUBLIC plans
export const getPublicPlans = () =>
  fetch(`${BACKEND_URL}/subscriptions/plans`, { cache: 'no-store' })
    .then(ok)
    .then((d) => d.plans)
    .catch(() => fetch('/api/admin/plans', { cache: 'no-store' }).then(ok).then((d) => d.plans));

// ADMIN plans
export const getAdminPlans = () =>
  fetch(`${BACKEND_URL}/subscriptions/admin/plans`, { cache: 'no-store' })
    .then(ok)
    .then((d) => d.plans)
    .catch(() => fetch('/api/admin/plans', { cache: 'no-store' }).then(ok).then((d) => d.plans));

export const createPlan = (data) =>
  fetch(`${BACKEND_URL}/subscriptions/admin/plans`, { method: 'POST', headers: json, body: JSON.stringify(data) })
    .then(ok)
    .then((d) => d.plan)
    .catch(() => fetch('/api/admin/plans', { method: 'POST', headers: json, body: JSON.stringify(data) }).then(ok).then((d) => d.plan));

export const updatePlan = (id, data) =>
  fetch(`${BACKEND_URL}/subscriptions/admin/plans/${id}`, { method: 'PATCH', headers: json, body: JSON.stringify(data) })
    .then(ok)
    .then((d) => d.plan)
    .catch(() => fetch(`/api/admin/plans/${id}`, { method: 'PUT', headers: json, body: JSON.stringify(data) }).then(ok).then((d) => d.plan));

export const setPlanActive = (id, active) =>
  fetch(`${BACKEND_URL}/subscriptions/admin/plans/${id}`, { method: 'PATCH', headers: json, body: JSON.stringify({ active }) })
    .then(ok)
    .then((d) => d.plan)
    .catch(() => fetch(`/api/admin/plans/${id}`, { method: 'PATCH', headers: json, body: JSON.stringify({ active }) }).then(ok).then((d) => d.plan));

export const removePlan = (id) =>
  fetch(`${BACKEND_URL}/subscriptions/admin/plans/${id}`, { method: 'DELETE' })
    .then(ok)
    .catch(() => fetch(`/api/admin/plans/${id}`, { method: 'DELETE' }).then(ok));
