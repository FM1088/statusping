export type MonitorType = 'http' | 'tcp' | 'dns';
export type MonitorStatus = 'up' | 'down' | 'degraded' | 'unknown';
export type IncidentStatus = 'investigating' | 'identified' | 'monitoring' | 'resolved';
export type CheckInterval = 60 | 300; // seconds

export interface Monitor {
  id: string;
  team_id: string;
  name: string;
  url: string;
  type: MonitorType;
  interval: CheckInterval;
  timeout: number;
  port?: number;
  expected_status?: number;
  status: MonitorStatus;
  last_checked_at: string | null;
  last_response_time: number | null;
  created_at: string;
  updated_at: string;
}

export interface Check {
  id: string;
  monitor_id: string;
  status: MonitorStatus;
  response_time: number | null;
  status_code: number | null;
  error: string | null;
  checked_at: string;
}

export interface Incident {
  id: string;
  team_id: string;
  monitor_id: string | null;
  title: string;
  status: IncidentStatus;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  monitor?: Monitor;
  updates?: IncidentUpdate[];
}

export interface IncidentUpdate {
  id: string;
  incident_id: string;
  status: IncidentStatus;
  message: string;
  created_at: string;
}

export interface Team {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  plan: 'free' | 'starter' | 'pro';
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  notification_email: boolean;
  notification_webhook: string | null;
  notification_slack: string | null;
  created_at: string;
  user_id: string;
}

export interface DailyUptime {
  date: string;
  status: 'up' | 'down' | 'degraded' | 'nodata';
  uptime_pct: number;
}
