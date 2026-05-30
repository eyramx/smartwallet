-- Manual balance top-ups / corrections per wallet (add money anytime).
-- Running balance = sum(adjustments) + sum(income txs) − sum(expense txs) per wallet.

CREATE TABLE IF NOT EXISTS public.wallet_balance_adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_id uuid NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount <> 0),
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wallet_balance_adj_user ON public.wallet_balance_adjustments(user_id);
CREATE INDEX IF NOT EXISTS idx_wallet_balance_adj_wallet ON public.wallet_balance_adjustments(wallet_id);

ALTER TABLE public.wallet_balance_adjustments ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'wallet_balance_adjustments'
      AND policyname = 'wallet_balance_adjustments_owner'
  ) THEN
    CREATE POLICY wallet_balance_adjustments_owner ON public.wallet_balance_adjustments
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.wallet_balance_adjustments;
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;

-- Account deletion: drop adjustments before wallets / transactions (explicit).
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

  DELETE FROM public.wallet_balance_adjustments WHERE user_id = v_user_id;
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
