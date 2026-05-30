-- Incremental migration (safe to run on existing DBs).
-- Lets the app backfill default categories when a user has zero rows (e.g. missed trigger).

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
