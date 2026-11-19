import { NextResponse } from 'next/server';
import { listPlans, createPlan } from '@/lib/plans-store';
import { isAdmin } from '@/lib/admin-guard';

// export const dynamic = 'force-dynamic';

export async function GET() {
    if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    return NextResponse.json({ plans: await listPlans() });
}

export async function POST(req) {
    if (!(await isAdmin())) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    try {
        const plan = await createPlan(await req.json());
        return NextResponse.json({ plan }, { status: 201 });
    } catch (e) {
        return NextResponse.json({ error: e.message }, { status: 400 });
    }
}