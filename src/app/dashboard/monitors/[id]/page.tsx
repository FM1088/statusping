'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { createClient } from '@/lib/supabase-browser';
import { Monitor, Check, Incident, DailyUptime } from '@/types';
import { StatusDot } from '@/components/status-dot';
import { UptimeBars } from '@/components/uptime-bars';
import { ResponseChart } from '@/components/response-chart';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Clock, Globe, Wifi } from 'lucide-react';
import Link from 'next/link';
import { format, subDays } from 'date-fns';

export default function MonitorDetailPage() {
  const { id } = useParams();
  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [checks, setChecks] = useState<Check[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [dailyUptime, setDailyUptime] = useState<DailyUptime[]>([]);
  const [period, setPeriod] = useState('24h');
  const supabase = createClient();

  useEffect(() => {
    const load = async () => {
      const { data: m } = await supabase.from('monitors').select('*').eq('id', id).single();
      setMonitor(m);

      const since = period === '24h' ? subDays(new Date(), 1) : period === '7d' ? subDays(new Date(), 7) : subDays(new Date(), 30);
      const { data: c } = await supabase.from('checks').select('*').eq('monitor_id', id)
        .gte('checked_at', since.toISOString()).order('checked_at', { ascending: true });
      setChecks(c || []);

      const { data: inc } = await supabase.from('incidents').select('*, updates:incident_updates(*)').eq('monitor_id', id)
        .order('created_at', { ascending: false }).limit(10);
      setIncidents(inc || []);

      // Calculate daily uptime from checks
      const { data: allChecks } = await supabase.from('checks').select('status,checked_at').eq('monitor_id', id)
        .gte('checked_at', subDays(new Date(), 90).toISOString());
      const byDay = new Map<string, { up: number; total: number }>();
      (allChecks || []).forEach(ch => {
        const day = format(new Date(ch.checked_at), 'yyyy-MM-dd');
        const entry = byDay.get(day) || { up: 0, total: 0 };
        entry.total++;
        if (ch.status === 'up' || ch.status === 'degraded') entry.up++;
        byDay.set(day, entry);
      });
      const daily: DailyUptime[] = Array.from(byDay.entries()).map(([date, { up, total }]) => {
        const pct = Math.round((up / total) * 10000) / 100;
        return { date, uptime_pct: pct, status: pct >= 99 ? 'up' : pct >= 95 ? 'degraded' : 'down' };
      });
      setDailyUptime(daily);
    };
    load();
  }, [id, period, supabase]);

  if (!monitor) return <div className="text-zinc-500 py-20 text-center">Loading...</div>;

  const uptime = checks.length > 0
    ? ((checks.filter(c => c.status === 'up' || c.status === 'degraded').length / checks.length) * 100).toFixed(2)
    : '100.00';
  const avgResponse = checks.length > 0
    ? Math.round(checks.reduce((sum, c) => sum + (c.response_time || 0), 0) / checks.filter(c => c.response_time).length)
    : 0;

  return (
    <div>
      <Link href="/dashboard" className="flex items-center gap-2 text-zinc-400 hover:text-white text-sm mb-6">
        <ArrowLeft className="h-4 w-4" /> Back to monitors
      </Link>

      <div className="flex items-start justify-between mb-8">
        <div className="flex items-center gap-4">
          <StatusDot status={monitor.status} size="lg" />
          <div>
            <h1 className="text-2xl font-bold">{monitor.name}</h1>
            <p className="text-sm text-zinc-400 flex items-center gap-2 mt-1">
              <Globe className="h-3 w-3" /> {monitor.url}
              <span className="text-zinc-600">•</span>
              <Clock className="h-3 w-3" /> Every {monitor.interval}s
              <span className="text-zinc-600">•</span>
              <Wifi className="h-3 w-3" /> {monitor.type.toUpperCase()}
            </p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <Card className="p-4 bg-zinc-900/50 border-zinc-800">
          <div className="text-sm text-zinc-400">Uptime</div>
          <div className="text-2xl font-bold text-green-400">{uptime}%</div>
        </Card>
        <Card className="p-4 bg-zinc-900/50 border-zinc-800">
          <div className="text-sm text-zinc-400">Avg Response</div>
          <div className="text-2xl font-bold">{avgResponse}ms</div>
        </Card>
        <Card className="p-4 bg-zinc-900/50 border-zinc-800">
          <div className="text-sm text-zinc-400">Checks</div>
          <div className="text-2xl font-bold">{checks.length}</div>
        </Card>
      </div>

      {/* Uptime bars */}
      <Card className="p-6 bg-zinc-900/50 border-zinc-800 mb-8">
        <h3 className="font-semibold mb-4">Uptime (90 days)</h3>
        <UptimeBars days={dailyUptime} />
      </Card>

      {/* Response time chart */}
      <Card className="p-6 bg-zinc-900/50 border-zinc-800 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Response Time</h3>
          <Tabs value={period} onValueChange={setPeriod}>
            <TabsList className="bg-zinc-800">
              <TabsTrigger value="24h">24h</TabsTrigger>
              <TabsTrigger value="7d">7d</TabsTrigger>
              <TabsTrigger value="30d">30d</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        {checks.length > 0 ? <ResponseChart checks={checks} /> : <p className="text-zinc-500 text-center py-12">No data yet</p>}
      </Card>

      {/* Incidents */}
      <Card className="p-6 bg-zinc-900/50 border-zinc-800">
        <h3 className="font-semibold mb-4">Recent Incidents</h3>
        {incidents.length === 0 ? (
          <p className="text-zinc-500 text-sm">No incidents recorded</p>
        ) : (
          <div className="space-y-3">
            {incidents.map(inc => (
              <div key={inc.id} className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50">
                <div>
                  <div className="font-medium text-sm">{inc.title}</div>
                  <div className="text-xs text-zinc-500">{format(new Date(inc.created_at), 'MMM d, yyyy HH:mm')}</div>
                </div>
                <Badge variant={inc.status === 'resolved' ? 'default' : 'destructive'}>{inc.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
