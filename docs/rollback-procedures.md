# Rollback Procedures

## Overview

This document describes the rollback procedures for Job Express Bénin deployments, covering application rollbacks, database rollbacks, and emergency procedures.

## Rollback Types

### 1. Application Rollback (Code Only)
Reverting to a previous application version without database changes.

### 2. Database Rollback (Schema + Data)
Reverting database migrations and potentially restoring data.

### 3. Full System Rollback
Both application and database rolled back to a known good state.

## Application Rollback

### Via Vercel (Web/Admin)

```bash
# Option 1: Vercel Dashboard
# 1. Go to Vercel Dashboard → Project → Deployments
# 2. Find previous successful deployment
# 3. Click "..." → "Promote to Production"

# Option 2: Vercel CLI
vercel rollback <deployment-url> --token=$VERCEL_TOKEN

# Option 3: GitHub Actions (automatic on failure)
# The CD pipeline has a rollback job that triggers on failure
```

### Via Railway (API)

```bash
# Option 1: Railway Dashboard
# 1. Go to Railway Dashboard → Service → Deployments
# 2. Find previous successful deployment
# 3. Click "Redeploy"

# Option 2: Railway CLI
railway redeploy <deployment-id> --service=job-express-api-prod

# Option 3: GitHub Actions
# Trigger workflow_dispatch with previous version tag
```

### Kubernetes/Docker (if applicable)

```bash
# Rollback to previous image tag
kubectl rollout undo deployment/job-express-api -n production

# Or specific revision
kubectl rollout undo deployment/job-express-api --to-revision=5 -n production

# Verify rollout
kubectl rollout status deployment/job-express-api -n production
```

## Database Rollback

### Prerequisites

- **Backup exists** - Verify latest backup timestamp
- **Migration history** - Check `pnpm run db:migrate status`
- **Downtime window** - Communicate to stakeholders
- **Rollback plan** - Documented and reviewed

### Soft Rollback (Migration Revert)

For migrations that haven't been deployed to production yet:

```bash
# Check migration status
pnpm run db:migrate status

# Revert last migration (development/staging only)
pnpm run db:migrate resolve --rolled-back <migration_name>

# Or reset to specific migration
pnpm run db:migrate reset --to <migration_name>
```

### Hard Rollback (Production)

#### Option 1: Point-in-Time Recovery (Preferred)

If using managed PostgreSQL (Railway, Neon, Supabase, AWS RDS):

```bash
# 1. Identify restore point (before failed migration)
# 2. Initiate point-in-time recovery
# 3. Verify restored database
# 4. Update application connection string
# 5. Run application deployment

# Example for Railway:
# Railway Dashboard → Database → Backups → Restore to timestamp

# Example for AWS RDS:
aws rds restore-db-instance-to-point-in-time \
  --source-db-instance-identifier job-express-prod \
  --target-db-instance-identifier job-express-prod-restored \
  --restore-time 2024-01-15T10:00:00Z
```

#### Option 2: Backup Restore

```bash
# 1. Download latest backup
# 2. Stop application (maintenance mode)
# 3. Restore database
# 4. Verify data integrity
# 5. Start application

# Using pg_restore:
pg_restore --verbose --clean --no-acl --no-owner \
  -h $DB_HOST -U $DB_USER -d $DB_NAME \
  backup_20240115_100000.dump

# Using psql (for SQL dumps):
psql -h $DB_HOST -U $DB_USER -d $DB_NAME < backup_20240115_100000.sql
```

#### Option 3: Migration Down Scripts

If migrations have proper `down` scripts:

```bash
# 1. Stop application
# 2. Run migration down
pnpm run db:migrate down --to <target_migration>

# 3. Verify schema
pnpm run db:migrate status

# 4. Start application
```

### Data Rollback (Specific Tables)

For rolling back specific data changes:

```sql
-- Example: Restore deleted records from backup table
-- (Assuming you created a backup table before migration)

BEGIN;

-- Restore users
INSERT INTO "User" (id, email, "firstName", "lastName", role, "createdAt", "updatedAt")
SELECT id, email, "firstName", "lastName", role, "createdAt", "updatedAt"
FROM "User_backup_20240115"
WHERE id NOT IN (SELECT id FROM "User");

-- Restore jobs
INSERT INTO "Job" (...)
SELECT ... FROM "Job_backup_20240115"
WHERE id NOT IN (SELECT id FROM "Job");

COMMIT;
```

## Emergency Rollback Checklist

### Pre-Rollback

