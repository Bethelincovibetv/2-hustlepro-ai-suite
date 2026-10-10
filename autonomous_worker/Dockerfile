# Autonomous AI Business Operator - Cloud Run Container
FROM python:3.11-slim

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy worker application
COPY . .

# Run with Functions Framework HTTP server on port 8080 (Cloud Run standard)
ENV PORT=8080
ENV PYTHONUNBUFFERED=1

CMD ["functions-framework", "--target=handle_http_request", "--port=8080"]
