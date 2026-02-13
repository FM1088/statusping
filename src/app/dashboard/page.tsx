'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { Monitor } from '@/types';
import { StatusDot } from '@/components/status-dot';
import { AddMonitorDialog } from '@/components/add-monitor-dialog';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trash2, Activity } from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';

export default function DashboardPage() {
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [teamId, setTeamId] = useState<string | null>(null);
  const supabase = createClient();

  const loadMonitors = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Get or create team
    let { data: team } = await supabase.from('teams').select('*').eq('user_id', user.id).single();
    if (!team) {
      const { data: newTeam } = await supabase.from('teams').insert({
        name: 'My Team',
        slug: user.id.slice(0, 8),
        user_id: user.id,
      }).select().single();
      team = newTeam;
    }
    if (team) {
      setTeamId(team.id);
      const { data } = await supabase.from('monitors').select('*').eq('team_id', team.id).order('created_at', { ascending: false });
      setMonitors(data || []);
    }
  }, [supabase]);

  useEffect(() => { loadMonitors(); }, [loadMonitors]);

  const addMonitor = async (data: { name: string; url: string; type: any; interval: number; port?: number }) => {
    if (!teamId) return;
    await supabase.from('monitors').insert({ ...data, team_id: teamId, status: 'unknown', timeout: 10 });
    loadMonitors();
  };

  const deleteMonitor = async (id: string) => {
    await supabase.from('monitors').delete().eq('id', id);
    loadMonitors();
  };

  const statusLabel = (s: string) => {
    const map: Record<string, string> = { up: 'Operational', down: 'Down', degraded: 'Degraded', unknown: 'Pending' };
    return map[s] || s;
  };

  const statusVariant = (s: string): 'default' | 'secondary' | 'destructive' | 'outline' => {
    if (s === 'up') return 'default';
    if (s === 'down') return 'destructive';
    return 'secondary';
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Monitors</h1>
          <p className="text-zinc-400 text-sm mt-1">{monitors.length} monitors configured</p>
        </div>
        <AddMonitorDialog onAdd={addMonitor} />
      </div>

      {monitors.length === 0 ? (
        <Card className="p-12 text-center bg-zinc-900/50 border-zinc-800">
          <Activity className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
          <h3 className="font-semibold text-lg mb-2">No monitors yet</h3>
          <p className="text-zinc-400 text-sm mb-6">Add your first monitor to start tracking uptime.</p>
          <AddMonitorDialog onAdd={addMonitor} />
        </Card>
      ) : (
        <div className="space-y-3">
          {monitors.map(m => (
            <Card key={m.id} className="p-4 bg-zinc-900/50 border-zinc-800 hover:bg-zinc-900/80 transition-colors">
              <div className="flex items-center justify-between">
                <Link href={`/dashboard/monitors/${m.id}`} className="flex items-center gap-4 flex-1 min-w-0">
                  <StatusDot status={m.status} />
                  <div className="min-w-0">
                    <div className="font-medium truncate">{m.name}</div>
                    <div className="text-xs text-zinc-500 truncate">{m.url}</div>
                  </div>
                </Link>
                <div className="flex items-center gap-3">
                  <Badge variant={statusVariant(m.status)} className="text-xs">
                    {statusLabel(m.status)}
                  </Badge>
                  {m.last_response_time !== null && (
                    <span className="text-xs text-zinc-400 hidden sm:inline">{m.last_response_time}ms</span>
                  )}
                  {m.last_checked_at && (
                    <span className="text-xs text-zinc-500 hidden md:inline">
                      {formatDistanceToNow(new Date(m.last_checked_at), { addSuffix: true })}
                    </span>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => deleteMonitor(m.id)} className="text-zinc-500 hover:text-red-400">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
