const json = { 'Content-Type': 'application/json' };
const ok = async (r) => {
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Request failed');
  return r.json();
};

// MECHANIC page
export const getPublicPlans = () => fetch('/api/plans', { cache: 'no-store' }).then(ok).then((d) => d.plans);

// ADMIN page
export const getAdminPlans = () => fetch('/api/admin/plans', { cache: 'no-store' }).then(ok).then((d) => d.plans);
export const createPlan = (data) => fetch('/api/admin/plans', { method: 'POST', headers: json, body: JSON.stringify(data) }).then(ok).then((d) => d.plan);
export const updatePlan = (id, data) => fetch(`/api/admin/plans/${id}`, { method: 'PUT', headers: json, body: JSON.stringify(data) }).then(ok).then((d) => d.plan);
export const setPlanActive = (id, active) => fetch(`/api/admin/plans/${id}`, { method: 'PATCH', headers: json, body: JSON.stringify({ active }) }).then(ok).then((d) => d.plan);
export const removePlan = (id) => fetch(`/api/admin/plans/${id}`, { method: 'DELETE' }).then(ok);