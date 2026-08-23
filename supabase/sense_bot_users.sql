-- Executar uma vez no Supabase: SQL Editor → New query → Run
-- Dashboard: https://supabase.com/dashboard → teu project → SQL Editor

CREATE TABLE IF NOT EXISTS public.sense_bot_users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member', -- member | vip | admin | manager | super_admin
  permissions JSONB NOT NULL DEFAULT '{"can_request_vip":false,"can_view_active_users":false,"can_manage_admins":false}'::jsonb,
  vip_approved_at TIMESTAMPTZ,
  vip_approved_by TEXT,
  vip_request JSONB,
  vip_revocation_request JSONB,
  last_login_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sense_bot_users_email_idx ON public.sense_bot_users (LOWER(email));
CREATE INDEX IF NOT EXISTS sense_bot_users_role_idx ON public.sense_bot_users (role);

ALTER TABLE public.sense_bot_users ENABLE ROW LEVEL SECURITY;

-- Migração (executar se a tabela já existir):
-- ALTER TABLE public.sense_bot_users ADD COLUMN IF NOT EXISTS vip_revocation_request JSONB;

DROP POLICY IF EXISTS "server_only" ON public.sense_bot_users;
CREATE POLICY "server_only" ON public.sense_bot_users FOR ALL USING (false);

-- Histórico SenseSpot (robô)
CREATE TABLE IF NOT EXISTS public.sense_spot_plays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  signal_id TEXT NOT NULL UNIQUE,
  game_id TEXT NOT NULL DEFAULT 'bac_bo',
  result TEXT NOT NULL CHECK (result IN ('green', 'loss')),
  entry_bet TEXT NOT NULL,
  bet_recommendation TEXT,
  result_value TEXT,
  sequence TEXT,
  entry_condition TEXT,
  current_gale INT NOT NULL DEFAULT 0,
  max_gales INT NOT NULL DEFAULT 3,
  tie_protection BOOLEAN NOT NULL DEFAULT false,
  scoreboard_green INT NOT NULL DEFAULT 0,
  scoreboard_red INT NOT NULL DEFAULT 0,
  win_rate NUMERIC,
  played_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sense_spot_plays_game_day_idx
  ON public.sense_spot_plays (game_id, played_at DESC);

ALTER TABLE public.sense_spot_plays ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "server_only" ON public.sense_spot_plays;
CREATE POLICY "server_only" ON public.sense_spot_plays FOR ALL USING (false);
