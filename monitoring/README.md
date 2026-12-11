# Job Express Bénin - Monitoring Setup

## Overview

This directory contains monitoring configurations for Job Express Bénin, including:
- Prometheus metrics and alerting rules
- Grafana dashboards
- Health check endpoints
- Sentry error tracking

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   API App   │────▶│  Prometheus │────▶│   Grafana   │
│  (metrics)  │     │  (scraping) │     │  (dashboards)│
└─────────────┘     └─────────────┘     └─────────────┘
       │                   │                   │
       │                   ▼                   │
       │            ┌─────────────┐            │
       └───────────▶│ Alertmanager │──────────┘
                    │  (alerts)   │
                    └─────────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │   Sentry    │
                    │ (errors)    │
                    └─────────────┘
```

## Components

### 1. API Metrics (`/monitoring/metrics`)

The API exposes Prometheus metrics at `/monitoring/metrics` including:

**HTTP Metrics:**
- `http_requests_total` - Request count by method, path, status
- `http_request_duration_seconds` - Request latency histogram
- `http_request_size_bytes` / `http_response_size_bytes` - Payload sizes

**Business Metrics:**
- `jobs_created_total` - Jobs created by category/type
- `jobs_published_total` - Jobs published by category/city
- `applications_submitted_total` - Applications by job category
- `applications_accepted_total` / `applications_rejected_total`
- `user_registrations_total` - Registrations by role
- `user_logins_total` - Logins by role/method
- `payments_initiated_total` / `payments_completed_total` / `payments_failed_total`
- `messages_sent_total` - Messages by type

**System Metrics:**
- `active_users` - Active users by timeframe
- `db_connections_active` - Database connection pool
- `queue_size` - Job queue sizes
- `cache_hit_rate` - Cache performance

**Security Metrics:**
- `rate_limit_hits_total` - Rate limiting by endpoint
- `auth_failures_total` - Authentication failures by reason
- `csrf_failures_total` - CSRF token failures
- `suspicious_activity_total` - Fraud detection alerts

### 2. Health Checks

| Endpoint | Purpose | Kubernetes Probe |
|----------|---------|------------------|
| `/monitoring/health` | Full health with all dependencies | Startup |
| `/monitoring/health/live` | Process liveness | Liveness |
| `/monitoring/health/ready` | Service readiness | Readiness |
| `/monitoring/info` | App version/info | - |

### 3. Sentry Integration

Error tracking with:
- Automatic exception capture
- Performance monitoring (10% sample in prod)
- User context enrichment
- Release tracking
- Source map upload support

### 4. Grafana Dashboard

Pre-built dashboard (`grafana-dashboard.json`) with panels for:
- Request rate and latency
- Error rates
- Business metrics (jobs, applications, payments)
- System resources (CPU, memory, disk)
- Security metrics
- Queue and cache performance

### 5. Prometheus Alerts

Alert rules (`prometheus-alerts.yml`) for:
- Service availability
- Latency (P95, P99)
- Error rates
- Resource usage (CPU, memory, DB connections)
- Business metrics (payments, applications, jobs)
- Security events (rate limits, auth failures, fraud)
- External dependencies (Flutterwave, Stripe)
- Queue backlogs
- Cache performance

## Deployment

### Prometheus Configuration

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'job-express-api'
    static_configs:
      - targets: ['api.jobexpress.bj:4000']
    metrics_path: '/monitoring/metrics'
    scheme: https
```

### Alertmanager Configuration

```yaml
# alertmanager.yml
route:
  group_by: ['alertname', 'team']
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  receiver: 'default'
  routes:
    - match:
        team: 'security'
      receiver: 'security-team'
    - match:
        team: 'payments'
      receiver: 'payments-team'

receivers:
  - name: 'default'
    slack_configs:
      - api_url: ${SLACK_WEBHOOK_URL}
        channel: '#alerts'
  - name: 'security-team'
    slack_configs:
      - api_url: ${SLACK_WEBHOOK_URL}
        channel: '#security-alerts'
  - name: 'payments-team'
    slack_configs:
      - api_url: ${SLACK_WEBHOOK_URL}
        channel: '#payments-alerts'
```

### Grafana Dashboard Import

1. Open Grafana
2. Go to Dashboards → Import
3. Upload `grafana-dashboard.json`
4. Select Prometheus data source
5. Save

## Environment Variables

```bash
# Monitoring
SENTRY_DSN=https://xxx@sentry.io/xxx
PROMETHEUS_URL=http://prometheus:9090
GRAFANA_URL=http://grafana:3000

# Health checks
REDIS_URL=redis://redis:6379

# Alerting
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/xxx
```

## Runbook Links

Each alert includes a runbook URL. Runbooks are located in:
- `docs/runbooks/service-down.md`
- `docs/runbooks/high-error-rate.md`
- `docs/runbooks/high-latency.md`
- `docs/runbooks/payment-failures.md`
- `docs/runbooks/suspicious-activity.md`

## Testing Metrics Locally

```bash
# Start API with metrics
pnpm run start:dev

# Check metrics endpoint
curl http://localhost:4000/api/monitoring/metrics

# Check health
curl http://localhost:4000/api/monitoring/health
curl http://localhost:4000/api/monitoring/health/live
curl http://localhost:4000/api/monitoring/health/ready
```

## Adding Custom Metrics

1. Inject `MetricsService` in your service
2. Use helper methods:
   ```typescript
   this.metricsService.incrementJobsCreated('DEVELOPMENT', 'FIXED')
   this.metricsService.incrementPaymentsCompleted('FLUTTERWAVE', 'XOF')
   ```

## Troubleshooting

### Metrics Not Appearing

1. Check `/monitoring/metrics` endpoint returns data
2. Verify Prometheus can reach the API
3. Check scrape config targets
4. Verify network/firewall rules

### High Cardinality

Avoid high cardinality labels:
- Don't use user IDs, request IDs as labels
- Use normalized paths (`/jobs/:id` not `/jobs/123`)
- Limit label values to known enums

### Alert Fatigue

Tune alert thresholds based on:
- Historical data analysis
- Business impact assessment
- Team capacity for response
- Time of day (disable non-critical at night)

## Maintenance

- Review alert thresholds monthly
- Update dashboards for new features
- Archive resolved incidents
- Update runbooks after incidents
- Test alerting paths quarterly