-- Smart Wallet schema (non-destructive, idempotent)
-- Incremental updates for existing projects: apply database/migrations/*.sql in sort order.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  icon text NOT NULL,
  color text NOT NULL,
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  budget numeric NULL CHECK (budget IS NULL OR budget >= 0),
  is_custom boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id uuid NULL REFERENCES public.categories(id) ON DELETE SET NULL,
  amount numeric NOT NULL CHECK (amount >= 0),
  description text NOT NULL,
  date timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount >= 0),
  period text NOT NULL CHECK (period IN ('weekly', 'monthly')),
  alert_threshold numeric NOT NULL DEFAULT 80 CHECK (alert_threshold >= 0 AND alert_threshold <= 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, category_id, period)
);

CREATE TABLE IF NOT EXISTS public.financial_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  target_amount numeric NOT NULL CHECK (target_amount > 0),
  current_amount numeric NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  deadline timestamptz NULL,
  category text NULL,
  color text NULL,
  icon text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recurring_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id uuid NULL REFERENCES public.categories(id) ON DELETE SET NULL,
  description text NOT NULL,
  amount numeric NOT NULL CHECK (amount >= 0),
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  frequency text NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
  start_date timestamptz NOT NULL,
  end_date timestamptz NULL,
  is_active boolean NOT NULL DEFAULT true,
  last_processed timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.categorization_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  description text NOT NULL,
  predicted_category_name text NULL,
  predicted_category_id uuid NULL REFERENCES public.categories(id) ON DELETE SET NULL,
  selected_category_name text NOT NULL,
  selected_category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  prediction_source text NOT NULL CHECK (prediction_source IN ('rule', 'ai', 'fallback')),
  confidence numeric NOT NULL DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 1),
  reason text NULL,
  matched_keywords text[] NOT NULL DEFAULT '{}',
  was_corrected boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Helpful indexes
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);
CREATE INDEX IF NOT EXISTS idx_categories_user_type ON public.categories(user_id, type);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON public.transactions(user_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_category_id ON public.transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_budgets_user_id ON public.budgets(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_user_id ON public.financial_goals(user_id);
CREATE INDEX IF NOT EXISTS idx_recurring_user_id ON public.recurring_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON public.categorization_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON public.categorization_feedback(created_at DESC);

-- Enable RLS
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorization_feedback ENABLE ROW LEVEL SECURITY;

-- Policies (idempotent)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='categories' AND policyname='categories_owner') THEN
    CREATE POLICY categories_owner ON public.categories
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='transactions' AND policyname='transactions_owner') THEN
    CREATE POLICY transactions_owner ON public.transactions
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='budgets' AND policyname='budgets_owner') THEN
    CREATE POLICY budgets_owner ON public.budgets
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='financial_goals' AND policyname='goals_owner') THEN
    CREATE POLICY goals_owner ON public.financial_goals
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='recurring_transactions' AND policyname='recurring_owner') THEN
    CREATE POLICY recurring_owner ON public.recurring_transactions
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='categorization_feedback' AND policyname='feedback_owner') THEN
    CREATE POLICY feedback_owner ON public.categorization_feedback
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

-- Realtime publication
DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.categories;
  EXCEPTION WHEN duplicate_object THEN NULL; END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.transactions;
  EXCEPTION WHEN duplicate_object THEN NULL; END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.budgets;
  EXCEPTION WHEN duplicate_object THEN NULL; END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.financial_goals;
  EXCEPTION WHEN duplicate_object THEN NULL; END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.recurring_transactions;
  EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

-- Defaults for new users
CREATE OR REPLACE FUNCTION public.seed_default_categories_for_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
BEGIN
  INSERT INTO public.categories (user_id, name, icon, color, type, is_custom)
  VALUES
    (NEW.id, 'Salary', 'Wallet', '#10B981', 'income', false),
    (NEW.id, 'Freelance', 'Briefcase', '#22C55E', 'income', false),
    (NEW.id, 'Food', 'Utensils', '#F97316', 'expense', false),
    (NEW.id, 'Transport', 'Car', '#3B82F6', 'expense', false),
    (NEW.id, 'Rent', 'House', '#A855F7', 'expense', false),
    (NEW.id, 'Groceries', 'ShoppingBag', '#06B6D4', 'expense', false),
    (NEW.id, 'Entertainment', 'Film', '#EF4444', 'expense', false),
    (NEW.id, 'Savings', 'PiggyBank', '#14B8A6', 'expense', false);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_seed_categories ON auth.users;
CREATE TRIGGER on_auth_user_created_seed_categories
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.seed_default_categories_for_user();

-- Backfill defaults for accounts that never received seeded categories (RLS-safe via row_security off).
CREATE OR REPLACE FUNCTION public.ensure_default_categories()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF EXISTS (SELECT 1 FROM public.categories WHERE user_id = v_user_id LIMIT 1) THEN
    RETURN;
  END IF;

  INSERT INTO public.categories (user_id, name, icon, color, type, is_custom)
  VALUES
    (v_user_id, 'Salary', 'Wallet', '#10B981', 'income', false),
    (v_user_id, 'Freelance', 'Briefcase', '#22C55E', 'income', false),
    (v_user_id, 'Food', 'Utensils', '#F97316', 'expense', false),
    (v_user_id, 'Transport', 'Car', '#3B82F6', 'expense', false),
    (v_user_id, 'Rent', 'House', '#A855F7', 'expense', false),
    (v_user_id, 'Groceries', 'ShoppingBag', '#06B6D4', 'expense', false),
    (v_user_id, 'Entertainment', 'Film', '#EF4444', 'expense', false),
    (v_user_id, 'Savings', 'PiggyBank', '#14B8A6', 'expense', false);
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_default_categories() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ensure_default_categories() TO authenticated;

-- Account cleanup RPC used by app
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM public.budgets WHERE user_id = v_user_id;
  DELETE FROM public.transactions WHERE user_id = v_user_id;
  DELETE FROM public.recurring_transactions WHERE user_id = v_user_id;
  DELETE FROM public.financial_goals WHERE user_id = v_user_id;
  DELETE FROM public.categorization_feedback WHERE user_id = v_user_id;
  DELETE FROM public.categories WHERE user_id = v_user_id;

  DELETE FROM auth.users WHERE id = v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;
