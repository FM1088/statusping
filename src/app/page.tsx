import Link from 'next/link';
import { Activity, Check, Shield, Zap, Globe, Bell, BarChart3, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

const features = [
  { icon: Globe, title: 'HTTP, TCP & DNS', desc: 'Monitor any endpoint. Check HTTP status, open ports, or DNS resolution.' },
  { icon: BarChart3, title: 'Beautiful Status Pages', desc: 'Professional public status pages with 90-day uptime history and incident timeline.' },
  { icon: Bell, title: 'Instant Alerts', desc: 'Get notified via email, webhook, or Slack when something goes down.' },
  { icon: Zap, title: '1-Minute Checks', desc: 'Know about outages before your users do. Checks as frequent as every minute.' },
  { icon: Shield, title: 'Incident Management', desc: 'Create, update, and resolve incidents with a full timeline for your users.' },
  { icon: Check, title: 'Simple & Affordable', desc: 'Starts free. No enterprise sales calls. Just sign up and add your first monitor.' },
];

const demoMonitors = [
  { name: 'API Server', status: 'up' as const, uptime: '99.98%', response: '45ms' },
  { name: 'Web Application', status: 'up' as const, uptime: '99.95%', response: '120ms' },
  { name: 'Database', status: 'up' as const, uptime: '100%', response: '12ms' },
  { name: 'CDN', status: 'degraded' as const, uptime: '99.87%', response: '890ms' },
];

const statusColors = { up: 'bg-green-500', down: 'bg-red-500', degraded: 'bg-yellow-500' };

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Nav */}
      <nav className="border-b border-zinc-800/50 backdrop-blur-sm fixed top-0 w-full z-50 bg-zinc-950/80">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg">
            <Activity className="h-6 w-6 text-green-500" /> StatusPing
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/pricing" className="text-zinc-400 hover:text-white text-sm">Pricing</Link>
            <Link href="/auth">
              <Button variant="outline" size="sm">Sign In</Button>
            </Link>
            <Link href="/auth">
              <Button size="sm" className="bg-green-600 hover:bg-green-700">Get Started Free</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-sm mb-6">
            <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" /></span>
            All systems operational
          </div>
          <h1 className="text-5xl sm:text-7xl font-bold tracking-tight bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-transparent">
            Beautiful Status Pages<br />That Build Trust
          </h1>
          <p className="mt-6 text-lg text-zinc-400 max-w-2xl mx-auto">
            Monitor your services, create stunning public status pages, and keep your users informed.
            Simpler and cheaper than Statuspage.io.
          </p>
          <div className="mt-8 flex gap-4 justify-center">
            <Link href="/auth">
              <Button size="lg" className="bg-green-600 hover:bg-green-700 gap-2">
                Start Free <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/status/demo">
              <Button size="lg" variant="outline">Live Demo</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Demo Status Page */}
      <section className="pb-20 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 sm:p-8 backdrop-blur">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-semibold text-white">Acme Corp Status</h3>
                <p className="text-sm text-zinc-400">Current status of all services</p>
              </div>
              <div className="flex items-center gap-2 text-green-400 text-sm font-medium">
                <span className="relative flex h-2.5 w-2.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" /><span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" /></span>
                All Systems Operational
              </div>
            </div>
            <div className="space-y-3">
              {demoMonitors.map(m => (
                <div key={m.name} className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50">
                  <div className="flex items-center gap-3">
                    <span className={`h-2.5 w-2.5 rounded-full ${statusColors[m.status]}`} />
                    <span className="font-medium text-sm">{m.name}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-zinc-400">
                    <span>{m.uptime}</span>
                    <span>{m.response}</span>
                  </div>
                </div>
              ))}
            </div>
            {/* Fake uptime bars */}
            <div className="mt-6">
              <div className="flex gap-[2px] h-6">
                {Array.from({ length: 90 }).map((_, i) => (
                  <div key={i} className={`flex-1 rounded-sm ${i === 67 ? 'bg-yellow-500' : i === 42 ? 'bg-red-500' : 'bg-green-500/80'}`} />
                ))}
              </div>
              <div className="flex justify-between mt-1 text-xs text-zinc-500">
                <span>90 days ago</span>
                <span>99.95% uptime</span>
                <span>Today</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4 border-t border-zinc-800/50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Everything you need to keep users informed</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {features.map(f => (
              <div key={f.title} className="p-6 rounded-xl border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-900/50 transition-colors">
                <f.icon className="h-8 w-8 text-green-500 mb-4" />
                <h3 className="font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-zinc-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing preview */}
      <section className="py-20 px-4 border-t border-zinc-800/50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Simple, transparent pricing</h2>
          <p className="text-zinc-400 mb-8">Start free, upgrade when you need more.</p>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: 'Free', price: '$0', features: ['3 monitors', '5-min checks', 'Public status page', 'Email alerts'] },
              { name: 'Starter', price: '$9', features: ['10 monitors', '1-min checks', 'Custom domain', 'Webhook alerts', 'Priority support'], popular: true },
              { name: 'Pro', price: '$29', features: ['Unlimited monitors', '1-min checks', 'API access', 'Team members', 'Slack integration', 'Custom branding'] },
            ].map(plan => (
              <div key={plan.name} className={`p-6 rounded-xl border ${plan.popular ? 'border-green-500/50 bg-green-500/5' : 'border-zinc-800 bg-zinc-900/30'} relative`}>
                {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-green-600 rounded-full text-xs font-medium">Popular</div>}
                <h3 className="font-semibold text-lg">{plan.name}</h3>
                <div className="my-4"><span className="text-4xl font-bold">{plan.price}</span><span className="text-zinc-400">/mo</span></div>
                <ul className="space-y-2 text-sm text-zinc-400">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-center gap-2"><Check className="h-4 w-4 text-green-500" />{f}</li>
                  ))}
                </ul>
                <Link href="/auth" className="block mt-6">
                  <Button className={`w-full ${plan.popular ? 'bg-green-600 hover:bg-green-700' : ''}`} variant={plan.popular ? 'default' : 'outline'}>
                    Get Started
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800/50 py-8 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-sm text-zinc-500">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-green-500" /> StatusPing
          </div>
          <p>© {new Date().getFullYear()} StatusPing. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
