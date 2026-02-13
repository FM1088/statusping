import Link from 'next/link';
import { Activity, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

const plans = [
  {
    name: 'Free',
    price: '$0',
    desc: 'For personal projects',
    features: ['3 monitors', '5-minute checks', 'Public status page', 'Email alerts', '7-day data retention'],
    cta: 'Get Started Free',
  },
  {
    name: 'Starter',
    price: '$9',
    desc: 'For small teams',
    features: ['10 monitors', '1-minute checks', 'Custom domain', 'Webhook alerts', '90-day data retention', 'Priority support', 'Remove branding'],
    popular: true,
    cta: 'Start Free Trial',
  },
  {
    name: 'Pro',
    price: '$29',
    desc: 'For growing businesses',
    features: ['Unlimited monitors', '1-minute checks', 'API access', 'Team members', 'Slack integration', '1-year data retention', 'Custom branding', 'SMS alerts', 'Dedicated support'],
    cta: 'Start Free Trial',
  },
];

const comparison = [
  { feature: 'Monitors', free: '3', starter: '10', pro: 'Unlimited' },
  { feature: 'Check interval', free: '5 min', starter: '1 min', pro: '1 min' },
  { feature: 'Status page', free: '✓', starter: '✓', pro: '✓' },
  { feature: 'Custom domain', free: '—', starter: '✓', pro: '✓' },
  { feature: 'Email alerts', free: '✓', starter: '✓', pro: '✓' },
  { feature: 'Webhook alerts', free: '—', starter: '✓', pro: '✓' },
  { feature: 'Slack integration', free: '—', starter: '—', pro: '✓' },
  { feature: 'API access', free: '—', starter: '—', pro: '✓' },
  { feature: 'Team members', free: '1', starter: '1', pro: '5' },
  { feature: 'Data retention', free: '7 days', starter: '90 days', pro: '1 year' },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <nav className="flex items-center justify-between mb-16">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg">
            <Activity className="h-6 w-6 text-green-500" /> StatusPing
          </Link>
          <Link href="/auth"><Button size="sm">Sign In</Button></Link>
        </nav>

        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold mb-4">Simple, transparent pricing</h1>
          <p className="text-zinc-400 text-lg">Start free, scale as you grow. No hidden fees, no enterprise sales calls.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-20">
          {plans.map(plan => (
            <div key={plan.name} className={`rounded-xl border p-8 ${plan.popular ? 'border-green-500/50 bg-green-500/5 relative' : 'border-zinc-800 bg-zinc-900/30'}`}>
              {plan.popular && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-green-600 rounded-full text-xs font-semibold">Most Popular</div>}
              <h3 className="text-xl font-semibold">{plan.name}</h3>
              <p className="text-sm text-zinc-400 mt-1">{plan.desc}</p>
              <div className="my-6"><span className="text-5xl font-bold">{plan.price}</span><span className="text-zinc-400 text-lg">/mo</span></div>
              <ul className="space-y-3 mb-8">
                {plan.features.map(f => (
                  <li key={f} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-green-500 flex-shrink-0" /><span className="text-zinc-300">{f}</span>
                  </li>
                ))}
              </ul>
              <Link href="/auth">
                <Button className={`w-full ${plan.popular ? 'bg-green-600 hover:bg-green-700' : ''}`} variant={plan.popular ? 'default' : 'outline'} size="lg">
                  {plan.cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>

        {/* Comparison table */}
        <div className="mb-20">
          <h2 className="text-2xl font-bold text-center mb-8">Feature Comparison</h2>
          <div className="rounded-xl border border-zinc-800 overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/50">
                  <th className="text-left p-4 font-semibold">Feature</th>
                  <th className="p-4 font-semibold text-center">Free</th>
                  <th className="p-4 font-semibold text-center text-green-400">Starter</th>
                  <th className="p-4 font-semibold text-center">Pro</th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((row, i) => (
                  <tr key={row.feature} className={i < comparison.length - 1 ? 'border-b border-zinc-800/50' : ''}>
                    <td className="p-4 text-sm">{row.feature}</td>
                    <td className="p-4 text-sm text-center text-zinc-400">{row.free}</td>
                    <td className="p-4 text-sm text-center">{row.starter}</td>
                    <td className="p-4 text-sm text-center">{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* vs competitors */}
        <div className="text-center mb-20">
          <h2 className="text-2xl font-bold mb-4">Why StatusPing over Statuspage.io?</h2>
          <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto mt-8">
            <div className="p-6 rounded-xl border border-zinc-800">
              <div className="text-3xl font-bold text-green-400">10x</div>
              <p className="text-sm text-zinc-400 mt-1">cheaper than Statuspage.io</p>
            </div>
            <div className="p-6 rounded-xl border border-zinc-800">
              <div className="text-3xl font-bold text-green-400">2 min</div>
              <p className="text-sm text-zinc-400 mt-1">setup time, not 2 hours</p>
            </div>
            <div className="p-6 rounded-xl border border-zinc-800">
              <div className="text-3xl font-bold text-green-400">Free</div>
              <p className="text-sm text-zinc-400 mt-1">tier included forever</p>
            </div>
          </div>
        </div>

        <footer className="text-center text-sm text-zinc-600 pb-8">
          © {new Date().getFullYear()} StatusPing. All rights reserved.
        </footer>
      </div>
    </div>
  );
}
