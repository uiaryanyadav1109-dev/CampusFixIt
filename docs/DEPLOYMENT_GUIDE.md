# PILOT DEPLOYMENT & PRODUCTION RUNBOOK — CAMPUSFIXIT

This guide provides step-by-step instructions for deploying CampusFixIt to staging, Vercel, or custom server infrastructure.

---

## 1. Prerequisites & Required Services

Before deploying, ensure you have provisioned:
1. **PostgreSQL Database:** Neon, Supabase, or AWS RDS PostgreSQL.
2. **S3-Compatible Object Storage:** Neon Object Storage, Cloudflare R2, AWS S3, or MinIO.
3. **Email Provider:** Resend account with a verified domain (e.g. `college.edu`).
4. **Node.js Environment:** Node.js v20.x or v22.x LTS.

---

## 2. Environment Variables Configuration

Set these variables in your deployment platform (e.g. Vercel Project Settings $\to$ Environment Variables):

```ini
# Database (PostgreSQL with pooling & direct migration URL)
DATABASE_URL="postgresql://neondb_owner:PASSWORD@ep-xxx-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://neondb_owner:PASSWORD@ep-xxx.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"

# NextAuth v5
AUTH_SECRET="your-32-character-random-hex-secret"
APP_URL="https://campusfixit.college.edu"
ALLOWED_EMAIL_DOMAIN="college.edu"

# S3-Compatible Storage
STORAGE_ENDPOINT="https://br-aged-smoke-biqvz2zo.storage.c-5.ap-southeast-1.aws.neon.tech"
STORAGE_BUCKET="assets"
STORAGE_ACCESS_KEY_ID="nak_live_xxx"
STORAGE_SECRET_ACCESS_KEY="nsk_live_xxx"
STORAGE_REGION="ap-southeast-1"

# Email Notifications (Resend)
RESEND_API_KEY="re_xxx"
EMAIL_FROM="no-reply@college.edu"

# Automation & Cron Protection
CRON_SECRET="your-random-cron-secret-token"

# Environment
NODE_ENV="production"
DEMO_MODE="false"
```

---

## 3. Database Migration & Seeding Steps

Deploy schema migrations and seed initial roles, departments, locations, and super-admin:

```bash
# 1. Apply Prisma migrations
npx prisma migrate deploy

# 2. Seed initial master data (idempotent)
npm run db:seed
```

---

## 4. Scheduling the 48-Hour Auto-Close Cron

### On Vercel
Add the cron configuration to `vercel.json` in the root:
```json
{
  "crons": [
    {
      "path": "/api/cron/auto-close",
      "schedule": "0 * * * *"
    }
  ]
}
```

### On Linux Server / Systemd
```bash
# Add to crontab
0 * * * * curl -X POST https://campusfixit.college.edu/api/cron/auto-close \
  -H "Authorization: Bearer $CRON_SECRET"
```

---

## 5. Backup & Disaster Recovery

### Database Backup
```bash
pg_dump -d "$DIRECT_URL" -Fc -f "campusfixit_backup_$(date +%Y%m%d_%H%M%S).dump"
```

### Database Restore
```bash
pg_restore -d "$DIRECT_URL" --clean --if-exists "campusfixit_backup_YYYYMMDD_HHMMSS.dump"
```

### Storage Orphan Cleanup
Run the orphan detection tool periodically:
```bash
npx tsx scripts/storage-cleanup.ts --retention-hours=24
```
