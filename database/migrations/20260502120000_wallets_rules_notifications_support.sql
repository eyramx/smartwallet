-- Wallets (manual envelopes — no bank connection), category rules, transaction.wallet_id

CREATE TABLE IF NOT EXISTS public.wallets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL DEFAULT '#02C38E',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wallets_user_id ON public.wallets(user_id);

CREATE TABLE IF NOT EXISTS public.category_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  match_text text NOT NULL,
  match_mode text NOT NULL CHECK (match_mode IN ('contains', 'starts_with', 'equals')),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  priority integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_category_rules_user_id ON public.category_rules(user_id);
CREATE INDEX IF NOT EXISTS idx_category_rules_user_priority ON public.category_rules(user_id, priority DESC);

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS wallet_id uuid REFERENCES public.wallets(id) ON DELETE RESTRICT;

-- Backfill: one Main wallet per user who has none
INSERT INTO public.wallets (user_id, name, color)
SELECT u.id, 'Main', '#02C38E'
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM public.wallets w WHERE w.user_id = u.id);

UPDATE public.transactions t
SET wallet_id = (
  SELECT w.id FROM public.wallets w WHERE w.user_id = t.user_id ORDER BY w.created_at ASC LIMIT 1
)
WHERE t.wallet_id IS NULL;

ALTER TABLE public.transactions
  ALTER COLUMN wallet_id SET NOT NULL;

ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.category_rules ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'wallets' AND policyname = 'wallets_owner') THEN
    CREATE POLICY wallets_owner ON public.wallets
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'category_rules' AND policyname = 'category_rules_owner') THEN
    CREATE POLICY category_rules_owner ON public.category_rules
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.wallets;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;

  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.category_rules;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

-- New signups: default wallet alongside categories
CREATE OR REPLACE FUNCTION public.seed_default_categories_for_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
SET row_security = off
AS $$
BEGIN
  INSERT INTO public.wallets (user_id, name, color)
  VALUES (NEW.id, 'Main', '#02C38E');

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

-- Account deletion
CREATE OR REPLACE FUNCTION public.delete_my_account()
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

  DELETE FROM public.budgets WHERE user_id = v_user_id;
  DELETE FROM public.transactions WHERE user_id = v_user_id;
  DELETE FROM public.recurring_transactions WHERE user_id = v_user_id;
  DELETE FROM public.financial_goals WHERE user_id = v_user_id;
  DELETE FROM public.categorization_feedback WHERE user_id = v_user_id;
  DELETE FROM public.category_rules WHERE user_id = v_user_id;
  DELETE FROM public.categories WHERE user_id = v_user_id;
  DELETE FROM public.wallets WHERE user_id = v_user_id;

  DELETE FROM auth.users WHERE id = v_user_id;
END;
$$;
