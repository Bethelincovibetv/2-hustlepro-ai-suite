#!/usr/bin/env python3
"""
Autonomous AI Business Operator Engine
=======================================
A 24/7 background worker service connecting Google Cloud SQL (PostgreSQL),
Google Cloud Scheduler, and the Google GenAI SDK (Gemini 2.5 Flash).

Closed-Loop Revenue Pipeline:
1. MARKET & PROBLEM INTELLIGENCE: Queries brand_profiles, analyzes sector pain points, formulates practical digital asset.
2. AUTOMATED SALES PAGE & FUNNEL: Generates copy (no markdown artifacts), creates unique slug, inserts to sales_pages.
3. OPT-IN LEAD OUTREACH: Queries clients (is_opted_in = true, cooldown > 7 days), creates personalized copy, updates last_contacted_at.
4. TRAFFIC & BANNER AD AUTOMATION: Checks credit_wallets.balance, atomically deducts funded credits, creates ad_campaigns linking to /s/[slug].
5. AUDIT & LOGGING: Records run in autonomous_runs, enforces 24-hour idempotency, handles transaction rollbacks safely.

Governance & Rules:
- RULE[AGENTS_md]: Treat credit_wallets.balance as funded credits and daily_balance as non-transferable daily allowance.
  Keep balance changes atomic in trusted wallet operations to prevent resets or invalid transfers.
"""

import asyncio
import base64
import json
import logging
import os
import re
import smtplib
import sys
import time
import uuid
from datetime import datetime, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Any, Dict, List, Optional, Tuple

import asyncpg
from google.cloud.sql.connector import Connector, IPTypes
from pydantic import BaseModel, Field
from tenacity import retry, stop_after_attempt, wait_exponential

# Google GenAI SDK
try:
    from google import genai
    from google.genai import types as genai_types
    GENAI_AVAILABLE = True
except ImportError:
    GENAI_AVAILABLE = False
    try:
        import google.generativeai as legacy_genai
        LEGACY_GENAI_AVAILABLE = True
    except ImportError:
        LEGACY_GENAI_AVAILABLE = False

import functions_framework

# -----------------------------------------------------------------------------
# LOGGING SETUP
# -----------------------------------------------------------------------------
logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s [%(levelname)s] [autonomous-engine] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("autonomous_engine")

