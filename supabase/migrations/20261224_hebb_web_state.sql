-- Additive, non-destructive schema for the live Hebb web app (Free plan v1).
-- Preserves existing public.incidents (68 rows) and public.vault_config (1 row) untouched.

CREATE TABLE IF NOT EXISTS public.hebb_workspace (
  id text PRIMARY KEY DEFAULT 'default',
  active_habit_id text NOT NULL DEFAULT 'pornography',
  theme_pref text NOT NULL DEFAULT 'system' CHECK (theme_pref IN ('system', 'light', 'dark')),
  artwork text NOT NULL DEFAULT 'valley_path' CHECK (artwork IN ('valley_path', 'coastal_rail', 'neural_horizon')),
  plan_tier text NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'plus')),
  reviews_completed integer NOT NULL DEFAULT 0 CHECK (reviews_completed >= 0),
  store_diary_notes boolean NOT NULL DEFAULT true,
  crash_diagnostics boolean NOT NULL DEFAULT false,
  remind_weekly_review boolean NOT NULL DEFAULT false,
  stealth_notifications boolean NOT NULL DEFAULT true,
  remind_evening_check_in boolean NOT NULL DEFAULT false,
  habits_meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  protections jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.hebb_day_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id text NOT NULL,
  logical_date date NOT NULL,
  band text NOT NULL CHECK (band IN ('clean', 'amber', 'red', 'red_plus')),
  defended boolean NOT NULL DEFAULT false,
  urges_surfed integer NOT NULL DEFAULT 0 CHECK (urges_surfed >= 0),
  triggers text[] NOT NULL DEFAULT '{}',
  units integer,
  sleep_hours numeric(4,1),
  hour_logged integer,
  diary_note text,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  UNIQUE (habit_id, logical_date)
);

CREATE INDEX IF NOT EXISTS idx_hebb_day_logs_habit_date
  ON public.hebb_day_logs (habit_id, logical_date DESC);

ALTER TABLE public.hebb_workspace ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hebb_day_logs ENABLE ROW LEVEL SECURITY;

INSERT INTO public.hebb_workspace (id, plan_tier)
VALUES ('default', 'free')
ON CONFLICT (id) DO NOTHING;
