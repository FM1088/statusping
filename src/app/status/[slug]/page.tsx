'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase-browser';
import { Monitor, Incident, DailyUptime, Check } from '@/types';
import { UptimeBars } from '@/components/uptime-bars';
import { ResponseChart } from '@/components/response-chart';
import { Activity, CheckCircle2, AlertTriangle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { format, subDays, subHours } from 'date-fns';

const statusConfig = {
  up: { color: 'text-green-400', bg: 'bg-green-500', label: 'Operational' },
  down: { color: 'text-red-400', bg: 'bg-red-500', label: 'Down' },
  degraded: { color: 'text-yellow-400', bg: 'bg-yellow-500', label: 'Degraded' },
  unknown: { color: 'text-zinc-400', bg: 'bg-zinc-500', label: 'Unknown' },
};

interface MonitorWithUptime extends Monitor {
  dailyUptime: DailyUptime[];
  uptimePct: string;
  recentChecks: Check[];
  avgResponseTime: number | null;
}

export default function PublicStatusPage() {
  const { slug } = useParams();
  const [teamName, setTeamName] = useState('');
  const [monitors, setMonitors] = useState<MonitorWithUptime[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [overallStatus, setOverallStatus] = useState<'up' | 'degraded' | 'down'>('up');
  const [expandedMonitor, setExpandedMonitor] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data: team } = await supabase.from('teams').select('*').eq('slug', slug).single();
      if (!team) { setLoading(false); return; }
      setTeamName(team.name);

      const { data: mons } = await supabase.from('monitors').select('*').eq('team_id', team.id);
      if (!mons) { setLoading(false); return; }

      // Get checks for all monitors (90 days for uptime, 24h for response chart)
      const since90d = subDays(new Date(), 90).toISOString();
      const since24h = subHours(new Date(), 24).toISOString();
      const monitorData: MonitorWithUptime[] = await Promise.all(
        mons.map(async (m) => {
          // Get 90 days of checks for uptime calculation
          const { data: checks } = await supabase.from('checks').select('status,checked_at').eq('monitor_id', m.id)
            .gte('checked_at', since90d);
          
          // Get 24h of detailed checks for response time graph
          const { data: recentChecks } = await supabase.from('checks')
            .select('*')
            .eq('monitor_id', m.id)
            .gte('checked_at', since24h)
            .order('checked_at', { ascending: true });

          const byDay = new Map<string, { up: number; total: number }>();
          (checks || []).forEach(ch => {
            const day = format(new Date(ch.checked_at), 'yyyy-MM-dd');
            const e = byDay.get(day) || { up: 0, total: 0 };
            e.total++;
            if (ch.status === 'up' || ch.status === 'degraded') e.up++;
            byDay.set(day, e);
          });
          const dailyUptime: DailyUptime[] = Array.from(byDay.entries()).map(([date, { up, total }]) => {
            const pct = Math.round((up / total) * 10000) / 100;
            return { date, uptime_pct: pct, status: pct >= 99 ? 'up' : pct >= 95 ? 'degraded' : 'down' } as DailyUptime;
          });
          const totalChecks = (checks || []).length;
          const upChecks = (checks || []).filter(c => c.status === 'up' || c.status === 'degraded').length;
          const uptimePct = totalChecks > 0 ? ((upChecks / totalChecks) * 100).toFixed(2) : '100.00';
          
          // Calculate average response time from recent checks
          const responseTimes = (recentChecks || []).filter(c => c.response_time != null).map(c => c.response_time as number);
          const avgResponseTime = responseTimes.length > 0 
            ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
            : null;

          return { ...m, dailyUptime, uptimePct, recentChecks: recentChecks || [], avgResponseTime };
        })
      );
      setMonitors(monitorData);

      // Determine overall status
      if (monitorData.some(m => m.status === 'down')) setOverallStatus('down');
      else if (monitorData.some(m => m.status === 'degraded')) setOverallStatus('degraded');
      else setOverallStatus('up');

      // Active & recent incidents
      const { data: inc } = await supabase.from('incidents')
        .select('*, updates:incident_updates(*), monitor:monitors(name)')
        .eq('team_id', team.id)
        .order('created_at', { ascending: false })
        .limit(10);
      setIncidents(inc || []);
      setLoading(false);
    };
    load();

    // Auto-refresh every 30s
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [slug]);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-zinc-500">Loading...</div>;
  if (!teamName) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <XCircle className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
        <h1 className="text-xl font-semibold">Status page not found</h1>
      </div>
    </div>
  );

  const overallConfig = {
    up: { icon: CheckCircle2, label: 'All Systems Operational', color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
    degraded: { icon: AlertTriangle, label: 'Partial System Outage', color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20' },
    down: { icon: XCircle, label: 'Major System Outage', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
  };
  const overall = overallConfig[overallStatus];
  const OverallIcon = overall.icon;

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Activity className="h-6 w-6 text-green-500" />
            <h1 className="text-2xl font-bold">{teamName}</h1>
          </div>
        </div>

        {/* Overall Status */}
        <div className={`rounded-xl border p-6 mb-8 text-center ${overall.bg}`}>
          <OverallIcon className={`h-10 w-10 mx-auto mb-3 ${overall.color}`} />
          <h2 className={`text-xl font-semibold ${overall.color}`}>{overall.label}</h2>
          <p className="text-sm text-zinc-400 mt-1">Last updated {format(new Date(), 'MMM d, yyyy HH:mm')}</p>
        </div>

        {/* Monitors */}
        <div className="space-y-4 mb-8">
          {monitors.map(m => {
            const isExpanded = expandedMonitor === m.id;
            return (
              <div key={m.id} className="rounded-xl border border-zinc-800 bg-zinc-900/50 overflow-hidden">
                <button
                  onClick={() => setExpandedMonitor(isExpanded ? null : m.id)}
                  className="w-full p-5 text-left hover:bg-zinc-800/30 transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className={`h-2.5 w-2.5 rounded-full ${statusConfig[m.status].bg}`} />
                      <span className="font-medium">{m.name}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className={statusConfig[m.status].color}>{statusConfig[m.status].label}</span>
                      <span className="text-zinc-500">{m.uptimePct}%</span>
                      {m.avgResponseTime && <span className="text-zinc-500">{m.avgResponseTime}ms avg</span>}
                      {isExpanded ? <ChevronUp className="h-4 w-4 text-zinc-500" /> : <ChevronDown className="h-4 w-4 text-zinc-500" />}
                    </div>
                  </div>
                  <UptimeBars days={m.dailyUptime} />
                </button>
                
                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-5 pb-5 border-t border-zinc-800 pt-4">
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
                        <div className="text-2xl font-bold text-green-400">{m.uptimePct}%</div>
                        <div className="text-xs text-zinc-500">90-day uptime</div>
                      </div>
                      <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
                        <div className="text-2xl font-bold">{m.avgResponseTime || '—'}ms</div>
                        <div className="text-xs text-zinc-500">Avg response (24h)</div>
                      </div>
                      <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
                        <div className="text-2xl font-bold">{m.last_response_time || '—'}ms</div>
                        <div className="text-xs text-zinc-500">Last response</div>
                      </div>
                    </div>
                    
                    {m.recentChecks.length > 0 ? (
                      <div>
                        <h4 className="text-sm font-medium text-zinc-400 mb-2">Response Time (24h)</h4>
                        <ResponseChart checks={m.recentChecks} />
                      </div>
                    ) : (
                      <div className="text-center py-8 text-zinc-500">
                        No check data available yet
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Incidents */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-4">Recent Incidents</h3>
          {incidents.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 text-center">
              <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
              <p className="text-zinc-400 text-sm">No incidents in the past 90 days</p>
            </div>
          ) : (
            <div className="space-y-3">
              {incidents.map(inc => (
                <div key={inc.id} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-medium">{inc.title}</h4>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {format(new Date(inc.created_at), 'MMM d, yyyy HH:mm')}
                        {inc.monitor && ` • ${(inc.monitor as any).name}`}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      inc.status === 'resolved' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                    }`}>{inc.status}</span>
                  </div>
                  {inc.updates && (inc.updates as any[]).length > 0 && (
                    <div className="mt-3 border-l-2 border-zinc-800 pl-3 space-y-2">
                      {(inc.updates as any[]).sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map((u: any) => (
                        <div key={u.id} className="text-sm">
                          <span className="text-xs text-zinc-500">{format(new Date(u.created_at), 'HH:mm')} — <span className="capitalize">{u.status}</span></span>
                          <p className="text-zinc-300">{u.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center text-sm text-zinc-600">
          Powered by <a href="/" className="text-green-500 hover:underline">StatusPing</a>
        </div>
      </div>
    </div>
  );
}
