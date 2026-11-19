import { NextResponse } from 'next/server';
import { updatePlan, deletePlan } from '@/lib/plans-store';
import { isAdmin } from '@/lib/admin-guard';

async function update(req, { params }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { id } = await params;
  const plan = await updatePlan(id, await req.json());
  return plan ? NextResponse.json({ plan }) : NextResponse.json({ error: 'Not found' }, { status: 404 });
}
export const PUT = update;
export const PATCH = update;

export async function DELETE(_req, { params }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { id } = await params;
  return (await deletePlan(id)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Not found' }, { status: 404 });
}