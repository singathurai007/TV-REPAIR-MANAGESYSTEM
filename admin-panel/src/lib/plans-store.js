import { promises as fs } from 'fs';
import path from 'path';

const FILE = path.join(process.cwd(), 'data', 'plans.json');

async function readAll() {
  try { return JSON.parse(await fs.readFile(FILE, 'utf8')); }
  catch { return []; }
}
async function writeAll(plans) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(plans, null, 2));
}

// keep only allowed fields, with the right types (never trust the browser)
function clean(input) {
  const out = {};
  if ('name' in input) out.name = String(input.name).trim().slice(0, 60);
  if ('tagline' in input) out.tagline = String(input.tagline).trim().slice(0, 120);
  if ('subtext' in input) out.subtext = String(input.subtext).trim().slice(0, 120);
  if ('monthlyPrice' in input) {
    const v = String(input.monthlyPrice).trim();
    out.monthlyPrice = v.startsWith('$') ? v : `$${v}`;
  }
  if ('yearlyPrice' in input) {
    const v = String(input.yearlyPrice).trim();
    out.yearlyPrice = v.startsWith('$') ? v : `$${v}`;
  }
  if ('originalPrice' in input) {
    const v = String(input.originalPrice).trim();
    out.originalPrice = v ? (v.startsWith('$') ? v : `$${v}`) : '';
  }
  if ('buttonText' in input) out.buttonText = String(input.buttonText).trim().slice(0, 30);
  if ('price' in input) out.price = Math.max(0, Number(input.price) || 0);
  if ('leads' in input) out.leads = String(input.leads).trim().slice(0, 20) || '0';
  if ('leadLimit' in input) out.leadLimit = Number(input.leadLimit) >= 0 ? Number(input.leadLimit) : 0;
  if ('unit' in input) out.unit = String(input.unit).trim().slice(0, 20);
  if ('features' in input) out.features = (Array.isArray(input.features) ? input.features : []).map((f) => String(f).trim()).filter(Boolean).slice(0, 20);
  if ('active' in input) out.active = Boolean(input.active);
  if ('popular' in input) out.popular = Boolean(input.popular);
  if ('icon' in input) out.icon = String(input.icon);
  if ('tone' in input) out.tone = String(input.tone);
  if ('sortOrder' in input) out.sortOrder = Number(input.sortOrder) || 0;
  return out;
}

export async function listPlans({ onlyActive = false } = {}) {
  const all = (await readAll()).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  return onlyActive ? all.filter((p) => p.active) : all;
}

export async function createPlan(input) {
  const all = await readAll();
  const data = clean(input);
  if (!data.name) throw new Error('Plan name is required');
  const plan = {
    icon: 'crown', tone: 'slate', popular: false, active: true, unit: 'per month', features: [],
    ...data,
    id: `plan-${Date.now()}`,
    sortOrder: data.sortOrder ?? (Math.max(0, ...all.map((p) => p.sortOrder ?? 0)) + 1),
  };
  await writeAll([...all, plan]);
  return plan;
}

export async function updatePlan(id, input) {
  const all = await readAll();
  const i = all.findIndex((p) => p.id === id);
  if (i < 0) return null;
  const data = clean(input);
  // only one plan can be "Most Popular"
  const next = all.map((p, n) => (n === i ? { ...p, ...data } : data.popular ? { ...p, popular: false } : p));
  await writeAll(next);
  return next[i];
}

export async function deletePlan(id) {
  const all = await readAll();
  if (!all.some((p) => p.id === id)) return false;
  await writeAll(all.filter((p) => p.id !== id));
  return true;
}