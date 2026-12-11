# Database Migration Strategy

## Overview

This document outlines the database migration strategy for Job Express Bénin, covering development, staging, and production environments.

## Migration Principles

1. **Always backward compatible** - Migrations must not break existing functionality
2. **Idempotent** - Running migrations multiple times should not cause issues
3. **Reversible** - Every migration must have a rollback plan
4. **Tested** - All migrations tested in staging before production
5. **Documented** - Each migration must have clear description and reasoning

## Migration Workflow

### Development

```bash
# Create a new migration
pnpm run db:migrate dev --name descriptive_name

# This creates a new migration file in prisma/migrations/
# Review the generated SQL before committing
```

### Staging

```bash
# Deploy migrations to staging
# Triggered automatically via CD pipeline on push to main
# Or manually via GitHub Actions workflow_dispatch

# Check migration status
pnpm run db:migrate status
```

### Production

```bash
# Production migrations require approval gate
# Triggered via:
# 1. GitHub Release (automatic)
# 2. Manual workflow_dispatch with version tag

# Before production deployment:
# 1. Review migration SQL in release notes
# 2. Ensure backup is taken
# 3. Schedule during low-traffic window
# 4. Have rollback plan ready
```

## Migration Types

### 1. Schema Changes (DDL)

**Safe operations (backward compatible):**
- Adding nullable columns
- Adding new tables
- Adding new indexes
- Creating new enums (if not used in existing columns)

**Unsafe operations (require multi-step):**
- Dropping columns → Mark as deprecated first, remove in later migration
- Renaming columns → Add new, copy data, drop old
- Changing column types → Add new column, migrate data, drop old
- Adding NOT NULL constraints → Add nullable, populate, then alter

### 2. Data Migrations (DML)

For data transformations:
- Use separate migration files
- Process in batches for large datasets
- Include progress logging
- Test with production-like data volume

### 3. Seed Data

- Use `prisma/seed.ts` for initial data
- Run after migrations in CI/CD
- Environment-specific seeds via env vars

## Multi-Step Migration Pattern

For breaking changes, use the expand-contract pattern:

### Example: Renaming a Column

```sql
-- Step 1: Expand - Add new column
ALTER TABLE "User" ADD COLUMN "fullName" TEXT;

-- Step 2: Migrate data (can be done in app code or SQL)
UPDATE "User" SET "fullName" = "firstName" || ' ' || "lastName";

-- Step 3: Contract - Update application code to use new column
-- Deploy application code

-- Step 4: Cleanup - Drop old columns (separate migration)
ALTER TABLE "User" DROP COLUMN "firstName";
ALTER TABLE "User" DROP COLUMN "lastName";
```

### Example: Changing Column Type

```sql
-- Step 1: Add new column with correct type
ALTER TABLE "Job" ADD COLUMN "budgetNew" DECIMAL(12,2);

-- Step 2: Migrate data
UPDATE "Job" SET "budgetNew" = "budget"::DECIMAL(12,2);

-- Step 3: Update application
-- Deploy code using budgetNew

-- Step 4: Drop old, rename new
ALTER TABLE "Job" DROP COLUMN "budget";
ALTER TABLE "Job" RENAME COLUMN "budgetNew" TO "budget";
```

## Migration Checklist

### Pre-Migration

- [ ] Migration reviewed by at least 2 engineers
- [ ] Tested in local development
- [ ] Tested in staging environment
- [ ] Rollback plan documented
- [ ] Backup scheduled (production)
- [ ] Maintenance window communicated (production)
- [ ] Monitoring alerts configured

### During Migration

- [ ] Monitor migration progress
- [ ] Check for locking issues
- [ ] Verify application health
- [ ] Validate data integrity

### Post-Migration

- [ ] Verify all functionality works
- [ ] Check migration status
- [ ] Update documentation
- [ ] Remove temporary columns/tables (if any)
- [ ] Monitor for performance issues

## Rollback Procedures

See [Rollback Procedures](./rollback-procedures.md)

## Environment-Specific Considerations

### Development
- Use `db:migrate dev` for iterative development
- Reset database freely with `db:migrate reset`
- Seed data for consistent testing

### Staging
- Mirror production schema exactly
- Run migrations automatically on deploy
- Run integration tests after migrations
- Use production-like data volumes

### Production
- Require approval gate
- Schedule during low-traffic periods
- Take snapshot before migration
- Run in transaction where possible
- Have hotfix process for critical issues

## Tools

- **Prisma Migrate** - Primary migration tool
- **Prisma Studio** - Visual database inspection
- **GitHub Actions** - CI/CD pipeline
- **pg_dump/pg_restore** - Backup/restore

## Monitoring

- Migration duration metrics
- Lock wait times
- Application error rates during migration
- Database performance metrics

## Emergency Procedures

### Failed Migration in Production

1. **Don't panic** - Assess the situation
2. **Check application health** - Is it partially working?
3. **Check migration status** - `pnpm run db:migrate status`
4. **If partially applied** - May need manual intervention
5. **If failed cleanly** - Fix migration and re-run
6. **If data corruption** - Restore from backup

### Hotfix Migration

For critical production fixes:
1. Create hotfix branch from production tag
2. Create minimal migration
3. Test thoroughly in staging
4. Deploy with emergency approval
5. Backport to main branch

## Version Compatibility

| App Version | Min DB Version | Max DB Version |
|-------------|----------------|----------------|
| 1.0.x       | 1.0.0          | 1.0.x          |
| 1.1.x       | 1.0.0          | 1.1.x          |
| 2.0.x       | 2.0.0          | 2.0.x          |

## Best Practices

1. **One migration per logical change** - Don't bundle unrelated changes
2. **Descriptive names** - `add_user_verification_fields` not `update_user`
3. **Test down migration** - Ensure `migrate down` works
4. **Avoid raw SQL when possible** - Use Prisma schema
5. **Comment complex migrations** - Explain why, not what
6. **Batch large data changes** - Prevent lock contention
7. **Use advisory locks** - Prevent concurrent migrations
8. **Monitor pg_locks** - Check for blocking queries

## Troubleshooting

### Migration Stuck

```bash
# Check for locks
SELECT * FROM pg_locks WHERE NOT granted;

# Check active queries
SELECT * FROM pg_stat_activity WHERE state = 'active';

# Kill blocking query if needed
SELECT pg_terminate_backend(pid);
```

### Failed Migration

```bash
# Check status
pnpm run db:migrate status

# Resolve if marked as failed but actually applied
pnpm run db:migrate resolve --applied <migration_name>

# Or mark as rolled back
pnpm run db:migrate resolve --rolled-back <migration_name>
```

### Drift Detection

```bash
# Check for schema drift
pnpm run db:migrate diff --from-migrations prisma/migrations --to-schema-datamodel prisma/schema.prisma
```