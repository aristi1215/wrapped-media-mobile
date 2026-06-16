-- ============================================================
-- Wrapped Media — Driver App: Initial Database Schema
-- ============================================================
-- Run this migration against your Supabase project via:
--   supabase db push
-- or paste directly into the Supabase SQL editor.

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";  -- For future spatial queries

-- ─────────────────────────────────────────────────────────────
-- ENUMS
-- ─────────────────────────────────────────────────────────────

CREATE TYPE driver_status AS ENUM ('pending', 'approved', 'rejected', 'suspended');
CREATE TYPE campaign_status AS ENUM ('draft', 'active', 'paused', 'completed');
CREATE TYPE driver_campaign_status AS ENUM ('assigned', 'wrapped', 'completed', 'removed');
CREATE TYPE wrap_type AS ENUM ('full', 'partial', 'tablet');

-- ─────────────────────────────────────────────────────────────
-- CLIENTS
-- ─────────────────────────────────────────────────────────────

CREATE TABLE clients (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_name  TEXT NOT NULL,
  contact_name  TEXT,
  contact_email TEXT,
  phone         TEXT,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────────────────────
-- DRIVERS
-- ─────────────────────────────────────────────────────────────

CREATE TABLE drivers (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name          TEXT NOT NULL,
  email              TEXT NOT NULL,
  phone              TEXT NOT NULL,
  city               TEXT NOT NULL,
  gig_platforms      TEXT[] NOT NULL DEFAULT '{}',
  vehicle_make       TEXT NOT NULL,
  vehicle_model      TEXT NOT NULL,
  vehicle_year       INT NOT NULL CHECK (vehicle_year >= 2010 AND vehicle_year <= 2030),
  vehicle_color      TEXT NOT NULL,
  vehicle_photo_url  TEXT,
  avg_daily_hours    INT NOT NULL DEFAULT 4 CHECK (avg_daily_hours >= 1 AND avg_daily_hours <= 12),
  status             driver_status NOT NULL DEFAULT 'pending',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id),
  UNIQUE(email)
);

CREATE INDEX idx_drivers_user_id ON drivers(user_id);
CREATE INDEX idx_drivers_status ON drivers(status);
CREATE INDEX idx_drivers_city ON drivers(city);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER drivers_updated_at
  BEFORE UPDATE ON drivers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─────────────────────────────────────────────────────────────
-- CAMPAIGNS
-- ─────────────────────────────────────────────────────────────

CREATE TABLE campaigns (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name                TEXT NOT NULL,
  brand_name          TEXT NOT NULL,
  client_id           UUID REFERENCES clients(id) ON DELETE SET NULL,
  cities              TEXT[] NOT NULL DEFAULT '{}',
  wrap_type           wrap_type NOT NULL DEFAULT 'full',
  start_date          DATE NOT NULL,
  end_date            DATE NOT NULL,
  driver_pay_monthly  NUMERIC(10, 2) NOT NULL DEFAULT 0,
  budget              NUMERIC(12, 2),
  impressions_per_km  INT NOT NULL DEFAULT 1000,
  description         TEXT,
  status              campaign_status NOT NULL DEFAULT 'draft',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_date > start_date)
);

CREATE INDEX idx_campaigns_status ON campaigns(status);
CREATE INDEX idx_campaigns_cities ON campaigns USING GIN(cities);

-- ─────────────────────────────────────────────────────────────
-- DRIVER–CAMPAIGN JOIN TABLE
-- ─────────────────────────────────────────────────────────────

CREATE TABLE driver_campaigns (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id    UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  campaign_id  UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  status       driver_campaign_status NOT NULL DEFAULT 'assigned',
  assigned_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE(driver_id, campaign_id)
);

CREATE INDEX idx_driver_campaigns_driver_id ON driver_campaigns(driver_id);
CREATE INDEX idx_driver_campaigns_campaign_id ON driver_campaigns(campaign_id);
CREATE INDEX idx_driver_campaigns_status ON driver_campaigns(status);

-- ─────────────────────────────────────────────────────────────
-- GPS SESSIONS
-- ─────────────────────────────────────────────────────────────

CREATE TABLE gps_sessions (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id            UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  campaign_id          UUID REFERENCES campaigns(id) ON DELETE SET NULL,
  started_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at             TIMESTAMPTZ,
  total_km             NUMERIC(10, 3) NOT NULL DEFAULT 0,
  total_points         INT NOT NULL DEFAULT 0,
  estimated_impressions INT NOT NULL DEFAULT 0
);

CREATE INDEX idx_gps_sessions_driver_id ON gps_sessions(driver_id);
CREATE INDEX idx_gps_sessions_campaign_id ON gps_sessions(campaign_id);
CREATE INDEX idx_gps_sessions_started_at ON gps_sessions(started_at);

-- ─────────────────────────────────────────────────────────────
-- GPS POINTS
-- ─────────────────────────────────────────────────────────────

