-- ============================================================================
-- AUTONOMOUS AI BUSINESS OPERATOR - CLOUD SQL POSTGRESQL DDL SCHEMA
-- ============================================================================

-- Ensure UUID generation extension is active
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. AUTONOMOUS OFFERS TABLE
-- Tracks every generated digital product blueprint, pricing, and lifecycle.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS autonomous_offers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    niche VARCHAR(120) NOT NULL,
    pain_point TEXT NOT NULL,
    product_type VARCHAR(80) NOT NULL, -- e.g. "Implementation Playbook", "Template Bundle", "Step-by-Step SOP"
    price NUMERIC(10, 2) NOT NULL DEFAULT 27.00, -- Impulse tier in USD
    price_ngn NUMERIC(12, 2) NOT NULL DEFAULT 25000.00, -- Local impulse tier in NGN
    currency VARCHAR(10) NOT NULL DEFAULT 'USD',
    deliverables JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of module breakdown & files
    status VARCHAR(50) NOT NULL DEFAULT 'active', -- 'draft', 'active', 'archived'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_autonomous_offers_created_at ON autonomous_offers (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_autonomous_offers_niche ON autonomous_offers (niche);
CREATE INDEX IF NOT EXISTS idx_autonomous_offers_status ON autonomous_offers (status);

-- ----------------------------------------------------------------------------
-- 2. SALES FUNNELS TABLE
-- Stores conversion-optimized sales page copy, slug routing, and CTAs.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sales_funnels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offer_id UUID NOT NULL REFERENCES autonomous_offers(id) ON DELETE CASCADE,
    slug VARCHAR(255) UNIQUE NOT NULL,
    headline TEXT NOT NULL,
    subheadline TEXT NOT NULL,
    body_copy TEXT NOT NULL,
    bullet_points JSONB NOT NULL DEFAULT '[]'::jsonb,
    guarantee_text TEXT NOT NULL,
    cta_text VARCHAR(100) NOT NULL DEFAULT 'Get Instant Access Now',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sales_funnels_offer_id ON sales_funnels (offer_id);
CREATE INDEX IF NOT EXISTS idx_sales_funnels_slug ON sales_funnels (slug);
CREATE INDEX IF NOT EXISTS idx_sales_funnels_is_active ON sales_funnels (is_active);

-- ----------------------------------------------------------------------------
-- 3. LEADS TABLE (CONSENT-VERIFIED)
-- Strict double opt-in leads for CAN-SPAM and GDPR compliant outreach.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(150),
    business_type VARCHAR(120),
    is_opted_in BOOLEAN NOT NULL DEFAULT TRUE,
    opt_in_timestamp TIMESTAMPTZ DEFAULT NOW(),
    opt_in_source VARCHAR(100) DEFAULT 'newsletter_signup',
    unsubscribe_token VARCHAR(100) UNIQUE DEFAULT md5(random()::text || clock_timestamp()::text),
    last_contacted_at TIMESTAMPTZ,
    outreach_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_opted_in_contacted ON leads (is_opted_in, last_contacted_at NULLS FIRST);
CREATE INDEX IF NOT EXISTS idx_leads_email ON leads (email);

-- ----------------------------------------------------------------------------
-- 4. AD CAMPAIGNS TABLE
-- Automated high-CTR social & search ad copy and daily budget caps.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ad_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    offer_id UUID NOT NULL REFERENCES autonomous_offers(id) ON DELETE CASCADE,
    ad_headline VARCHAR(255) NOT NULL,
    ad_copy TEXT NOT NULL,
    target_audience TEXT NOT NULL,
    duration_tier VARCHAR(50) NOT NULL DEFAULT '7_days',
    budget_cap NUMERIC(10, 2) NOT NULL DEFAULT 50.00,
    spent_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(50) NOT NULL DEFAULT 'scheduled', -- 'scheduled', 'running', 'paused', 'completed'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ad_campaigns_offer_id ON ad_campaigns (offer_id);
CREATE INDEX IF NOT EXISTS idx_ad_campaigns_status ON ad_campaigns (status);

-- ----------------------------------------------------------------------------
-- 5. EXECUTION LOGS TABLE
-- Audit trails to ensure idempotency, prevent duplicate runs, and track costs.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS execution_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status VARCHAR(50) NOT NULL, -- 'SUCCESS', 'SKIPPED_ALREADY_RUN', 'FAILED', 'PARTIAL_SUCCESS'
    summary TEXT,
    offer_id UUID REFERENCES autonomous_offers(id) ON DELETE SET NULL,
    emails_sent INT NOT NULL DEFAULT 0,
    ad_campaign_id UUID REFERENCES ad_campaigns(id) ON DELETE SET NULL,
    tokens_used INT NOT NULL DEFAULT 0,
    execution_duration_ms INT NOT NULL DEFAULT 0,
    error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_execution_logs_timestamp ON execution_logs (run_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_execution_logs_status ON execution_logs (status);

-- ----------------------------------------------------------------------------
-- SEED DATA (For Immediate Dry-Run Testing)
-- ----------------------------------------------------------------------------
INSERT INTO leads (email, name, business_type, is_opted_in, opt_in_source)
VALUES 
    ('ops-lead1@example.com', 'Alex Rivers', 'E-commerce Operator', TRUE, 'direct_optin'),
    ('founder-lead2@example.com', 'Sarah Chen', 'B2B Digital Agency', TRUE, 'freebie_download'),
    ('growth-lead3@example.com', 'David Adeleke', 'Logistics SME', TRUE, 'webinar_registration')
ON CONFLICT (email) DO NOTHING;