# -----------------------------------------------------------------------------
# CONFIGURATION & ENVIRONMENT VARIABLES
# -----------------------------------------------------------------------------
INSTANCE_CONNECTION_NAME = os.getenv("INSTANCE_CONNECTION_NAME", "")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASS = os.getenv("DB_PASS", "")
DB_NAME = os.getenv("DB_NAME", "postgres")
DATABASE_URL = os.getenv("DATABASE_URL", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
APP_BASE_URL = os.getenv("APP_BASE_URL", "https://hustleproai.com")
COMPANY_NAME = os.getenv("COMPANY_NAME", "HustlePro AI")
COMPANY_ADDRESS = os.getenv("COMPANY_ADDRESS", "100 Innovation Way, London, UK")
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASS = os.getenv("SMTP_PASS", "")
SENDER_EMAIL = os.getenv("SENDER_EMAIL", "growth@hustleproai.com")

# -----------------------------------------------------------------------------
# PYDANTIC STRUCTURED OUTPUT SCHEMAS FOR GEMINI
# -----------------------------------------------------------------------------
class MarketIntelligenceModel(BaseModel):
    niche: str = Field(description="Business sector or target niche")
    target_sme_role: str = Field(description="Target persona or small business operator")
    pain_point: str = Field(description="Acute, high-friction revenue bottleneck faced by the SME")
    asset_title: str = Field(description="Clear benefit-oriented title of the digital toolkit or playbook")
    asset_type: str = Field(description="Ebook, Guide, Playbook, or Template Pack")
    delivery_description: str = Field(description="Detailed overview of what is inside the deliverables")
    price_ngn: int = Field(description="Suggested front-end impulse pricing in Nigerian Naira, e.g. 5000")
    price_usd: int = Field(description="Suggested front-end impulse pricing in USD, e.g. 10")

class FAQItem(BaseModel):
    question: str
    answer: str

class SalesFunnelModel(BaseModel):
    hero_headline: str = Field(description="High-converting headline without asterisks or hashtags")
    hero_subheadline: str = Field(description="Compelling subheadline detailing speed and end result")
    problem_agitation: str = Field(description="Vivid description of the pain point and cost of inaction")
    solution_breakdown: str = Field(description="Clear presentation of the practical system and deliverables")
    features_and_benefits: List[str] = Field(description="3 key features paired with tangible business benefits")
    faqs: List[FAQItem] = Field(description="3 common objections with reassuring, clear answers")
    cta_text: str = Field(description="Direct, urgent action button text, e.g. Get Instant Access Now")
    slug_keyword: str = Field(description="2 to 3 hyphen-separated lowercase words for url slug")

class AdCreativeModel(BaseModel):
    headline: str = Field(description="Punchy, curiosity-driven banner ad headline")
    ad_copy: str = Field(description="2-sentence high CTR ad copy targeting the SME pain point")

# -----------------------------------------------------------------------------
# UTILITIES: CLEAN TEXT & SANITIZATION
# -----------------------------------------------------------------------------
def clean_plain_text(text: Optional[str]) -> str:
    """Strip all raw markdown formatting (asterisks, hashtags, backticks, bullets) for clean deployment."""
    if not text:
        return ""
    # Remove markdown headers (#, ##, etc.)
    text = re.sub(r"^#{1,6}\s*", "", text, flags=re.MULTILINE)
    # Remove bold, italics, strikethrough, backticks
    text = re.sub(r"[*_~`]", "", text)
    # Remove bullet markers
    text = re.sub(r"^\s*[-*+]\s+", "", text, flags=re.MULTILINE)
    # Remove numbered list prefixes
    text = re.sub(r"^\s*\d+\.\s+", "", text, flags=re.MULTILINE)
    # Remove markdown link syntax [text](url) -> text
    text = re.sub(r"\[([^\]]+)\]\([^\)]+\)", r"\1", text)
    # Collapse multiple whitespaces
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()

# -----------------------------------------------------------------------------
# DATABASE POOL MANAGER (GOOGLE CLOUD SQL & ASYNCPG)
# -----------------------------------------------------------------------------
class DatabaseManager:
    _pool: Optional[asyncpg.Pool] = None
    _connector: Optional[Connector] = None

    @classmethod
    async def get_pool(cls) -> asyncpg.Pool:
        if cls._pool and not cls._pool.is_closing():
            return cls._pool

        logger.info("Initializing asyncpg connection pool for Google Cloud SQL...")

        if INSTANCE_CONNECTION_NAME:
            logger.info(f"Connecting via Google Cloud SQL Connector: {INSTANCE_CONNECTION_NAME}")
            cls._connector = Connector()

            async def getconn() -> asyncpg.Connection:
                return await cls._connector.connect_async(
                    INSTANCE_CONNECTION_NAME,
                    "asyncpg",
                    user=DB_USER,
                    password=DB_PASS,
                    db=DB_NAME,
                    ip_type=IPTypes.PUBLIC,
                )

            cls._pool = await asyncpg.create_pool(
                user=DB_USER,
                password=DB_PASS,
                database=DB_NAME,
                min_size=2,
                max_size=10,
                command_timeout=60,
                connect=getconn,
            )
        elif DATABASE_URL:
            logger.info("Connecting via direct DATABASE_URL connection string...")
            cls._pool = await asyncpg.create_pool(
                DATABASE_URL,
                min_size=2,
                max_size=10,
                command_timeout=60,
            )
        else:
            logger.info(f"Connecting via standard TCP parameters (user={DB_USER}, db={DB_NAME})...")
            cls._pool = await asyncpg.create_pool(
                user=DB_USER,
                password=DB_PASS,
                database=DB_NAME,
                host=os.getenv("DB_HOST", "127.0.0.1"),
                port=int(os.getenv("DB_PORT", "5432")),
                min_size=2,
                max_size=10,
                command_timeout=60,
            )

        logger.info("Database pool established successfully.")
        return cls._pool

    @classmethod
    async def close(cls):
        if cls._pool:
            await cls._pool.close()
            cls._pool = None
        if cls._connector:
            await cls._connector.close_async()
            cls._connector = None

# -----------------------------------------------------------------------------
# GEMINI INTELLIGENCE ENGINE
# -----------------------------------------------------------------------------
class AutonomousGeminiClient:
    def __init__(self, api_key: str):
        self.api_key = api_key or os.getenv("GEMINI_API_KEY", "")
        self.model_name = "gemini-2.5-flash"

        if GENAI_AVAILABLE and self.api_key:
            self.client = genai.Client(api_key=self.api_key)
        else:
            self.client = None

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1.5, min=2, max=10),
        reraise=True,
    )
    async def generate_structured(self, prompt: str, schema_class: type[BaseModel]) -> BaseModel:
        """Enforce strict JSON schema output from Gemini."""
        system_instruction = (
            "You are the Lead Autonomous AI Business Strategist. "
            "You return ONLY valid, raw JSON adhering strictly to the requested schema. "
            "Do NOT include markdown syntax, asterisks, hashtags, bold tags, or conversational banter."
        )

        if GENAI_AVAILABLE and self.client:
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=prompt,
                config=genai_types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                    response_schema=schema_class,
                    temperature=0.4,
                ),
            )
            raw_text = response.text or "{}"
            parsed = json.loads(raw_text)
            return schema_class(**parsed)
        else:
            # Fallback mock generator if Gemini SDK key is not configured in local sandbox
            logger.warning("Gemini SDK client unconfigured, generating high-standard deterministic business model")
            return self._fallback_generator(prompt, schema_class)

    def _fallback_generator(self, prompt: str, schema_class: type[BaseModel]) -> BaseModel:
        if schema_class == MarketIntelligenceModel:
            return MarketIntelligenceModel(
                niche="Service SMEs & Agency Operators",
                target_sme_role="Managing Director & Operations Lead",
                pain_point="Delayed invoice clearance and manual cash collection eating 15+ hours weekly",
                asset_title="SME Cashflow Acceleration & Automated Receivables Playbook",
                asset_type="Playbook & Template Pack",
                delivery_description="Pre-built WhatsApp follow-up cadence, contract terms clause library, and invoice tracking templates.",
                price_ngn=5000,
                price_usd=10,
            )
        elif schema_class == SalesFunnelModel:
            return SalesFunnelModel(
                hero_headline="Eliminate Client Payment Delays and Reclaim 15 Hours Every Week",
                hero_subheadline="The plug-and-play receivables system built specifically for SMEs, freelancers, and service providers.",
                problem_agitation="Chasing late-paying clients creates sleepless nights, stalls payroll, and drains working capital.",
                solution_breakdown="Get the exact 3-step receivables framework used to collect 87% of invoices on or before the due date.",
                features_and_benefits=[
                    "WhatsApp and Email Reminder Scripts: Collect payments respectfully without damaging client relationships.",
                    "Air-Tight Late Payment Contract Clauses: Legally protect your cash flow from day one.",
                    "Automated Tracking Dashboard: Know every invoice status at a glance without manual spreadsheets.",
                ],
                faqs=[
                    FAQItem(question="How quickly can I implement this?", answer="You can download the templates and deploy the first script within 15 minutes."),
                    FAQItem(question="Does this work for international clients?", answer="Yes, the frameworks and clauses apply to USD, EUR, and local currency invoices."),
                    FAQItem(question="Is there an ongoing subscription?", answer="No, this is a one-time purchase with lifetime access and future template updates."),
                ],
                cta_text="Download Instant Access Toolkit",
                slug_keyword="cashflow-toolkit",
            )
        elif schema_class == AdCreativeModel:
            return AdCreativeModel(
                headline="Stop Chasing Unpaid Invoices Manually",
                ad_copy="Deploy the 15-minute cashflow system that collects client balances 3x faster. Grab the complete SME playbook today.",
            )
        raise ValueError(f"Unknown schema class: {schema_class}")