CREATE TABLE gps_points (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id   UUID NOT NULL REFERENCES gps_sessions(id) ON DELETE CASCADE,
  driver_id    UUID NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  lat          DOUBLE PRECISION NOT NULL,
  lng          DOUBLE PRECISION NOT NULL,
  speed_kmh    NUMERIC(6, 2) NOT NULL DEFAULT 0,
  accuracy_m   NUMERIC(8, 2) NOT NULL DEFAULT 0,
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_gps_points_session_id ON gps_points(session_id);
CREATE INDEX idx_gps_points_driver_id ON gps_points(driver_id);
CREATE INDEX idx_gps_points_recorded_at ON gps_points(recorded_at);

-- ─────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY (RLS)
-- ─────────────────────────────────────────────────────────────

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE gps_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE gps_points ENABLE ROW LEVEL SECURITY;

-- Drivers: each driver can only see and modify their own record
CREATE POLICY "drivers_select_own" ON drivers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "drivers_insert_own" ON drivers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "drivers_update_own" ON drivers
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Campaigns: approved drivers can see active campaigns in their city
CREATE POLICY "campaigns_select_approved_drivers" ON campaigns
  FOR SELECT USING (
    status = 'active' AND
    EXISTS (
      SELECT 1 FROM drivers
      WHERE drivers.user_id = auth.uid()
        AND drivers.status = 'approved'
        AND drivers.city = ANY(campaigns.cities)
    )
  );

-- Driver campaigns: drivers can see their own campaign assignments
CREATE POLICY "driver_campaigns_select_own" ON driver_campaigns
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM drivers
      WHERE drivers.id = driver_campaigns.driver_id
        AND drivers.user_id = auth.uid()
    )
  );

CREATE POLICY "driver_campaigns_insert_own" ON driver_campaigns
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM drivers
      WHERE drivers.id = driver_campaigns.driver_id
        AND drivers.user_id = auth.uid()
    )
  );

CREATE POLICY "driver_campaigns_update_own" ON driver_campaigns
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM drivers
      WHERE drivers.id = driver_campaigns.driver_id
        AND drivers.user_id = auth.uid()
    )
  );

-- GPS Sessions: drivers manage their own sessions
CREATE POLICY "gps_sessions_select_own" ON gps_sessions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM drivers
      WHERE drivers.id = gps_sessions.driver_id
        AND drivers.user_id = auth.uid()
    )
  );

CREATE POLICY "gps_sessions_insert_own" ON gps_sessions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM drivers
      WHERE drivers.id = gps_sessions.driver_id
        AND drivers.user_id = auth.uid()
    )
  );

CREATE POLICY "gps_sessions_update_own" ON gps_sessions
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM drivers
      WHERE drivers.id = gps_sessions.driver_id
        AND drivers.user_id = auth.uid()
    )
  );

-- GPS Points: drivers write their own points
CREATE POLICY "gps_points_select_own" ON gps_points
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM drivers
      WHERE drivers.id = gps_points.driver_id
        AND drivers.user_id = auth.uid()
    )
  );

CREATE POLICY "gps_points_insert_own" ON gps_points
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM drivers
      WHERE drivers.id = gps_points.driver_id
        AND drivers.user_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────────
-- STORAGE BUCKET
-- ─────────────────────────────────────────────────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'vehicle-photos',
  'vehicle-photos',
  false,
  10485760,  -- 10 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
);

-- Allow authenticated drivers to upload their own vehicle photos
CREATE POLICY "vehicle_photos_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'vehicle-photos' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "vehicle_photos_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'vehicle-photos' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- ─────────────────────────────────────────────────────────────
-- SEED DATA — Sample campaigns for demo
-- ─────────────────────────────────────────────────────────────

INSERT INTO clients (id, company_name, contact_name, contact_email) VALUES
  ('11111111-0000-0000-0000-000000000001', 'Wendy''s Canada', 'Marketing Team', 'marketing@wendys.ca'),
  ('11111111-0000-0000-0000-000000000002', 'WestJet Airlines', 'Media Buyer', 'media@westjet.com'),
  ('11111111-0000-0000-0000-000000000003', 'Walmart Canada', 'Brand Team', 'brand@walmart.ca');

INSERT INTO campaigns (id, name, brand_name, client_id, cities, wrap_type, start_date, end_date, driver_pay_monthly, impressions_per_km, description, status) VALUES
  (
    'aaaaaaaa-0000-0000-0000-000000000001',
    'Wendy''s Summer Drive',
    'Wendy''s',
    '11111111-0000-0000-0000-000000000001',
    ARRAY['Calgary', 'Edmonton', 'Red Deer'],
    'full',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '90 days',
    400.00,
    1200,
    'Full vehicle wrap campaign for Wendy''s summer promotion across Alberta markets.',
    'active'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000002',
    'WestJet YYC Launch',
    'WestJet',
    '11111111-0000-0000-0000-000000000002',
    ARRAY['Calgary', 'Airdrie'],
    'partial',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '60 days',
    250.00,
    800,
    'Partial wrap and rear window campaign to promote WestJet''s new Calgary routes.',
    'active'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000003',
    'Walmart Back to School',
    'Walmart',
    '11111111-0000-0000-0000-000000000003',
    ARRAY['Toronto', 'Mississauga', 'Brampton', 'Scarborough'],
    'full',
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '45 days',
    350.00,
    1000,
    'Full wrap campaign for Walmart''s back-to-school season across GTA markets.',
    'active'
  ),
  (
    'aaaaaaaa-0000-0000-0000-000000000004',
    'Smirnoff Weekend Drive',
    'Smirnoff',
    NULL,
    ARRAY['Vancouver', 'Burnaby', 'Surrey'],
    'full',
    CURRENT_DATE + INTERVAL '7 days',
    CURRENT_DATE + INTERVAL '37 days',
    300.00,
    1100,
    'Premium full wrap for Smirnoff''s new flavour launch across Metro Vancouver.',
    'active'
  );
