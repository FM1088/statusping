-- StatusPing Database Schema
-- Run this in your Supabase SQL editor

-- Teams
CREATE TABLE teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'My Team',
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'starter', 'pro')),
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  notification_email BOOLEAN NOT NULL DEFAULT true,
  notification_webhook TEXT,
  notification_slack TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Monitors
CREATE TABLE monitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'http' CHECK (type IN ('http', 'tcp', 'dns')),
  interval INTEGER NOT NULL DEFAULT 300,
  timeout INTEGER NOT NULL DEFAULT 10,
  port INTEGER,
  expected_status INTEGER DEFAULT 200,
  status TEXT NOT NULL DEFAULT 'unknown' CHECK (status IN ('up', 'down', 'degraded', 'unknown')),
  last_checked_at TIMESTAMPTZ,
  last_response_time INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Checks (ping results)
CREATE TABLE checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  monitor_id UUID NOT NULL REFERENCES monitors(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('up', 'down', 'degraded', 'unknown')),
  response_time INTEGER,
  status_code INTEGER,
  error TEXT,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Incidents
CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  monitor_id UUID REFERENCES monitors(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'investigating' CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at TIMESTAMPTZ
);

-- Incident Updates
CREATE TABLE incident_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('investigating', 'identified', 'monitoring', 'resolved')),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Subscribers (for public status page)
CREATE TABLE subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  confirmed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(team_id, email)
);

-- Indexes for performance
CREATE INDEX idx_monitors_team_id ON monitors(team_id);
CREATE INDEX idx_checks_monitor_id ON checks(monitor_id);
CREATE INDEX idx_checks_checked_at ON checks(checked_at);
CREATE INDEX idx_checks_monitor_checked ON checks(monitor_id, checked_at);
CREATE INDEX idx_incidents_team_id ON incidents(team_id);
CREATE INDEX idx_incidents_monitor_id ON incidents(monitor_id);
CREATE INDEX idx_incident_updates_incident_id ON incident_updates(incident_id);

-- RLS Policies
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscribers ENABLE ROW LEVEL SECURITY;

-- Teams: users can only see their own
CREATE POLICY "Users can view own teams" ON teams FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own teams" ON teams FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own teams" ON teams FOR UPDATE USING (auth.uid() = user_id);

-- Monitors: users can manage monitors in their teams
CREATE POLICY "Users can view own monitors" ON monitors FOR SELECT USING (
  team_id IN (SELECT id FROM teams WHERE user_id = auth.uid())
);
CREATE POLICY "Users can insert monitors" ON monitors FOR INSERT WITH CHECK (
  team_id IN (SELECT id FROM teams WHERE user_id = auth.uid())
);
CREATE POLICY "Users can update own monitors" ON monitors FOR UPDATE USING (
  team_id IN (SELECT id FROM teams WHERE user_id = auth.uid())
);
CREATE POLICY "Users can delete own monitors" ON monitors FOR DELETE USING (
  team_id IN (SELECT id FROM teams WHERE user_id = auth.uid())
);

-- Checks: users can view checks for their monitors
CREATE POLICY "Users can view own checks" ON checks FOR SELECT USING (
  monitor_id IN (SELECT id FROM monitors WHERE team_id IN (SELECT id FROM teams WHERE user_id = auth.uid()))
);

-- Incidents: users can manage incidents in their teams
CREATE POLICY "Users can view own incidents" ON incidents FOR SELECT USING (
  team_id IN (SELECT id FROM teams WHERE user_id = auth.uid())
);
CREATE POLICY "Users can insert incidents" ON incidents FOR INSERT WITH CHECK (
  team_id IN (SELECT id FROM teams WHERE user_id = auth.uid())
);
CREATE POLICY "Users can update own incidents" ON incidents FOR UPDATE USING (
  team_id IN (SELECT id FROM teams WHERE user_id = auth.uid())
);

-- Incident updates
CREATE POLICY "Users can view own incident updates" ON incident_updates FOR SELECT USING (
  incident_id IN (SELECT id FROM incidents WHERE team_id IN (SELECT id FROM teams WHERE user_id = auth.uid()))
);
CREATE POLICY "Users can insert incident updates" ON incident_updates FOR INSERT WITH CHECK (
  incident_id IN (SELECT id FROM incidents WHERE team_id IN (SELECT id FROM teams WHERE user_id = auth.uid()))
);

-- Public access for status pages (read-only via slug)
CREATE POLICY "Public can view teams by slug" ON teams FOR SELECT USING (true);
CREATE POLICY "Public can view monitors" ON monitors FOR SELECT USING (true);
CREATE POLICY "Public can view checks" ON checks FOR SELECT USING (true);
CREATE POLICY "Public can view incidents" ON incidents FOR SELECT USING (true);
CREATE POLICY "Public can view incident updates" ON incident_updates FOR SELECT USING (true);

-- Subscribers
CREATE POLICY "Public can subscribe" ON subscribers FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can view own subscribers" ON subscribers FOR SELECT USING (
  team_id IN (SELECT id FROM teams WHERE user_id = auth.uid())
);
