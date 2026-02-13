import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { processMonitorCheck } from '@/lib/monitor';
import { Monitor } from '@/types';

export const maxDuration = 300; // 5 min max for Vercel
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = createServerClient();
  const now = new Date();

  // Get all monitors that need checking
  const { data: monitors, error } = await db.from('monitors').select('*');
  if (error || !monitors) {
    return NextResponse.json({ error: 'Failed to fetch monitors' }, { status: 500 });
  }

  const results = [];
  for (const monitor of monitors as Monitor[]) {
    // Check if it's time to check this monitor
    if (monitor.last_checked_at) {
      const lastCheck = new Date(monitor.last_checked_at);
      const elapsed = (now.getTime() - lastCheck.getTime()) / 1000;
      if (elapsed < monitor.interval) continue;
    }

    try {
      const result = await processMonitorCheck(monitor);
      results.push({ monitor: monitor.name, ...result });
    } catch (err: any) {
      results.push({ monitor: monitor.name, error: err.message });
    }
  }

  return NextResponse.json({ checked: results.length, results });
}