# -----------------------------------------------------------------------------
# CLOSED-LOOP AUTONOMOUS ENGINE
# -----------------------------------------------------------------------------
class AutonomousBusinessEngine:
    def __init__(self, pool: asyncpg.Pool, ai_client: AutonomousGeminiClient):
        self.pool = pool
        self.ai = ai_client

    async def run_for_all_active_users(self) -> List[Dict[str, Any]]:
        """Scans all users with active autonomous settings and executes their pipeline."""
        async with self.pool.acquire() as conn:
            # Discover users with active autonomous settings or fallback to brand profile owners
            settings_rows = await conn.fetch("""
                SELECT s.user_id, s.is_active, s.run_frequency_hours, s.max_daily_offers,
                       s.max_emails_per_batch, s.ad_credit_budget_cap, s.target_niche
                FROM public.autonomous_settings s
                WHERE s.is_active = TRUE
            """)

            if not settings_rows:
                # If no explicit settings records exist, check brand_profiles to automatically bootstrap
                logger.info("No explicit autonomous_settings found. Checking brand_profiles for active operators...")
                brand_rows = await conn.fetch("SELECT DISTINCT user_id FROM public.brand_profiles LIMIT 10")
                user_ids = [r["user_id"] for r in brand_rows]
            else:
                user_ids = [r["user_id"] for r in settings_rows]

        if not user_ids:
            logger.info("No active users found for autonomous run. Finished.")
            return []

        results = []
        for uid in user_ids:
            res = await self.execute_user_loop(uid)
            results.append(res)
        return results

    async def execute_user_loop(self, user_id: uuid.UUID) -> Dict[str, Any]:
        """Executes the full 5-step closed-loop pipeline for a specific user."""
        logger.info(f"Starting Autonomous Loop for User: {user_id}")
        start_time = time.time()

        async with self.pool.acquire() as conn:
            # -----------------------------------------------------------------
            # IDEMPOTENCY GUARD: Check for existing run within 24 hours
            # -----------------------------------------------------------------
            recent_run = await conn.fetchrow("""
                SELECT id, created_at, status 
                FROM public.autonomous_runs
                WHERE user_id = $1 
                  AND status = 'completed'
                  AND created_at > NOW() - INTERVAL '24 hours'
                ORDER BY created_at DESC
                LIMIT 1
            """, user_id)

            if recent_run:
                logger.info(f"User {user_id} already executed an autonomous run within 24h (run {recent_run['id']}). Skipping.")
                skip_id = await conn.fetchval("""
                    INSERT INTO public.autonomous_runs (user_id, status, error_message, created_at)
                    VALUES ($1, 'skipped', '24-hour cycle limit respected: recent completed run found', NOW())
                    RETURNING id
                """, user_id)
                return {"user_id": str(user_id), "status": "skipped", "run_id": str(skip_id)}

            # Retrieve user settings or use standard defaults
            settings = await conn.fetchrow("""
                SELECT * FROM public.autonomous_settings WHERE user_id = $1
            """, user_id)

            max_emails = settings["max_emails_per_batch"] if settings else 50
            ad_budget_cap = settings["ad_credit_budget_cap"] if settings else 3
            target_niche_override = settings["target_niche"] if settings else None

            # Retrieve brand profile
            brand = await conn.fetchrow("""
                SELECT * FROM public.brand_profiles WHERE user_id = $1 LIMIT 1
            """, user_id)

            niche_context = target_niche_override or (brand["business_name"] if brand else "SME Growth & Marketing")
            tone_context = (brand["writing_style"] or "professional, pragmatic, direct") if brand else "pragmatic"
            audience_context = (brand["target_audience"] or "Small Business Owners & Freelancers") if brand else "SMEs"

            # -----------------------------------------------------------------
            # STEP 1: MARKET & PROBLEM INTELLIGENCE LOOP
            # -----------------------------------------------------------------
            logger.info(f"Executing Step 1: Market Intelligence for {niche_context}...")
            step1_prompt = f"""
            Analyze current high-friction operational pain points for SME businesses in the following context:
            - Industry/Sector: {niche_context}
            - Target Audience: {audience_context}
            - Voice & Tone: {tone_context}

            Identify the single most lucrative bottleneck where the SME loses revenue, time, or clients.
            Formulate an actionable digital solution product (Ebook, Guide, Playbook, or Template Pack) with
            front-end impulse pricing (suggested NGN 5000 and USD 10).
            """
            intel: MarketIntelligenceModel = await self.ai.generate_structured(step1_prompt, MarketIntelligenceModel)

            # -----------------------------------------------------------------
            # STEP 2: AUTOMATED SALES PAGE & FUNNEL GENERATION
            # -----------------------------------------------------------------
            logger.info(f"Executing Step 2: Sales Funnel Generation for '{intel.asset_title}'...")
            step2_prompt = f"""
            Create high-converting sales funnel copy for this digital asset:
            - Product Title: {intel.asset_title}
            - Format: {intel.asset_type}
            - Target SME: {intel.target_sme_role}
            - Core Pain Point: {intel.pain_point}
            - Deliverables: {intel.delivery_description}

            REQUIREMENTS:
            1. Clean, persuasive, benefit-driven text.
            2. Do NOT use markdown symbols, asterisks, hashtags, or raw markdown code.
            3. Provide:
               - Hero Headline
               - Hero Subheadline
               - Problem Agitation
               - Solution Breakdown
               - 3 Key Features & Benefits
               - 3 Clear FAQs
               - High-converting CTA text
               - A clean slug keyword (e.g. cashflow-kit)
            """
            funnel: SalesFunnelModel = await self.ai.generate_structured(step2_prompt, SalesFunnelModel)

            # Clean and sanitize all texts
            hero_head = clean_plain_text(funnel.hero_headline)
            hero_sub = clean_plain_text(funnel.hero_subheadline)
            prob_text = clean_plain_text(funnel.problem_agitation)
            sol_text = clean_plain_text(funnel.solution_breakdown)
            cta_text = clean_plain_text(funnel.cta_text)
            features_cleaned = [clean_plain_text(f) for f in funnel.features_and_benefits]
            faqs_cleaned = [{"question": clean_plain_text(f.question), "answer": clean_plain_text(f.answer)} for f in funnel.faqs]

            # Generate unique slug
            unique_suffix = str(uuid.uuid4())[:8]
            clean_keyword = re.sub(r"[^a-z0-9]+", "-", funnel.slug_keyword.lower()).strip("-") or "offer"
            sales_page_slug = f"offer-{clean_keyword}-{unique_suffix}"
            sales_page_url = f"{APP_BASE_URL}/s/{sales_page_slug}"

            # Transactional Persistence
            async with conn.transaction():
                # Insert into sales_pages
                sales_page_id = await conn.fetchval("""
                    INSERT INTO public.sales_pages (
                        user_id,
                        title,
                        product_name,
                        description,
                        price,
                        hero_headline,
                        hero_subheadline,
                        problem_text,
                        solution_text,
                        features,
                        faq,
                        cta_text,
                        slug,
                        is_published,
                        is_digital_product,
                        product_type,
                        created_at,
                        updated_at
                    ) VALUES (
                        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, TRUE, TRUE, $14, NOW(), NOW()
                    ) RETURNING id
                """,
                    user_id,
                    intel.asset_title,
                    intel.asset_title,
                    clean_plain_text(intel.delivery_description),
                    f"₦{intel.price_ngn:,} / ${intel.price_usd}",
                    hero_head,
                    hero_sub,
                    prob_text,
                    sol_text,
                    json.dumps(features_cleaned),
                    json.dumps(faqs_cleaned),
                    cta_text,
                    sales_page_slug,
                    intel.asset_type,
                )

                # -------------------------------------------------------------
                # STEP 3: OPT-IN LEAD OUTREACH LOOP
                # -------------------------------------------------------------
                logger.info(f"Executing Step 3: Lead Outreach for up to {max_emails} opted-in contacts...")
                leads = await conn.fetch("""
                    SELECT id, name, email, unsubscribe_token
                    FROM public.clients
                    WHERE user_id = $1
                      AND is_opted_in = TRUE
                      AND (last_contacted_at IS NULL OR last_contacted_at < NOW() - INTERVAL '7 days')
                    ORDER BY last_contacted_at NULLS FIRST
                    LIMIT $2
                """, user_id, max_emails)

                contacted_lead_ids = []
                for lead in leads:
                    client_email = lead["email"]
                    client_name = lead["name"] or "Business Partner"
                    unsub_token = lead["unsubscribe_token"] or str(uuid.uuid4())

                    unsub_link = f"{APP_BASE_URL}/api/unsubscribe?token={unsub_token}"
                    email_subject = f"Quick resource for {niche_context}: {intel.asset_title}"
                    email_body = (
                        f"Hi {client_name},\n\n"
                        f"We recently put together a specialized guide addressing a major challenge faced by operators: "
                        f"{intel.pain_point}.\n\n"
                        f"You can review the complete walkthrough and grab the toolkit here:\n"
                        f"{sales_page_url}\n\n"
                        f"---\n"
                        f"{COMPANY_NAME}\n"
                        f"{COMPANY_ADDRESS}\n\n"
                        f"You received this because you are an opted-in client. To unsubscribe at any time, click here: {unsub_link}"
                    )

                    # Dispatch email via SMTP if configured
                    if SMTP_HOST and SMTP_USER and SMTP_PASS and client_email:
                        try:
                            msg = MIMEMultipart()
                            msg["From"] = SENDER_EMAIL
                            msg["To"] = client_email
                            msg["Subject"] = email_subject
                            msg.attach(MIMEText(email_body, "plain"))

                            with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
                                server.starttls()
                                server.login(SMTP_USER, SMTP_PASS)
                                server.sendmail(SENDER_EMAIL, client_email, msg.as_string())
                        except Exception as email_err:
                            logger.warning(f"Failed sending email to {client_email}: {email_err}")

                    contacted_lead_ids.append(lead["id"])

                # Batch update last_contacted_at
                if contacted_lead_ids:
                    await conn.execute("""
                        UPDATE public.clients
                        SET last_contacted_at = NOW(),
                            updated_at = NOW()
                        WHERE id = ANY($1::uuid[])
                    """, contacted_lead_ids)

                # -------------------------------------------------------------
                # STEP 4: TRAFFIC & BANNER AD AUTOMATION
                # -------------------------------------------------------------
                logger.info(f"Executing Step 4: Ad Campaign Generation with budget cap {ad_budget_cap}...")
                step4_prompt = f"""
                Write high-converting social banner ad copy for:
                - Offer Title: {intel.asset_title}
                - Value Proposition: {sol_text}
                - Target Audience: {audience_context}
                Keep copy concise and strictly without markdown asterisks or hashtags.
                """
                ad_creative: AdCreativeModel = await self.ai.generate_structured(step4_prompt, AdCreativeModel)

                # ATOMIC WALLET DEDUCTION (RULE[AGENTS_md])
                # Deduct only from credit_wallets.balance (funded credits), never daily_balance
                deduction_result_raw = await conn.fetchval("""
                    SELECT public.deduct_autonomous_ad_credits($1, $2)
                """, user_id, ad_budget_cap)

                deduction_data = json.loads(deduction_result_raw) if isinstance(deduction_result_raw, str) else deduction_result_raw
                credits_charged = ad_budget_cap if deduction_data.get("success") else 0

                # Insert into ad_campaigns
                ad_campaign_id = await conn.fetchval("""
                    INSERT INTO public.ad_campaigns (
                        user_id,
                        title,
                        headline,
                        ad_copy,
                        banner_url,
                        target_link,
                        status,
                        credits_charged,
                        duration_days,
                        starts_at,
                        expires_at,
                        offer_id,
                        created_at,
                        updated_at
                    ) VALUES (
                        $1, $2, $3, $4, '', $5, 'active', $6, 7, NOW(), NOW() + INTERVAL '7 days', $7, NOW(), NOW()
                    ) RETURNING id
                """,
                    user_id,
                    clean_plain_text(ad_creative.headline),
                    clean_plain_text(ad_creative.headline),
                    clean_plain_text(ad_creative.ad_copy),
                    sales_page_url,
                    credits_charged,
                    sales_page_id,
                )

                # -------------------------------------------------------------
                # STEP 5: SAFETY GUARDRAILS & AUDIT LOGGING
                # -------------------------------------------------------------
                logger.info("Executing Step 5: Recording run to autonomous_runs...")
                run_id = await conn.fetchval("""
                    INSERT INTO public.autonomous_runs (
                        user_id,
                        offer_id,
                        status,
                        pain_point_identified,
                        product_created,
                        sales_page_slug,
                        leads_contacted_count,
                        ad_campaign_id,
                        credits_used,
                        error_message,
                        created_at
                    ) VALUES (
                        $1, $2, 'completed', $3, $4, $5, $6, $7, $8, NULL, NOW()
                    ) RETURNING id
                """,
                    user_id,
                    sales_page_id,
                    intel.pain_point,
                    intel.asset_title,
                    sales_page_slug,
                    len(contacted_lead_ids),
                    ad_campaign_id,
                    credits_charged,
                )

        duration = round(time.time() - start_time, 2)
        logger.info(f"Autonomous run {run_id} completed successfully in {duration}s!")

        return {
            "user_id": str(user_id),
            "status": "completed",
            "run_id": str(run_id),
            "offer_id": str(sales_page_id),
            "sales_page_slug": sales_page_slug,
            "sales_page_url": sales_page_url,
            "leads_contacted": len(contacted_lead_ids),
            "ad_campaign_id": str(ad_campaign_id),
            "credits_deducted": credits_charged,
            "duration_seconds": duration,
        }

