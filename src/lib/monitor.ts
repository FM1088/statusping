import { Monitor, MonitorStatus, Check, Team, Incident } from '@/types';
import { createServerClient } from './supabase';
import { sendAllNotifications } from './notifications';
import * as net from 'net';
import * as dns from 'dns/promises';

interface CheckResult {
  status: MonitorStatus;
  response_time: number | null;
  status_code: number | null;
  error: string | null;
}

async function checkHttp(monitor: Monitor): Promise<CheckResult> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), monitor.timeout * 1000);
    const res = await fetch(monitor.url, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'follow',
    });
    clearTimeout(timeout);
    const responseTime = Date.now() - start;
    const isUp = res.status >= 200 && res.status < 400;
    return {
      status: isUp ? (responseTime > 2000 ? 'degraded' : 'up') : 'down',
      response_time: responseTime,
      status_code: res.status,
      error: isUp ? null : `HTTP ${res.status}`,
    };
  } catch (err: any) {
    return {
      status: 'down',
      response_time: Date.now() - start,
      status_code: null,
      error: err.message || 'Connection failed',
    };
  }
}

async function checkTcp(monitor: Monitor): Promise<CheckResult> {
  const start = Date.now();
  const port = monitor.port || 80;
  const host = new URL(monitor.url.startsWith('http') ? monitor.url : `http://${monitor.url}`).hostname;
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const timeout = setTimeout(() => {
      socket.destroy();
      resolve({ status: 'down', response_time: Date.now() - start, status_code: null, error: 'Timeout' });
    }, monitor.timeout * 1000);
    socket.connect(port, host, () => {
      clearTimeout(timeout);
      const responseTime = Date.now() - start;
      socket.destroy();
      resolve({ status: responseTime > 2000 ? 'degraded' : 'up', response_time: responseTime, status_code: null, error: null });
    });
    socket.on('error', (err) => {
      clearTimeout(timeout);
      resolve({ status: 'down', response_time: Date.now() - start, status_code: null, error: err.message });
    });
  });
}

async function checkDns(monitor: Monitor): Promise<CheckResult> {
  const start = Date.now();
  const hostname = monitor.url.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  try {
    await dns.resolve(hostname);
    const responseTime = Date.now() - start;
    return { status: responseTime > 2000 ? 'degraded' : 'up', response_time: responseTime, status_code: null, error: null };
  } catch (err: any) {
    return { status: 'down', response_time: Date.now() - start, status_code: null, error: err.message };
  }
}

export async function runCheck(monitor: Monitor): Promise<CheckResult> {
  switch (monitor.type) {
    case 'http': return checkHttp(monitor);
    case 'tcp': return checkTcp(monitor);
    case 'dns': return checkDns(monitor);
    default: return { status: 'down', response_time: null, status_code: null, error: 'Unknown monitor type' };
  }
}

export async function processMonitorCheck(monitor: Monitor) {
  const db = createServerClient();
  const result = await runCheck(monitor);

  // Store check
  await db.from('checks').insert({
    monitor_id: monitor.id,
    status: result.status,
    response_time: result.response_time,
    status_code: result.status_code,
    error: result.error,
    checked_at: new Date().toISOString(),
  });

  // Update monitor status
  const previousStatus = monitor.status;
  await db.from('monitors').update({
    status: result.status,
    last_checked_at: new Date().toISOString(),
    last_response_time: result.response_time,
  }).eq('id', monitor.id);

  // If status changed, trigger notification
  if (previousStatus !== result.status && previousStatus !== 'unknown') {
    await triggerNotification(monitor, previousStatus, result.status);
  }

  return result;
}

async function triggerNotification(monitor: Monitor, from: MonitorStatus, to: MonitorStatus) {
  const db = createServerClient();
  const { data: team } = await db.from('teams').select('*').eq('id', monitor.team_id).single();
  if (!team) return;

  let incident: Incident | undefined;

  // Auto-create incident if down
  if (to === 'down') {
    const { data: newIncident } = await db.from('incidents').insert({
      team_id: monitor.team_id,
      monitor_id: monitor.id,
      title: `${monitor.name} is down`,
      status: 'investigating',
    }).select().single();
    
    if (newIncident) {
      incident = newIncident as Incident;
    }
  }

  // Auto-resolve if back up
  if (from === 'down' && (to === 'up' || to === 'degraded')) {
    const { data: openIncidents } = await db.from('incidents')
      .select('*')
      .eq('monitor_id', monitor.id)
      .neq('status', 'resolved')
      .order('created_at', { ascending: false })
      .limit(1);
    if (openIncidents && openIncidents.length > 0) {
      await db.from('incidents').update({ status: 'resolved', resolved_at: new Date().toISOString() }).eq('id', openIncidents[0].id);
      await db.from('incident_updates').insert({
        incident_id: openIncidents[0].id,
        status: 'resolved',
        message: 'Service has recovered automatically.',
      });
      incident = { ...openIncidents[0], status: 'resolved' } as Incident;
    }
  }

  // Get user email for email notifications
  const { data: authUser } = await db.auth.admin.getUserById(team.user_id);
  const userEmail = authUser?.user?.email;

  // Send all notifications (email, webhook, slack)
  await sendAllNotifications(
    {
      monitor,
      team: team as Team,
      fromStatus: from,
      toStatus: to,
      incident,
    },
    userEmail
  );
}

export function calculateUptime(checks: Check[]): number {
  if (checks.length === 0) return 100;
  const upChecks = checks.filter(c => c.status === 'up' || c.status === 'degraded').length;
  return Math.round((upChecks / checks.length) * 10000) / 100;
}
