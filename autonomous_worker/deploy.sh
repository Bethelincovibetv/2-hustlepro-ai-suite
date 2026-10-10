#!/usr/bin/env bash
# =============================================================================
# Google Cloud Platform Deployment Script
# Autonomous AI Business Operator (Cloud Functions Gen 2 & Cloud Scheduler)
# Schedule: Daily at 08:00 UTC unattended
# =============================================================================

set -e

# Configuration
PROJECT_ID="${GCP_PROJECT_ID:-gen-lang-client-0116158889}"
REGION="${GCP_REGION:-europe-west2}"
FUNCTION_NAME="autonomous-business-operator"
JOB_NAME="daily-autonomous-pipeline-trigger"
SCHEDULE_CRON="0 8 * * *" # Daily at 08:00 UTC unattended
SERVICE_ACCOUNT="${FUNCTION_NAME}-sa@${PROJECT_ID}.iam.gserviceaccount.com"

echo "================================================================="
echo "=== 1. Setting Active GCP Project: ${PROJECT_ID} ==="
echo "================================================================="
gcloud config set project "${PROJECT_ID}"

echo "================================================================="
echo "=== 2. Enabling Required Google Cloud APIs ==="
echo "================================================================="
gcloud services enable \
  cloudfunctions.googleapis.com \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  cloudscheduler.googleapis.com \
  sqladmin.googleapis.com \
  secretmanager.googleapis.com

echo "================================================================="
echo "=== 3. Creating Service Account & Roles (if not exists) ==="
echo "================================================================="
if ! gcloud iam service-accounts describe "${SERVICE_ACCOUNT}" >/dev/null 2>&1; then
  gcloud iam service-accounts create "${FUNCTION_NAME}-sa" \
    --display-name="Service Account for Autonomous Business Operator"
fi

# Grant Cloud SQL Client role to allow connecting via Cloud SQL Connector
gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/cloudsql.client"

# Grant Cloud Run invoker role
gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:${SERVICE_ACCOUNT}" \
  --role="roles/run.invoker"

echo "================================================================="
echo "=== 4. Deploying Cloud Function Gen 2 / Cloud Run Service ==="
echo "================================================================="
gcloud functions deploy "${FUNCTION_NAME}" \
  --gen2 \
  --runtime=python311 \
  --region="${REGION}" \
  --source=. \
  --entry-point=handle_http_request \
  --trigger-http \
  --no-allow-unauthenticated \
  --service-account="${SERVICE_ACCOUNT}" \
  --memory=1Gi \
  --timeout=540s \
  --max-instances=2 \
  --set-env-vars="INSTANCE_CONNECTION_NAME=${INSTANCE_CONNECTION_NAME},DB_USER=${DB_USER},DB_PASS=${DB_PASS},DB_NAME=${DB_NAME},DATABASE_URL=${DATABASE_URL},GEMINI_API_KEY=${GEMINI_API_KEY},APP_BASE_URL=${APP_BASE_URL:-https://hustleproai.com},COMPANY_NAME=${COMPANY_NAME:-HustlePro AI},COMPANY_ADDRESS=${COMPANY_ADDRESS:-London, UK}"

# Retrieve HTTP Target URL
FUNCTION_URL=$(gcloud functions describe "${FUNCTION_NAME}" --gen2 --region="${REGION}" --format="value(serviceConfig.uri)")
echo "Function deployed at: ${FUNCTION_URL}"

echo "================================================================="
echo "=== 5. Provisioning Cloud Scheduler Job (Daily at 08:00 UTC) ==="
echo "================================================================="
if gcloud scheduler jobs describe "${JOB_NAME}" --location="${REGION}" >/dev/null 2>&1; then
  echo "Updating existing Cloud Scheduler job: ${JOB_NAME}..."
  gcloud scheduler jobs update http "${JOB_NAME}" \
    --location="${REGION}" \
    --schedule="${SCHEDULE_CRON}" \
    --time-zone="UTC" \
    --uri="${FUNCTION_URL}" \
    --http-method="POST" \
    --headers="Content-Type=application/json" \
    --message-body='{"trigger_source": "cloud_scheduler_cron_0800_utc"}' \
    --oidc-service-account-email="${SERVICE_ACCOUNT}" \
    --oidc-token-audience="${FUNCTION_URL}"
else
  echo "Creating new Cloud Scheduler job: ${JOB_NAME}..."
  gcloud scheduler jobs create http "${JOB_NAME}" \
    --location="${REGION}" \
    --schedule="${SCHEDULE_CRON}" \
    --time-zone="UTC" \
    --uri="${FUNCTION_URL}" \
    --http-method="POST" \
    --headers="Content-Type=application/json" \
    --message-body='{"trigger_source": "cloud_scheduler_cron_0800_utc"}' \
    --oidc-service-account-email="${SERVICE_ACCOUNT}" \
    --oidc-token-audience="${FUNCTION_URL}"
fi

echo "================================================================="
echo "Autonomous Engine scheduled successfully at 08:00 UTC daily!"
echo "Target: ${FUNCTION_URL}"
echo "================================================================="