- [ ] Identify the issue and confirm rollback is needed
- [ ] Determine rollback type (app only, DB, or full)
- [ ] Identify target version/timestamp
- [ ] Verify backup availability and integrity
- [ ] Notify stakeholders (team, management, users if needed)
- [ ] Enable maintenance mode if required
- [ ] Document current state (commit, migration, data)

### During Rollback

- [ ] Execute rollback steps in order
- [ ] Monitor for errors
- [ ] Verify each step completes successfully
- [ ] Check application health after each component
- [ ] Validate critical user flows

### Post-Rollback

- [ ] Confirm application is healthy
- [ ] Verify data integrity
- [ ] Run smoke tests
- [ ] Monitor error rates and performance
- [ ] Document rollback in incident report
- [ ] Schedule post-mortem
- [ ] Plan fix for root cause

## Rollback Decision Matrix

| Scenario | Rollback Type | Target | Estimated Time |
|----------|--------------|--------|----------------|
| Bug in new feature (no DB changes) | Application only | Previous deploy | 5-10 min |
| Bug in new feature (with DB migration) | Full rollback | Pre-migration | 15-30 min |
| Performance regression | Application only | Previous deploy | 5-10 min |
| Data corruption | Database restore | Pre-corruption | 30-60 min |
| Security vulnerability | Full rollback | Pre-vulnerability | 15-30 min |
| Failed deployment | Application only | Previous deploy | 5-10 min |

## Automated Rollback Triggers

The CI/CD pipeline includes automatic rollback triggers:

1. **Health check failure** - If post-deploy smoke tests fail
2. **Error rate spike** - If error rate exceeds threshold (configured in monitoring)
3. **Migration failure** - If database migration fails

## Monitoring During Rollback

Key metrics to watch:

- **Application**: Response time, error rate, throughput
- **Database**: Connection count, query latency, lock waits
- **Business**: Active users, job posts, applications, messages

## Communication Templates

### Internal Slack Notification

```
🚨 ROLLBACK INITIATED
Service: Job Express Bénin
Type: [Application/Database/Full]
Target: [version/timestamp]
Reason: [brief description]
Initiated by: [name]
ETA: [estimated time]
Status: In progress
```

### Post-Rollback Notification

```
✅ ROLLBACK COMPLETED
Service: Job Express Bénin
Type: [Application/Database/Full]
Previous version: [version]
Current version: [version]
Duration: [time]
Impact: [users affected, data loss if any]
Next steps: [investigation, fix, re-deploy plan]
```

### User-Facing Status Page

```
We're currently experiencing issues with a recent update and have rolled back to a stable version. 
Service is being restored. We apologize for any inconvenience.
```

## Testing Rollback Procedures

### Regular Drills

- **Monthly**: Application rollback drill (staging)
- **Quarterly**: Full system rollback drill (staging)
- **Annually**: Production rollback simulation (read-only)

### Drill Checklist

- [ ] Schedule with team
- [ ] Document current state
- [ ] Execute rollback procedure
- [ ] Measure time to recovery
- [ ] Document lessons learned
- [ ] Update procedures

## Tools and Scripts

### Rollback Script Template

```bash
#!/bin/bash
# rollback.sh - Automated rollback script
# Usage: ./rollback.sh <type> <target_version>

set -e

TYPE=$1
TARGET=$2
TIMESTAMP=$(date +%Y%m%d_%H%M%S)

log() {
  echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1"
}

case $TYPE in
  app)
    log "Rolling back application to $TARGET"
    # Vercel rollback
    vercel rollback $TARGET --token=$VERCEL_TOKEN
    # Railway rollback
    railway redeploy $TARGET --service=job-express-api-prod
    ;;
  db)
    log "Rolling back database to $TARGET"
    # Point-in-time recovery or backup restore
    # Implementation depends on provider
    ;;
  full)
    log "Full system rollback to $TARGET"
    $0 app $TARGET
    $0 db $TARGET
    ;;
  *)
    echo "Usage: $0 <app|db|full> <target_version>"
    exit 1
    ;;
esac

log "Rollback completed"
```

## Contacts

| Role | Name | Contact | Escalation |
|------|------|---------|------------|
| Tech Lead | | | Primary |
| DevOps | | | Secondary |
| DB Admin | | | Database issues |
| Engineering Manager | | | Management |

## Related Documents

- [Database Migration Strategy](./database-migration-strategy.md)
- [Incident Response Plan](./incident-response.md)
- [Disaster Recovery Plan](./disaster-recovery.md)
- [Runbooks](./runbooks/)