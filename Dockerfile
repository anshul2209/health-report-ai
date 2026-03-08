# Build frontend
FROM node:20-alpine AS frontend
WORKDIR /app/frontend
COPY dashboard/frontend/package.json dashboard/frontend/package-lock.json* ./
RUN npm ci 2>/dev/null || npm install
COPY dashboard/frontend/ .
RUN npm run build

# Production image
FROM python:3.12-slim
WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    FLASK_ENV=production \
    PORT=5050

# Install Python deps
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy app code (only what the dashboard needs)
COPY config.py .
COPY analysis/ analysis/
COPY dashboard/app.py dashboard/
COPY dashboard/templates/ dashboard/templates/
RUN mkdir -p dashboard/static

# Copy built frontend from builder
COPY --from=frontend /app/frontend/dist dashboard/frontend/dist

# Create dirs for mounted volumes (data persists here)
RUN mkdir -p outputs reports

EXPOSE 5050

CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:5050", "--timeout", "120", "dashboard.app:app"]
