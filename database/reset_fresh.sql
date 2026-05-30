-- Destructive reset for a brand-new Smart Wallet environment.
-- Run this in Supabase SQL editor when you want to start over.

BEGIN;

-- Remove existing app objects
DROP TRIGGER IF EXISTS on_auth_user_created_seed_categories ON auth.users;
DROP FUNCTION IF EXISTS public.seed_default_categories_for_user();
DROP FUNCTION IF EXISTS public.ensure_default_categories();
DROP FUNCTION IF EXISTS public.delete_my_account();

DROP TABLE IF EXISTS public.budgets CASCADE;
DROP TABLE IF EXISTS public.transactions CASCADE;
DROP TABLE IF EXISTS public.recurring_transactions CASCADE;
DROP TABLE IF EXISTS public.financial_goals CASCADE;
DROP TABLE IF EXISTS public.categorization_feedback CASCADE;
DROP TABLE IF EXISTS public.categories CASCADE;

-- Optional: clear auth users too (uncomment if you want truly fresh auth)
-- DELETE FROM auth.users;

COMMIT;

-- Recreate schema, RLS, realtime, defaults, and RPCs
-- Copy/paste and run database/schema.sql immediately after this script.
