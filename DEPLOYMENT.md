# Deployment Guide

## Overview

This guide covers deploying AH Valentine's 2027 to production using Vercel and Supabase.

## Prerequisites

- GitHub repository with the codebase
- Vercel account
- Supabase project (production)
- Domain name (optional but recommended)
- Resend account for transactional emails

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   GitHub    │────▶│   Vercel    │────▶│  Supabase   │
│  (Source)   │     │  (Hosting)  │     │  (Backend)  │
└─────────────┘     └─────────────┘     └─────────────┘
                           │
                           ▼
                    ┌─────────────┐
                    │   Domain    │
                    │   (DNS)     │
                    └─────────────┘
```

## Step 1: Supabase Production Setup

### 1.1 Create Production Project
1. Go to [supabase.com](https://supabase.com) → New Project
2. Choose organization, name: `ah-valentines-2027-prod`
3. Set database password (save securely!)
4. Select region closest to users
5. Wait for provisioning (~2 minutes)

### 1.2 Run Migrations
```bash
# Link local to remote
pnpm supabase link --project-ref <your-project-ref>

# Push migrations
pnpm supabase db push

# Or use Supabase Dashboard SQL Editor to run migration files
```

### 1.3 Configure Auth
1. **Authentication → Providers** → Enable Email/Password
2. **Authentication → Settings** → Configure:
   - Site URL: `https://yourdomain.com`
   - Redirect URLs:
     - `https://yourdomain.com/auth/verify-email`
     - `https://yourdomain.com/auth/reset-password`
   - Email confirmations: **Enabled**
   - Secure password requirements: **Enabled**
   - JWT expiry: 3600 (1 hour)

