-- =============================================================================
-- Nimjisima PostgreSQL Schema for Supabase
-- Naming convention: prefix tables by module (finance_*, stock_*, note_*)
-- Security: Row-Level Security (RLS) restricts every row to auth.uid() = user_id
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Finance Module: Monthly Budget Summary (Salary & Savings per Month)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.finance_monthly (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    month_year TEXT NOT NULL CHECK (month_year ~ '^\d{4}-(0[1-9]|1[0-2])$'),
    salary NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (salary >= 0),
    savings NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (savings >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    CONSTRAINT finance_monthly_user_month_unique UNIQUE (user_id, month_year)
);

CREATE INDEX IF NOT EXISTS idx_finance_monthly_user_month
    ON public.finance_monthly (user_id, month_year);

-- -----------------------------------------------------------------------------
-- 2. Finance Module: Monthly Expense Line Items
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.finance_expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    monthly_id UUID NOT NULL REFERENCES public.finance_monthly(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
    amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
    is_paid BOOLEAN NOT NULL DEFAULT FALSE,
    is_recurring BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_finance_expenses_monthly_id
    ON public.finance_expenses (monthly_id);

CREATE INDEX IF NOT EXISTS idx_finance_expenses_user_id
    ON public.finance_expenses (user_id);

CREATE INDEX IF NOT EXISTS idx_finance_expenses_recurring
    ON public.finance_expenses (user_id, is_recurring)
    WHERE is_recurring = TRUE;

-- If finance_expenses already exists in your Supabase project, run:
-- ALTER TABLE public.finance_expenses ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN NOT NULL DEFAULT FALSE;

-- -----------------------------------------------------------------------------
-- 3. Row-Level Security (RLS) Policies
-- -----------------------------------------------------------------------------
ALTER TABLE public.finance_monthly ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_expenses ENABLE ROW LEVEL SECURITY;

-- finance_monthly policies
DROP POLICY IF EXISTS "finance_monthly_select_own" ON public.finance_monthly;
CREATE POLICY "finance_monthly_select_own"
    ON public.finance_monthly
    FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "finance_monthly_insert_own" ON public.finance_monthly;
CREATE POLICY "finance_monthly_insert_own"
    ON public.finance_monthly
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "finance_monthly_update_own" ON public.finance_monthly;
CREATE POLICY "finance_monthly_update_own"
    ON public.finance_monthly
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "finance_monthly_delete_own" ON public.finance_monthly;
CREATE POLICY "finance_monthly_delete_own"
    ON public.finance_monthly
    FOR DELETE
    USING (auth.uid() = user_id);

-- finance_expenses policies
DROP POLICY IF EXISTS "finance_expenses_select_own" ON public.finance_expenses;
CREATE POLICY "finance_expenses_select_own"
    ON public.finance_expenses
    FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "finance_expenses_insert_own" ON public.finance_expenses;
CREATE POLICY "finance_expenses_insert_own"
    ON public.finance_expenses
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "finance_expenses_update_own" ON public.finance_expenses;
CREATE POLICY "finance_expenses_update_own"
    ON public.finance_expenses
    FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "finance_expenses_delete_own" ON public.finance_expenses;
CREATE POLICY "finance_expenses_delete_own"
    ON public.finance_expenses
    FOR DELETE
    USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- Future Modules Convention:
--   - Phase 2 (Trip):   trip_plans, trip_itinerary_items, trip_budgets
--   - Phase 3 (Notes):  note_pages, note_tags
--   - Phase 4 (Stocks): stock_portfolios, stock_holdings, stock_watchlist
--   - Phase 5 (AI):     ai_conversations, ai_messages
-- Always include user_id UUID REFERENCES auth.users(id) + RLS (auth.uid() = user_id).
-- -----------------------------------------------------------------------------