# -----------------------------------------------------------------------------
# HTTP SERVER ENTRY POINT (FUNCTIONS FRAMEWORK & CLOUD RUN)
# -----------------------------------------------------------------------------
@functions_framework.http
def handle_http_request(request):
    """
    Entrypoint invoked by Google Cloud Scheduler or HTTP webhook.
    Endpoint: POST / or GET /
    """
    async def async_worker():
        pool = await DatabaseManager.get_pool()
        ai_client = AutonomousGeminiClient(GEMINI_API_KEY)
        engine = AutonomousBusinessEngine(pool, ai_client)

        # Check if a specific user_id was requested
        req_json = request.get_json(silent=True) or {}
        specific_user_id = req_json.get("user_id") or request.args.get("user_id")

        if specific_user_id:
            try:
                target_uuid = uuid.UUID(specific_user_id)
                res = await engine.execute_user_loop(target_uuid)
                return [res]
            except Exception as e:
                logger.error(f"Execution failed for user {specific_user_id}: {e}", exc_info=True)
                # Attempt to log failed run into autonomous_runs
                try:
                    async with pool.acquire() as conn:
                        await conn.execute("""
                            INSERT INTO public.autonomous_runs (user_id, status, error_message, created_at)
                            VALUES ($1, 'failed', $2, NOW())
                        """, uuid.UUID(specific_user_id), str(e))
                except Exception:
                    pass
                return [{"user_id": specific_user_id, "status": "failed", "error": str(e)}]
        else:
            return await engine.run_for_all_active_users()

    try:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        results = loop.run_until_complete(async_worker())
        return (json.dumps({"success": True, "results": results}), 200, {"Content-Type": "application/json"})
    except Exception as exc:
        logger.error(f"Global worker invocation error: {exc}", exc_info=True)
        return (json.dumps({"success": False, "error": str(exc)}), 500, {"Content-Type": "application/json"})

if __name__ == "__main__":
    # Local CLI runner
    async def main():
        pool = await DatabaseManager.get_pool()
        ai_client = AutonomousGeminiClient(GEMINI_API_KEY)
        engine = AutonomousBusinessEngine(pool, ai_client)
        res = await engine.run_for_all_active_users()
        print(json.dumps(res, indent=2))
        await DatabaseManager.close()

    asyncio.run(main())
