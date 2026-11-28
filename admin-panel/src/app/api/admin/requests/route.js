import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const DATA_FILE = path.join(process.cwd(), 'data', 'subscription-requests.json');

async function readRequests() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function writeRequests(data) {
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

export async function GET() {
  const requests = await readRequests();
  return NextResponse.json({ requests });
}

export async function POST(req) {
  try {
    const body = await req.json();
    const requests = await readRequests();
    const updated = requests.map((r) => {
      if (r.id === body.id) {
        return { ...r, ...body };
      }
      return r;
    });
    await writeRequests(updated);
    return NextResponse.json({ success: true, requests: updated });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
