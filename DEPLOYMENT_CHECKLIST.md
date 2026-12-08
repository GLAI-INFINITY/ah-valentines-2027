# AH Valentine's 2027 - Deployment Checklist

**Version**: 1.0.0  
**Date**: 2026-12-06  
**Target Launch**: Valentine's Day 2027 (2027-02-14)

---

## Pre-Deployment Checklist

### 1. Supabase Production Setup

#### Project Creation
- [ ] Create new Supabase project: `ah-valentines-2027-prod`
- [ ] Choose region closest to target audience (e.g., US East - `us-east-1`)
- [ ] Set project password and save securely
- [ ] Note Project Reference ID and API keys

#### Database Migration
- [ ] Run all migrations in order:
  ```bash
  # In Supabase Dashboard > SQL Editor, run each migration file:
  # supabase/migrations/001_initial_schema.sql
  # supabase/migrations/002_rls_policies.sql
  # supabase/migrations/003_realtime.sql
  # supabase/migrations/004_functions.sql
  # supabase/migrations/005_admin_tables.sql
  ```
- [ ] Verify all tables created: `participants`, `matches`, `chat_requests`, `conversations`, `messages`, `blocks`, `reports`, `identity_reveal_requests`, `matching_rounds`, `audit_logs`, `admin_users`
- [ ] Verify RLS enabled on all tables
- [ ] Verify all policies created and working
- [ ] Verify indexes created for performance

#### Auth Configuration
- [ ] Configure Email Auth provider (enable email/password)
- [ ] Set Site URL: `https://your-production-domain.com`
- [ ] Add Redirect URLs:
  - `https://your-production-domain.com/auth/callback`
  - `https://your-production-domain.com/login`
  - `https://your-production-domain.com/register`
- [ ] Configure Email Templates:
  - [ ] Confirmation email
  - [ ] Password reset email
  - [ ] Magic link email (if used)
- [ ] Set Password Requirements:
  - Min length: 12
  - Require special characters: Yes
- [ ] Enable Email Confirmation: Yes
- [ ] Configure Rate Limits (Auth):
  - Sign up: 5/hour/IP
  - Sign in: 10/hour/IP
  - Password reset: 3/hour/IP

#### Realtime Configuration
- [ ] Enable Realtime for tables:
  - [ ] `chat_requests`
  - [ ] `conversations`
  - [ ] `messages`
  - [ ] `identity_reveal_requests`
  - [ ] `notifications`
- [ ] Verify Realtime publication created

#### Storage (if needed later)
- [ ] Create bucket for avatars (if adding profile images)
- [ ] Set bucket policies

#### Edge Functions (for rate limiting)
- [ ] Deploy rate limiting edge function (optional but recommended)
- [ ] Configure Supabase to use edge function for auth endpoints

---

### 2. Vercel Deployment Setup

#### Project Creation
- [ ] Import GitHub repository to Vercel
- [ ] Configure Build Settings:
  - Framework Preset: Next.js
  - Build Command: `pnpm build`
  - Output Directory: `.next`
  - Install Command: `pnpm install`
  - Node.js Version: 20.x
- [ ] Set Root Directory: `./` (if monorepo, adjust accordingly)

#### Environment Variables (Production)
Add all variables from `.env.production.example`:
- [ ] `NEXT_PUBLIC_SUPABASE_URL`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `NEXT_PUBLIC_APP_URL`
- [ ] `NEXT_PUBLIC_APP_NAME`
- [ ] `NEXT_PUBLIC_EVENT_YEAR`
- [ ] `NEXT_PUBLIC_AUTH_REDIRECT_URL`
- [ ] `NEXT_PUBLIC_MIN_PASSWORD_LENGTH`
- [ ] `NEXT_PUBLIC_REQUIRE_SPECIAL_CHARS`
- [ ] `NEXT_PUBLIC_MIN_MATCHING_PARTICIPANTS`
- [ ] `NEXT_PUBLIC_MAX_MATCHES_PER_ROUND`
- [ ] `NEXT_PUBLIC_MAX_MESSAGE_LENGTH`
- [ ] `NEXT_PUBLIC_CONVERSATION_TIMEOUT_DAYS`
- [ ] `ADMIN_EMAILS`
- [ ] `NEXT_PUBLIC_ENABLE_IDENTITY_REVEAL`
- [ ] `NEXT_PUBLIC_ENABLE_BLOCK_REPORT`
- [ ] `NEXT_PUBLIC_ENABLE_MATCHING`

Optional (but recommended):
- [ ] `UPSTASH_REDIS_REST_URL`
- [ ] `UPSTASH_REDIS_REST_TOKEN`
- [ ] `SENTRY_DSN`

#### Environment Variables (Preview/Development)
- [ ] Create separate Supabase project for preview/staging
- [ ] Set preview-specific environment variables
- [ ] Enable "Preview Deployments" for PRs

