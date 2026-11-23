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
  localStorage.setItem('mechanic_plan', JSON.stringify(plan));
  sessionStorage.setItem('mechanic_plan', JSON.stringify(plan));
}
