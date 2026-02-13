'use client';
import { DailyUptime } from '@/types';
import { format, subDays } from 'date-fns';

const statusColors = {
  up: 'bg-green-500 hover:bg-green-400',
  down: 'bg-red-500 hover:bg-red-400',
  degraded: 'bg-yellow-500 hover:bg-yellow-400',
  nodata: 'bg-zinc-700 hover:bg-zinc-600',
};

interface UptimeBarsProps {
  days: DailyUptime[];
  totalDays?: number;
}

export function UptimeBars({ days, totalDays = 90 }: UptimeBarsProps) {
  // Fill missing days with nodata
  const dayMap = new Map(days.map(d => [d.date, d]));
  const allDays: DailyUptime[] = [];
  for (let i = totalDays - 1; i >= 0; i--) {
    const date = format(subDays(new Date(), i), 'yyyy-MM-dd');
    allDays.push(dayMap.get(date) || { date, status: 'nodata', uptime_pct: 100 });
  }

  const overallUptime = days.length > 0
    ? (days.reduce((sum, d) => sum + d.uptime_pct, 0) / days.length).toFixed(2)
    : '100.00';

  return (
    <div>
      <div className="flex gap-[2px] items-end h-8">
        {allDays.map((day) => (
          <div
            key={day.date}
            className={`flex-1 min-w-[2px] rounded-sm h-full transition-colors ${statusColors[day.status]}`}
            title={`${day.date}: ${day.uptime_pct}% uptime`}
          />
        ))}
      </div>
      <div className="flex justify-between mt-1 text-xs text-zinc-500">
        <span>{totalDays} days ago</span>
        <span>{overallUptime}% uptime</span>
        <span>Today</span>
      </div>
    </div>
  );
}
