'use client';
import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { Team } from '@/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ExternalLink, Save } from 'lucide-react';

export default function SettingsPage() {
  const [team, setTeam] = useState<Team | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [webhook, setWebhook] = useState('');
  const [slack, setSlack] = useState('');
  const [emailNotif, setEmailNotif] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const supabase = createClient();

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: t } = await supabase.from('teams').select('*').eq('user_id', user.id).single();
    if (t) {
      setTeam(t);
      setName(t.name);
      setSlug(t.slug);
      setWebhook(t.notification_webhook || '');
      setSlack(t.notification_slack || '');
      setEmailNotif(t.notification_email);
    }
  }, [supabase]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!team) return;
    setSaving(true);
    await supabase.from('teams').update({
      name, slug,
      notification_webhook: webhook || null,
      notification_slack: slack || null,
      notification_email: emailNotif,
    }).eq('id', team.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-8">Settings</h1>

      <Card className="p-6 bg-zinc-900/50 border-zinc-800 space-y-6">
        <div>
          <h3 className="font-semibold mb-4">Team Settings</h3>
          <div className="space-y-4">
            <div>
              <Label>Team Name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} className="bg-zinc-800 border-zinc-700" />
            </div>
            <div>
              <Label>Status Page Slug</Label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-zinc-500">statusping.dev/status/</span>
                <Input value={slug} onChange={e => setSlug(e.target.value)} className="bg-zinc-800 border-zinc-700" />
              </div>
              {team && (
                <a href={`/status/${slug}`} target="_blank" className="text-xs text-green-400 hover:underline flex items-center gap-1 mt-1">
                  View public status page <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>

        <Separator className="bg-zinc-800" />

        <div>
          <h3 className="font-semibold mb-4">Notifications</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Email Notifications</Label>
                <p className="text-xs text-zinc-500">Get notified by email when a monitor goes down</p>
              </div>
              <Switch checked={emailNotif} onCheckedChange={setEmailNotif} />
            </div>
            <div>
              <Label>Webhook URL</Label>
              <Input value={webhook} onChange={e => setWebhook(e.target.value)} className="bg-zinc-800 border-zinc-700" placeholder="https://hooks.example.com/alerts" />
            </div>
            <div>
              <Label>Slack Webhook</Label>
              <Input value={slack} onChange={e => setSlack(e.target.value)} className="bg-zinc-800 border-zinc-700" placeholder="https://hooks.slack.com/services/..." />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={save} disabled={saving} className="gap-2 bg-green-600 hover:bg-green-700">
            <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Settings'}
          </Button>
          {saved && <span className="text-green-400 text-sm">Saved!</span>}
        </div>
      </Card>
    </div>
  );
}