### 1.4 Configure Email (Resend)
1. **Authentication → Settings → SMTP Settings** → Use custom SMTP
2. Get credentials from [Resend](https://resend.com):
   - Host: `smtp.resend.com`
   - Port: `587`
   - Username: `resend`
   - Password: Your Resend API key
   - Sender email: `noreply@yourdomain.com`
3. **Authentication → Email Templates** → Customize:
   - Confirm signup
   - Reset password
   - Magic link (if used)

### 1.5 Enable Realtime
Go to **Database → Replication** → Enable for tables:
- `messages`
- `chat_requests`
- `conversations`
- `notifications`
- `matches`
- `identity_reveals`

### 1.6 Configure Storage (if needed)
- **Storage → Buckets** → Create bucket for avatars/uploads
- Set RLS policies for bucket access

### 1.7 Get Production Credentials
From **Settings → API**:
- Project URL: `https://<ref>.supabase.co`
- Anon/Public key: `eyJ...`
- Service Role key: `eyJ...` (keep secret!)

## Step 2: Vercel Deployment

### 2.1 Import Project
1. Go to [vercel.com](https://vercel.com) → Add New → Project
2. Import from GitHub: `ah-valentines-2027`
3. Configure:
   - Framework Preset: Next.js
   - Root Directory: `./` (or `apps/web` if monorepo)
   - Build Command: `pnpm build`
   - Output Directory: `.next`
   - Install Command: `pnpm install`

### 2.2 Environment Variables
Add in **Settings → Environment Variables**:

| Variable | Value | Environment |
|----------|-------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` | Production, Preview, Development |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `<anon-key>` | Production, Preview, Development |
| `SUPABASE_SERVICE_ROLE_KEY` | `<service-role-key>` | **Production only** (Secret) |
| `NEXT_PUBLIC_SITE_URL` | `https://yourdomain.com` | Production, Preview |
| `RESEND_API_KEY` | `re_...` | **Production only** (Secret) |
| `EMAIL_FROM` | `AH Valentine's 2027 <noreply@yourdomain.com>` | Production, Preview |

### 2.3 Deploy
1. Click **Deploy**
2. Wait for build (~3-5 minutes)
3. Verify deployment at provided `.vercel.app` URL

## Step 3: Custom Domain

### 3.1 Add Domain in Vercel
1. **Settings → Domains** → Add `yourdomain.com`
2. Add `www.yourdomain.com` as alias (redirects to apex)

### 3.2 Configure DNS
At your DNS provider (Cloudflare, Namecheap, etc.):

**Apex Domain (yourdomain.com):**
| Type | Name | Value |
|------|------|-------|
| A | @ | 76.76.21.21 |
| AAAA | @ | 2606:4700:4700::1111 |

**WWW Subdomain:**
| Type | Name | Value |
|------|------|-------|
| CNAME | www | cname.vercel-dns.com |

### 3.3 SSL/TLS
- Vercel provisions Let's Encrypt certificates automatically
- Enable **Enforce HTTPS** in Vercel domain settings
- HSTS enabled via Next.js headers

### 3.4 Update Supabase
1. **Authentication → Settings** → Update Site URL to `https://yourdomain.com`
2. Add redirect URLs for new domain
3. **Authentication → Email Templates** → Update links if hardcoded

## Step 4: Email Configuration (Resend)

### 4.1 Verify Domain
1. In Resend → Domains → Add `yourdomain.com`
2. Add DNS records provided by Resend:
   - SPF (TXT)
   - DKIM (CNAME × 2)
   - DMARC (TXT)
3. Wait for verification (green checkmark)

### 4.2 Configure Sender
- Sender: `AH Valentine's 2027 <noreply@yourdomain.com>`
- Reply-to: `support@yourdomain.com` (optional)

### 4.3 Test Emails
```bash
# From Supabase Dashboard → Authentication → Users → Invite User
# Or trigger password reset from deployed site
```

## Step 5: Pre-Launch Checklist

### Security
- [ ] All environment variables set in Vercel (not `.env.local`)
- [ ] Service role key only in Production environment
- [ ] CSP headers working (check browser dev tools)
- [ ] HSTS enabled
- [ ] Rate limiting verified
- [ ] RLS policies tested on production database

### Functionality
- [ ] Registration → Email verification → Login flow
- [ ] Password reset flow
- [ ] Matching (admin trigger)
- [ ] Chat requests → Conversations → Messaging
- [ ] Identity reveal mutual consent
- [ ] Block/Report functionality
- [ ] Admin dashboard access
- [ ] Real-time notifications
- [ ] Mobile responsiveness

### Performance
- [ ] Lighthouse score > 90
- [ ] Core Web Vitals passing
- [ ] Images optimized
- [ ] Bundle size reasonable (< 200KB JS)

### Monitoring
- [ ] Vercel Analytics enabled
- [ ] Supabase metrics monitored
- [ ] Error tracking (Sentry) configured
- [ ] Uptime monitoring (optional)

## Step 6: Launch Day

### 6.1 Final Steps
1. Open registration in Supabase: `UPDATE event_settings SET registration_open = true;`
2. Announce to participants
3. Monitor:
   - Vercel Functions → Invocations, Errors
   - Supabase Dashboard → Database CPU, Connections, Realtime
   - Resend → Delivery rates, Bounces

### 6.2 Rollback Plan
If critical issue:
```bash
# Vercel: Promote previous deployment
vercel rollback <deployment-url>

# Supabase: Revert migration (if needed)
pnpm supabase db reset --linked  # DANGER: Data loss!
# Better: Deploy fix forward
```

## Environment-Specific Configurations

### Development (Local)
```bash
# Start local Supabase
pnpm supabase start

# Run dev server
pnpm dev
```
- Uses local Supabase (port 54321)
- Email via Inbucket (port 54324)
- No real emails sent

### Preview (Vercel Preview Deployments)
- Automatic for each PR
- Uses production Supabase (read-only recommended)
- Separate preview URL for testing

### Production
- Vercel Production deployment
- Production Supabase project
- Real emails via Resend
- Custom domain with SSL

## Database Backup & Recovery

### Automated (Supabase)
- Daily backups retained for 7 days (Pro plan)
- Point-in-time recovery (PITR) available
- Download from Dashboard → Database → Backups

### Manual Backup
```bash
# Full backup
pg_dump -h <host> -U postgres -d postgres > backup_$(date +%Y%m%d).sql

# Schema only
pg_dump -h <host> -U postgres -d postgres --schema-only > schema_backup.sql

# Data only
pg_dump -h <host> -U postgres -d postgres --data-only > data_backup.sql
```

### Recovery
```bash
# Restore from backup
psql -h <host> -U postgres -d postgres < backup_20240115.sql
```

## Scaling Considerations

| Component | Free Tier Limits | Pro Plan | Scaling Action |
|-----------|-----------------|----------|----------------|
| Vercel Functions | 100GB-hours/mo | Unlimited | Auto-scales |
| Supabase Database | 500MB | 8GB + | Upgrade plan |
| Supabase Realtime | 200 concurrent | 2000 concurrent | Upgrade plan |
| Supabase Auth | 50k MAU | 100k MAU | Upgrade plan |
| Resend Emails | 3k/month | 50k/month | Upgrade plan |

## Troubleshooting

### Build Failures
```bash
# Clear cache and rebuild
pnpm clean
pnpm install
pnpm build
```

### Supabase Connection Issues
- Check `NEXT_PUBLIC_SUPABASE_URL` format (must include `https://`)
- Verify anon key matches project
- Check Supabase project not paused

### Real-time Not Working
- Verify Realtime enabled for tables
- Check WebSocket connection in browser dev tools
- Verify `NEXT_PUBLIC_SUPABASE_URL` accessible

### Email Not Sending
- Check Resend domain verification
- Verify SMTP settings in Supabase
- Check Resend dashboard for delivery errors
- Test with `supabase auth resend` CLI command

## Maintenance Windows

- **Weekly**: Dependency updates (`pnpm update`), security audit
- **Monthly**: Database vacuum/analyze, backup verification
- **Quarterly**: Secret rotation, penetration testing, dependency upgrades
- **Event Period**: Daily monitoring, on-call rotation

## Support Contacts

| Service | Support Channel |
|---------|----------------|
| Vercel | vercel.com/support |
| Supabase | supabase.com/support |
| Resend | resend.com/support |
| Domain | Your registrar |