#### Domains
- [ ] Add production domain: `your-domain.com`
- [ ] Add www subdomain: `www.your-domain.com`
- [ ] Configure DNS (A record to Vercel IP, CNAME for www)
- [ ] Verify SSL certificate provisioned

#### Security Headers
- [ ] Verify `vercel.json` headers are applied
- [ ] Test CSP doesn't break functionality
- [ ] Verify `X-Frame-Options: DENY`
- [ ] Verify `X-Content-Type-Options: nosniff`

---

### 3. Admin User Setup

#### Create Initial Admin
- [ ] Sign up first admin user via `/register`
- [ ] In Supabase Dashboard > Authentication > Users, copy user ID
- [ ] In SQL Editor, run:
  ```sql
  INSERT INTO admin_users (user_id, role, permissions)
  VALUES ('copied-user-id', 'super_admin', '{"all": true}');
  ```
- [ ] Verify admin can access `/admin` dashboard

#### Add Additional Admins
- [ ] Have other admins register
- [ ] Add them via Admin Dashboard > Participants > Set as Admin
- [ ] Or run SQL for each:
  ```sql
  INSERT INTO admin_users (user_id, role, permissions)
  VALUES ('user-id', 'admin', '{"participants": true, "reports": true, "conversations": true}');
  ```

---

### 4. Pre-Launch Testing

#### Automated Tests
- [ ] Run unit tests: `pnpm test:unit` (all 48 validation tests pass)
- [ ] Run integration tests: `pnpm test:integration` (all 14 integration tests pass)
- [ ] Run E2E tests locally: `pnpm test:e2e` (all 24 E2E tests pass)

#### Manual Testing Checklist

##### Authentication Flow
- [ ] Register new user with valid data
- [ ] Verify email confirmation sent
- [ ] Click confirmation link → redirects to login
- [ ] Login with confirmed account
- [ ] Test forgot password flow
- [ ] Test reset password flow
- [ ] Test invalid login (wrong password)
- [ ] Test rate limiting on auth endpoints

##### Profile Management
- [ ] Complete profile setup after first login
- [ ] Edit profile (display name, introduction)
- [ ] Verify profile preview updates live
- [ ] Test password strength meter
- [ ] Test profile validation (character limits, special chars)

##### Matching System
- [ ] Create matching round as admin
- [ ] Verify eligible participants selected
- [ ] Run matching engine
- [ ] Verify matches created correctly
- [ ] Check match cards appear on user dashboard
- [ ] Verify no self-matches
- [ ] Verify no duplicate matches in same round

##### Chat Requests
- [ ] Send chat request to match
- [ ] Receive chat request notification
- [ ] Accept chat request → conversation created
- [ ] Decline chat request → request marked declined
- [ ] Verify mutual consent required

##### Messaging
- [ ] Send messages in active conversation
- [ ] Real-time message delivery
- [ ] Message status indicators (sent, delivered, read)
- [ ] Test message length limits
- [ ] Test XSS prevention in messages

##### Identity Reveal
- [ ] Request identity reveal
- [ ] Receive reveal request notification
- [ ] Accept reveal → real names visible to both
- [ ] Decline reveal → request marked declined
- [ ] Verify mutual consent enforced at DB level

##### Safety Features
- [ ] Block user → cannot message, matched again
- [ ] Report user → appears in admin reports
- [ ] End conversation → marked ended, no new messages
- [ ] View blocked users list
- [ ] Unblock user

##### Admin Dashboard
- [ ] Access `/admin` as admin
- [ ] View dashboard stats
- [ ] Manage participants (search, filter, status toggle)
- [ ] Review reports (dismiss, warn, suspend, ban)
- [ ] Monitor conversations
- [ ] View matches by round
- [ ] Create/run matching rounds
- [ ] View audit logs

##### Public Pages
- [ ] Landing page loads correctly
- [ ] Privacy Policy accessible
- [ ] Terms of Service accessible
- [ ] Safety Guidelines accessible
- [ ] Help Center search works
- [ ] About page loads
- [ ] How It Works page loads
- [ ] FAQ page loads
- [ ] Contact form submits

##### Mobile Responsiveness
- [ ] Test all pages at 375px width
- [ ] Test all pages at 768px width
- [ ] Test all pages at 1440px width
- [ ] Verify touch targets >= 44px
- [ ] Verify no horizontal scrolling

##### Accessibility
- [ ] Run axe-core audit on key pages
- [ ] Verify color contrast ratios (WCAG AA)
- [ ] Test keyboard navigation
- [ ] Verify ARIA labels on interactive elements
- [ ] Test screen reader announcements

---

### 5. Security Verification

#### Penetration Testing (Recommended)
- [ ] Test RLS policies with different user contexts
- [ ] Attempt IDOR on matches, conversations, messages
- [ ] Test race conditions on chat request acceptance
- [ ] Test race conditions on identity reveal
- [ ] Fuzz all Server Action inputs
- [ ] Test unauthorized Realtime subscriptions
- [ ] Test admin privilege escalation

