# ENVIRONMENT VARIABLES SPECIFICATION — CAMPUSFIXIT

All environment variables used by the application are strictly validated at boot time in `src/lib/env.ts` using Zod.

| Variable | Required in Prod | Purpose | Example |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | **Yes** | Pooled connection string to PostgreSQL | `postgresql://user:pass@ep-pooler.aws.neon.tech/neondb?sslmode=require` |
| `DIRECT_URL` | **Yes** | Direct unpooled connection string for migrations | `postgresql://user:pass@ep.aws.neon.tech/neondb?sslmode=require` |
| `AUTH_SECRET` | **Yes** | Secret used to sign NextAuth session JWT tokens | `openssl rand -hex 32` |
| `ALLOWED_EMAIL_DOMAIN` | **Yes** | Institutional domain for student/staff logins | `college.edu` |
| `APP_URL` | **Yes** | Public canonical URL of the application | `https://campusfixit.college.edu` |
| `STORAGE_ENDPOINT` | Optional* | S3-compatible object storage endpoint | `https://xxx.storage.neon.tech` |
| `STORAGE_BUCKET` | Optional* | Bucket name for uploaded media | `assets` |
| `STORAGE_ACCESS_KEY_ID` | Optional* | S3 storage access key | `nak_live_xxx` |
| `STORAGE_SECRET_ACCESS_KEY` | Optional* | S3 storage secret key | `nsk_live_xxx` |
| `STORAGE_REGION` | Optional* | S3 region (default: `auto` or `ap-southeast-1`) | `ap-southeast-1` |
| `CRON_SECRET` | **Yes** | Authorization secret guarding `/api/cron/*` | `my-secure-cron-token` |
| `RESEND_API_KEY` | Optional | Resend API key for sending transactional emails | `re_123456789` |
| `EMAIL_FROM` | Optional | Outgoing sender email address | `no-reply@college.edu` |
| `NODE_ENV` | **Yes** | Runtime mode (`development`, `test`, `production`) | `production` |
| `DEMO_MODE` | No | Enables mock fallback in dev only (rejected in prod) | `false` |

*\*If cloud storage credentials are not provided, CampusFixIt automatically persists all uploaded files to disk in `.uploads/`.*
