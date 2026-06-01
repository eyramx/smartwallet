-- Incremental migration (safe to run on existing DBs).
-- Ensures signup seed inserts succeed even when row-level security would otherwise block trigger inserts.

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
