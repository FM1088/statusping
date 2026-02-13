'use client';
import { Check } from '@/types';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { format } from 'date-fns';

export function ResponseChart({ checks }: { checks: Check[] }) {
  const data = checks.map(c => ({
    time: format(new Date(c.checked_at), 'HH:mm'),
    response_time: c.response_time || 0,
    status: c.status,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorRt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="time" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}ms`} />
          <Tooltip
            contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: 8 }}
            labelStyle={{ color: '#a1a1aa' }}
            itemStyle={{ color: '#22c55e' }}
            formatter={(value) => [`${value}ms`, 'Response Time']}
          />
          <Area type="monotone" dataKey="response_time" stroke="#22c55e" fillOpacity={1} fill="url(#colorRt)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
