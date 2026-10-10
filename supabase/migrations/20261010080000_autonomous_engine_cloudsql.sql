-- Migration: Autonomous Engine Cloud SQL & PostgreSQL Migration
-- Created: 2026-10-10
-- Sets up clients opt-in, sales_pages digital product, autonomous_runs, autonomous_settings, and atomic credit wallet procedures.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Clients Table Updates
ALTER TABLE public.clients 
    ADD COLUMN IF NOT EXISTS is_opted_in BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS last_contacted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS unsubscribe_token TEXT;

UPDATE public.clients 
SET unsubscribe_token = encode(gen_random_bytes(16), 'hex')
WHERE unsubscribe_token IS NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'clients_unsubscribe_token_key'
    ) THEN
        ALTER TABLE public.clients ADD CONSTRAINT clients_unsubscribe_token_key UNIQUE (unsubscribe_token);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_clients_optin_outreach 
    ON public.clients (user_id, is_opted_in, last_contacted_at NULLS FIRST);

-- 2. Sales Pages Updates
ALTER TABLE public.sales_pages 
    ADD COLUMN IF NOT EXISTS is_digital_product BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS product_type TEXT DEFAULT 'Implementation Playbook';

CREATE INDEX IF NOT EXISTS idx_sales_pages_slug ON public.sales_pages (slug);

-- 3. Ad Campaigns Updates
ALTER TABLE public.ad_campaigns 
    ADD COLUMN IF NOT EXISTS ad_copy TEXT,
    ADD COLUMN IF NOT EXISTS headline TEXT,
    ADD COLUMN IF NOT EXISTS offer_id UUID REFERENCES public.sales_pages(id) ON DELETE SET NULL;

-- 4. Autonomous Settings Table
CREATE TABLE IF NOT EXISTS public.autonomous_settings (
    user_id UUID PRIMARY KEY,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    run_frequency_hours INTEGER NOT NULL DEFAULT 24 CHECK (run_frequency_hours >= 1),
    max_daily_offers INTEGER NOT NULL DEFAULT 1 CHECK (max_daily_offers >= 1),
    max_emails_per_batch INTEGER NOT NULL DEFAULT 50 CHECK (max_emails_per_batch >= 1 AND max_emails_per_batch <= 500),
    ad_credit_budget_cap INTEGER NOT NULL DEFAULT 3 CHECK (ad_credit_budget_cap >= 0),
    target_niche TEXT DEFAULT 'Service-Based SMEs & Freelancers',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Autonomous Runs Table
CREATE TABLE IF NOT EXISTS public.autonomous_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    offer_id UUID REFERENCES public.sales_pages(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('in_progress', 'completed', 'failed', 'skipped')),
    pain_point_identified TEXT,
    product_created TEXT,
    sales_page_slug TEXT,
    leads_contacted_count INTEGER NOT NULL DEFAULT 0,
    ad_campaign_id UUID REFERENCES public.ad_campaigns(id) ON DELETE SET NULL,
    credits_used INTEGER NOT NULL DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_autonomous_runs_user_created 
    ON public.autonomous_runs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_autonomous_runs_status 
    ON public.autonomous_runs (status);

-- 6. Atomic Stored Function for Ad Credit Deduction
CREATE OR REPLACE FUNCTION public.deduct_autonomous_ad_credits(
    p_user_id UUID,
    p_credits INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_current_balance INTEGER;
    v_new_balance INTEGER;
BEGIN
    IF p_credits <= 0 THEN
        RETURN jsonb_build_object('success', true, 'credits_deducted', 0);
    END IF;

    SELECT balance INTO v_current_balance
    FROM public.credit_wallets
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error', 'Wallet not found for user');
    END IF;

    IF v_current_balance < p_credits THEN
        RETURN jsonb_build_object(
            'success', false, 
            'error', 'Insufficient funded credits balance', 
            'available', v_current_balance, 
            'required', p_credits
        );
    END IF;

    UPDATE public.credit_wallets
    SET balance = balance - p_credits,
        updated_at = now()
    WHERE user_id = p_user_id
    RETURNING balance INTO v_new_balance;

    RETURN jsonb_build_object(
        'success', true, 
        'credits_deducted', p_credits, 
        'remaining_funded_balance', v_new_balance
    );
END;
$$;

-- 7. Permissions and RLS
ALTER TABLE public.autonomous_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.autonomous_runs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autonomous_settings' AND policyname = 'Users manage own autonomous settings') THEN
        CREATE POLICY "Users manage own autonomous settings" 
            ON public.autonomous_settings FOR ALL TO authenticated 
            USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'autonomous_runs' AND policyname = 'Users view own autonomous runs') THEN
        CREATE POLICY "Users view own autonomous runs" 
            ON public.autonomous_runs FOR SELECT TO authenticated 
            USING (auth.uid() = user_id);
    END IF;
END $$;

GRANT ALL ON public.autonomous_settings TO authenticated;
GRANT ALL ON public.autonomous_settings TO service_role;
GRANT ALL ON public.autonomous_runs TO authenticated;
GRANT ALL ON public.autonomous_runs TO service_role;
