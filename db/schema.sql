-- Family Safety Circle — application schema (runs on top of Floot's seeded
-- auth tables: users, sessions, user_passwords, login_attempts, password_reset_codes).

-- Enums
CREATE TYPE location_kind AS ENUM ('regular', 'sos', 'low_battery', 'checkin');
CREATE TYPE checkin_status AS ENUM ('pending', 'answered', 'declined', 'cancelled');

CREATE TABLE circles (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  admin_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  retention_days INTEGER NOT NULL DEFAULT 90,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE circle_members (
  id SERIAL PRIMARY KEY,
  circle_id INTEGER NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  relationship TEXT,
  sharing_enabled BOOLEAN NOT NULL DEFAULT false,
  sharing_until TIMESTAMPTZ,              -- time-boxed "watch me home" session
  consented_at TIMESTAMPTZ,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (circle_id, user_id)
);

CREATE INDEX idx_circle_members_circle ON circle_members(circle_id);
CREATE INDEX idx_circle_members_user ON circle_members(user_id);

CREATE TABLE locations (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  circle_id INTEGER NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  accuracy_meters DOUBLE PRECISION,
  battery_percent INTEGER,
  photo_url TEXT,
  kind location_kind NOT NULL DEFAULT 'regular',
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_locations_circle_recorded ON locations(circle_id, recorded_at DESC);
CREATE INDEX idx_locations_user_recorded ON locations(user_id, recorded_at DESC);
CREATE INDEX idx_locations_kind ON locations(circle_id, kind, recorded_at DESC);

-- Check-in requests (consensual pull): someone asks a member to share once.
CREATE TABLE checkin_requests (
  id SERIAL PRIMARY KEY,
  circle_id INTEGER NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
  requester_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message TEXT,
  status checkin_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ
);

CREATE INDEX idx_checkin_requests_target ON checkin_requests(target_user_id, status);
CREATE INDEX idx_checkin_requests_circle ON checkin_requests(circle_id, created_at DESC);

-- Location verification (risk signal). Raw IP is NOT stored, only coarse location.
CREATE TABLE verification_consents (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  withdrawn_at TIMESTAMPTZ,
  disclosure_version TEXT NOT NULL
);

CREATE INDEX idx_verification_consents_user ON verification_consents(user_id, granted_at DESC);

CREATE TABLE verification_events (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  circle_id INTEGER REFERENCES circles(id) ON DELETE SET NULL,
  consent_id INTEGER REFERENCES verification_consents(id) ON DELETE SET NULL,
  gps_latitude DOUBLE PRECISION NOT NULL,
  gps_longitude DOUBLE PRECISION NOT NULL,
  gps_accuracy_meters DOUBLE PRECISION,
  declared_latitude DOUBLE PRECISION,
  declared_longitude DOUBLE PRECISION,
  ip_latitude DOUBLE PRECISION,
  ip_longitude DOUBLE PRECISION,
  ip_city TEXT,
  ip_country TEXT,
  geocoded_road TEXT,
  geocoded_city TEXT,
  geocoded_state TEXT,
  geocoded_country TEXT,
  ip_distance_km DOUBLE PRECISION,
  declared_distance_km DOUBLE PRECISION,
  flagged BOOLEAN NOT NULL DEFAULT false,
  flag_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_verification_events_user ON verification_events(user_id, created_at DESC);
CREATE INDEX idx_verification_events_retention ON verification_events(created_at);
