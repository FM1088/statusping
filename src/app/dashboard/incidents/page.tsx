'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { Incident, IncidentUpdate, Monitor, IncidentStatus } from '@/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, AlertTriangle, CheckCircle2, Clock, Search } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

const statusColors: Record<string, string> = {
  investigating: 'bg-red-500/10 text-red-400 border-red-500/20',
  identified: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  monitoring: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
  resolved: 'bg-green-500/10 text-green-400 border-green-500/20',
};

const statusIcons: Record<string, any> = {
  investigating: AlertTriangle,
  identified: Search,
  monitoring: Clock,
  resolved: CheckCircle2,
};

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [updateOpen, setUpdateOpen] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [monitorId, setMonitorId] = useState('');
  const [updateStatus, setUpdateStatus] = useState<IncidentStatus>('investigating');
  const [updateMessage, setUpdateMessage] = useState('');
  const supabase = createClient();

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: team } = await supabase.from('teams').select('*').eq('user_id', user.id).single();
    if (!team) return;
    setTeamId(team.id);

    const { data: inc } = await supabase.from('incidents')
      .select('*, monitor:monitors(*), updates:incident_updates(*)')
      .eq('team_id', team.id)
      .order('created_at', { ascending: false });
    setIncidents(inc || []);

    const { data: mons } = await supabase.from('monitors').select('*').eq('team_id', team.id);
    setMonitors(mons || []);
  }, [supabase]);

  useEffect(() => { load(); }, [load]);

  const createIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId) return;
    await supabase.from('incidents').insert({
      team_id: teamId,
      monitor_id: monitorId || null,
      title,
      status: 'investigating',
    });
    setOpen(false);
    setTitle('');
    setMonitorId('');
    load();
  };

  const addUpdate = async (incidentId: string) => {
    await supabase.from('incident_updates').insert({
      incident_id: incidentId,
      status: updateStatus,
      message: updateMessage,
    });
    await supabase.from('incidents').update({
      status: updateStatus,
      ...(updateStatus === 'resolved' ? { resolved_at: new Date().toISOString() } : {}),
    }).eq('id', incidentId);
    setUpdateOpen(null);
    setUpdateStatus('investigating');
    setUpdateMessage('');
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Incidents</h1>
          <p className="text-zinc-400 text-sm mt-1">Manage and communicate service disruptions</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="h-4 w-4" /> New Incident</Button>
          </DialogTrigger>
          <DialogContent className="bg-zinc-900 border-zinc-800">
            <DialogHeader><DialogTitle>Create Incident</DialogTitle></DialogHeader>
            <form onSubmit={createIncident} className="space-y-4">
              <div>
                <Label>Title</Label>
                <Input value={title} onChange={e => setTitle(e.target.value)} required className="bg-zinc-800 border-zinc-700" placeholder="API degraded performance" />
              </div>
              <div>
                <Label>Affected Monitor (optional)</Label>
                <Select value={monitorId} onValueChange={setMonitorId}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700"><SelectValue placeholder="Select monitor" /></SelectTrigger>
                  <SelectContent>
                    {monitors.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full">Create Incident</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {incidents.length === 0 ? (
        <Card className="p-12 text-center bg-zinc-900/50 border-zinc-800">
          <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <h3 className="font-semibold text-lg mb-2">No incidents</h3>
          <p className="text-zinc-400 text-sm">All systems running smoothly.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {incidents.map(inc => {
            const Icon = statusIcons[inc.status] || AlertTriangle;
            return (
              <Card key={inc.id} className="p-6 bg-zinc-900/50 border-zinc-800">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-3">
                    <Icon className="h-5 w-5 mt-0.5 text-zinc-400" />
                    <div>
                      <h3 className="font-semibold">{inc.title}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge className={statusColors[inc.status]}>{inc.status}</Badge>
                        {inc.monitor && <span className="text-xs text-zinc-500">{inc.monitor.name}</span>}
                        <span className="text-xs text-zinc-500">{formatDistanceToNow(new Date(inc.created_at), { addSuffix: true })}</span>
                      </div>
                    </div>
                  </div>
                  {inc.status !== 'resolved' && (
                    <Button variant="outline" size="sm" onClick={() => setUpdateOpen(inc.id)}>Update</Button>
                  )}
                </div>

                {/* Timeline */}
                {inc.updates && inc.updates.length > 0 && (
                  <div className="ml-8 border-l border-zinc-800 pl-4 space-y-3">
                    {(inc.updates as IncidentUpdate[]).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).map(u => (
                      <div key={u.id}>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">{u.status}</Badge>
                          <span className="text-xs text-zinc-500">{format(new Date(u.created_at), 'MMM d, HH:mm')}</span>
                        </div>
                        <p className="text-sm text-zinc-300 mt-1">{u.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Update dialog inline */}
                {updateOpen === inc.id && (
                  <div className="mt-4 p-4 rounded-lg bg-zinc-800/50 space-y-3">
                    <Select value={updateStatus} onValueChange={v => setUpdateStatus(v as IncidentStatus)}>
                      <SelectTrigger className="bg-zinc-800 border-zinc-700"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="investigating">Investigating</SelectItem>
                        <SelectItem value="identified">Identified</SelectItem>
                        <SelectItem value="monitoring">Monitoring</SelectItem>
                        <SelectItem value="resolved">Resolved</SelectItem>
                      </SelectContent>
                    </Select>
                    <Textarea value={updateMessage} onChange={e => setUpdateMessage(e.target.value)} placeholder="Update message..." className="bg-zinc-800 border-zinc-700" />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => addUpdate(inc.id)}>Post Update</Button>
                      <Button size="sm" variant="ghost" onClick={() => setUpdateOpen(null)}>Cancel</Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