#### Security Headers Verification
- [ ] `X-Frame-Options: DENY`
- [ ] `X-Content-Type-Options: nosniff`
- [ ] `Referrer-Policy: strict-origin-when-cross-origin`
- [ ] `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- [ ] CSP allows required resources, blocks others

#### Dependency Scanning
- [ ] Run `pnpm audit` - no critical/high vulnerabilities
- [ ] Run `pnpm audit --prod` - no production vulnerabilities
- [ ] Check for outdated packages: `pnpm outdated`
- [ ] Configure Dependabot/Snyk for ongoing scanning

---

### 6. Performance Verification

#### Build Performance
- [ ] Build completes in < 3 minutes
- [ ] Bundle size within limits (check Vercel output)
- [ ] Static pages generated correctly (40 routes)

#### Runtime Performance
- [ ] LCP < 2.5s on key pages
- [ ] FID < 100ms
- [ ] CLS < 0.1
- [ ] TTFB < 600ms

#### Database Performance
- [ ] Query plans for key queries (EXPLAIN ANALYZE)
- [ ] Indexes used for common queries
- [ ] Connection pooling configured (Supabase default)

---

### 7. Monitoring & Alerting Setup

#### Vercel Analytics
- [ ] Enable Vercel Analytics
- [ ] Enable Vercel Speed Insights
- [ ] Configure custom events for key actions

#### Error Tracking (Sentry)
- [ ] Create Sentry project
- [ ] Add DSN to environment variables
- [ ] Configure source maps upload
- [ ] Set up alerting for error spikes

#### Supabase Monitoring
- [ ] Enable Database Metrics
- [ ] Set up alerts for:
  - High CPU usage
  - High connection count
  - Failed auth attempts
  - Realtime message throughput

#### Uptime Monitoring
- [ ] Configure uptime checks (Vercel, Pingdom, or UptimeRobot)
- [ ] Check `/` and `/api/health` endpoints
- [ ] Alert on downtime > 1 minute

---

### 8. Launch Day Checklist (2027-02-14)

#### T-24 Hours
- [ ] Final production deploy
- [ ] Smoke test all critical flows
- [ ] Verify admin dashboard accessible
- [ ] Confirm Supabase project on paid plan (Pro)
- [ ] Confirm Vercel on Pro/Enterprise plan
- [ ] Verify DNS propagated
- [ ] Send launch announcement to team

#### T-1 Hour
- [ ] Final smoke test
- [ ] Verify monitoring dashboards green
- [ ] Team on standby for issues
- [ ] Rollback plan documented

#### Launch (T-0)
- [ ] Deploy to production
- [ ] Verify live site accessible
- [ ] Test registration flow end-to-end
- [ ] Monitor error rates
- [ ] Monitor performance metrics
- [ ] Monitor Supabase metrics

#### T+1 Hour
- [ ] Verify first registrations working
- [ ] Check admin dashboard for activity
- [ ] Confirm emails delivering
- [ ] Check for any error spikes

#### T+24 Hours
- [ ] Review metrics and error logs
- [ ] Check user feedback channels
- [ ] Verify matching rounds can be created
- [ ] Document any issues for retrospective

---

### 9. Post-Launch

#### Week 1
- [ ] Daily metrics review
- [ ] Address any critical bugs
- [ ] Monitor matching round creation
- [ ] Review and resolve reports promptly
- [ ] Collect user feedback

#### Month 1
- [ ] Performance review
- [ ] Security audit follow-up
- [ ] Feature usage analysis
- [ ] Plan improvements for next year

---

## Rollback Procedure

If critical issue detected:

1. **Vercel Rollback**: 
   - Go to Vercel Dashboard > Deployments
   - Click "..." on previous working deployment
   - Select "Promote to Production"

2. **Database Rollback** (if migration issue):
   - Supabase Point-in-Time Recovery (PITR)
   - Restore to timestamp before migration
   - Requires Pro plan+

3. **Feature Flags**:
   - Disable problematic features via env vars:
   - `NEXT_PUBLIC_ENABLE_MATCHING=false`
   - `NEXT_PUBLIC_ENABLE_IDENTITY_REVEAL=false`
   - `NEXT_PUBLIC_ENABLE_BLOCK_REPORT=false`
   - Redeploy (fast, ~30s on Vercel)

---

## Emergency Contacts

| Role | Name | Contact |
|------|------|---------|
| Tech Lead | | |
| DevOps | | |
| Security | | |
| Supabase Support | | support@supabase.com |
| Vercel Support | | support@vercel.com |

---

## Sign-Off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Tech Lead | | | |
| Security Reviewer | | | |
| Product Owner | | | |
| DevOps | | | |

---

## Notes

- All environment variables must be set in **Vercel Dashboard**, not in repository
- Supabase Service Role Key must **never** be exposed client-side
- Admin emails must be verified before granting admin access
- Keep this checklist updated for future deployments
- Archive this checklist after successful launch for reference