'use client';
import { cn } from '@/lib/utils';
import { MonitorStatus } from '@/types';

const colors: Record<MonitorStatus, string> = {
  up: 'bg-green-500',
  down: 'bg-red-500',
  degraded: 'bg-yellow-500',
  unknown: 'bg-gray-500',
};

export function StatusDot({ status, size = 'md' }: { status: MonitorStatus; size?: 'sm' | 'md' | 'lg' }) {
  const sizes = { sm: 'h-2 w-2', md: 'h-3 w-3', lg: 'h-4 w-4' };
  return (
    <span className="relative flex">
      <span className={cn('animate-ping absolute inline-flex h-full w-full rounded-full opacity-75', colors[status])} />
      <span className={cn('relative inline-flex rounded-full', sizes[size], colors[status])} />
    </span>
  );
}
