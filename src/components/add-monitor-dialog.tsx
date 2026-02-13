'use client';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';
import { MonitorType } from '@/types';

interface Props {
  onAdd: (data: { name: string; url: string; type: MonitorType; interval: number; port?: number }) => Promise<void>;
}

export function AddMonitorDialog({ onAdd }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState<MonitorType>('http');
  const [interval, setInterval] = useState('300');
  const [port, setPort] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onAdd({ name, url, type, interval: parseInt(interval), port: port ? parseInt(port) : undefined });
      setOpen(false);
      setName(''); setUrl(''); setType('http'); setInterval('300'); setPort('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2"><Plus className="h-4 w-4" /> Add Monitor</Button>
      </DialogTrigger>
      <DialogContent className="bg-zinc-900 border-zinc-800">
        <DialogHeader>
          <DialogTitle>Add Monitor</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Name</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="My API" required className="bg-zinc-800 border-zinc-700" />
          </div>
          <div>
            <Label>Type</Label>
            <Select value={type} onValueChange={v => setType(v as MonitorType)}>
              <SelectTrigger className="bg-zinc-800 border-zinc-700"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="http">HTTP(S)</SelectItem>
                <SelectItem value="tcp">TCP</SelectItem>
                <SelectItem value="dns">DNS</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>{type === 'dns' ? 'Hostname' : 'URL'}</Label>
            <Input value={url} onChange={e => setUrl(e.target.value)} placeholder={type === 'dns' ? 'example.com' : 'https://example.com'} required className="bg-zinc-800 border-zinc-700" />
          </div>
          {type === 'tcp' && (
            <div>
              <Label>Port</Label>
              <Input value={port} onChange={e => setPort(e.target.value)} placeholder="443" type="number" className="bg-zinc-800 border-zinc-700" />
            </div>
          )}
          <div>
            <Label>Check Interval</Label>
            <Select value={interval} onValueChange={setInterval}>
              <SelectTrigger className="bg-zinc-800 border-zinc-700"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="60">Every 1 minute</SelectItem>
                <SelectItem value="300">Every 5 minutes</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Adding...' : 'Add Monitor'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
