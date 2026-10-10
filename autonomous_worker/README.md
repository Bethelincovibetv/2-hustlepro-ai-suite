# HustlePro 24/7 Autonomous AI Business Operator Engine

A production-grade, unattended background worker service designed to operate 24/7 without manual intervention. Scheduled daily at **08:00 UTC** via **Google Cloud Scheduler** to trigger a **Google Cloud Functions Gen 2 / Cloud Run** service connecting directly to **Google Cloud SQL (PostgreSQL)**.

---

## Closed-Loop 5-Step Pipeline

1. **Step 1: Market & Problem Intelligence Loop**
   - Queries `brand_profiles` in Google Cloud SQL to extract business niche, audience, tone, and brand persona.
   - Evaluates high-friction bottlenecks faced by SMEs (e.g. cash flow, late invoices, client acquisition).
   - Formulates a practical, high-value digital asset (Playbook, Guide, SOP, or Template Bundle) with impulse pricing (`₦5,000` / `$10`).

2. **Step 2: Automated Sales Page & Funnel Generation**
   - Synthesizes full high-converting sales funnel copy via Gemini 2.5 Flash:
     - Hero Headline & Subheadline
     - Problem Agitation section
     - Solution & Value Proposition section
     - 3 Key Features & Benefits
     - 3 FAQs with clear answers
     - Call-To-Action (CTA) text
   - Enforces clean text output with zero markdown asterisks, hashtags, or formatting artifacts.
   - Generates unique slug (`/s/offer-[slug]-[hash]`) and writes directly into `sales_pages` with `is_published = true` and `is_digital_product = true`.

3. **Step 3: Opt-In Lead Outreach Loop**
   - Queries `clients` table filtering strictly for `is_opted_in = true` and cooldown check `(last_contacted_at IS NULL OR last_contacted_at < NOW() - INTERVAL '7 days')`.
   - Limits batch size according to user's `max_emails_per_batch` (default 50).
   - Generates personalized emails linking directly to the new sales page.
   - Includes mandatory CAN-SPAM / GDPR unsubscribe link with token.
   - Updates `last_contacted_at` for each contacted lead.

4. **Step 4: Traffic & Banner Ad Automation**
   - Verifies `credit_wallets.balance` has sufficient funded credits.
   - Strictly enforces atomic deduction on funded credits (`RULE[AGENTS_md]`), never touching the non-transferable daily allowance.
   - Generates compelling banner ad headlines and copy.
   - Inserts new campaign record into `ad_campaigns` pointing directly to `/s/[slug]`.

5. **Step 5: Safety Guardrails & Audit Logging**
   - Checks `autonomous_runs` to guarantee idempotency and prevent duplicate executions within 24 hours per user.
   - Executes inside database transactions; if any error occurs, rolls back changes, records exact failure reason in `autonomous_runs`, and alerts operators.

---

## Google Cloud SQL Schema Setup

To apply the schema migration directly to your Google Cloud SQL PostgreSQL instance:

```bash
# Connect using gcloud Cloud SQL proxy or direct psql:
gcloud sql connect <INSTANCE_NAME> --user=postgres --quiet < cloudsql_schema.sql
```

Tables created/updated:
- `clients` (`is_opted_in`, `last_contacted_at`, `unsubscribe_token`)
- `sales_pages` (`is_digital_product`, `product_type`)
- `ad_campaigns` (`offer_id`, `ad_copy`, `headline`)
- `autonomous_settings` (`user_id`, `is_active`, `max_daily_offers`, `max_emails_per_batch`, `ad_credit_budget_cap`, `target_niche`)
- `autonomous_runs` (`id`, `user_id`, `offer_id`, `status`, `pain_point_identified`, `product_created`, `sales_page_slug`, `leads_contacted_count`, `ad_campaign_id`, `credits_used`, `error_message`, `created_at`)
- `deduct_autonomous_ad_credits` (Atomic stored function adhering to wallet governance rules)

---

## Cloud Scheduler & Cloud Function Setup

Run the included automated deployment script:
```bash
export GCP_PROJECT_ID="gen-lang-client-0116158889"
export GCP_REGION="europe-west2"
export INSTANCE_CONNECTION_NAME="gen-lang-client-0116158889:europe-west2:hustlepro-sql"
export DB_USER="postgres"
export DB_PASS="<your-password>"
export DB_NAME="postgres"
export GEMINI_API_KEY="<your-gemini-key>"

bash deploy.sh
```

Or execute the Google Cloud CLI commands manually:

```bash
# 1. Deploy Cloud Functions Gen 2
gcloud functions deploy autonomous-business-operator \
  --gen2 \
  --runtime=python311 \
  --region=europe-west2 \
  --source=. \
  --entry-point=handle_http_request \
  --trigger-http \
  --no-allow-unauthenticated \
  --memory=1Gi \
  --timeout=540s

# 2. Schedule Daily at 08:00 UTC
gcloud scheduler jobs create http daily-autonomous-pipeline-trigger \
  --location=europe-west2 \
  --schedule="0 8 * * *" \
  --time-zone="UTC" \
  --uri="https://europe-west2-gen-lang-client-0116158889.cloudfunctions.net/autonomous-business-operator" \
  --http-method=POST \
  --headers="Content-Type=application/json" \
  --message-body='{"trigger_source": "cloud_scheduler_cron_0800_utc"}'
```
