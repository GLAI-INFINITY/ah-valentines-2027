# Security Documentation

## Security Model Overview

AH Valentine's 2027 implements a **defense-in-depth** security architecture with multiple layers:

1. **Database-Level Authorization (RLS)** — Primary enforcement layer
2. **Application-Level Validation** — Server Actions with Zod schemas
3. **Transport Security** — HTTPS/WSS only, secure headers
4. **Authentication** — Supabase Auth with email verification
5. **Audit Logging** — Immutable trail of all admin actions

## Threat Model

### Assets to Protect
| Asset | Classification | Protection |
|-------|---------------|------------|
| Real user identities (email, name) | **CRITICAL** | Separate tables, RLS, never in API responses |
| Private messages | **CRITICAL** | RLS, no admin access without investigation |
| Identity reveal consent | **CRITICAL** | Database-enforced mutual consent |
| Authentication credentials | **HIGH** | Supabase Auth (bcrypt, secure sessions) |
| Participant anonymous profiles | **MEDIUM** | Visible only to matched participants |
| Matching algorithm integrity | **HIGH** | Server-side only, transactional |
| Admin audit trail | **HIGH** | Immutable, append-only |

### Threat Actors
| Actor | Capabilities | Mitigations |
|-------|-------------|-------------|
| Unauthenticated attacker | Network access, public pages | Rate limiting, no sensitive data exposed |
| Authenticated participant | Valid session, own data | RLS prevents access to others' data |
| Malicious participant | Attempts to bypass consent | DB constraints, server-side validation |
| Compromised admin account | Admin dashboard access | Audit logs, no message access, MFA recommended |
| Insider (developer) | Code/database access | No secrets in code, RLS as source of truth |

## Authentication Security

### Supabase Auth Configuration
```sql
-- Password requirements (enforced by Supabase)
min_password_length = 12
password_min_entropy = 60

-- Session settings
jwt_expiry = 3600  -- 1 hour
enable_email_confirmations = true
```

### Password Requirements (Client + Server)
- Minimum 12 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number
- At least 1 special character
- Checked against breach databases (via Supabase)

### Session Management
- **Short-lived JWTs** (1 hour) with automatic refresh
- **Secure cookies** — HttpOnly, Secure, SameSite=Lax
- **Server-side session validation** via middleware on every request
- **Automatic logout** on password change or security events

### Email Verification
- Required before account activation
- Time-limited verification links (24 hours)
- Resend capability with rate limiting

## Authorization: Row Level Security (RLS)

### Principle: Database as Source of Truth
All authorization decisions are enforced at the database level via RLS policies. Application code **cannot bypass** these policies.

### Key RLS Patterns

#### 1. Own Data Access
```sql
CREATE POLICY "Users can view own profile" ON participant_profiles
  FOR SELECT USING (user_id = auth.uid());
```

#### 2. Matched Participant Access
```sql
CREATE POLICY "Matched participants can view anonymous profile" ON participant_profiles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM matches m
      WHERE m.status = 'active'
      AND (m.participant_a_id = participant_profiles.id OR m.participant_b_id = participant_profiles.id)
      AND (m.participant_a_id IN (SELECT id FROM participant_profiles WHERE user_id = auth.uid())
           OR m.participant_b_id IN (SELECT id FROM participant_profiles WHERE user_id = auth.uid()))
    )
  );
```

#### 3. Conversation-Scoped Access
```sql
CREATE POLICY "Participants can view conversation messages" ON messages
  FOR SELECT USING (
    conversation_id IN (
      SELECT id FROM conversations
      WHERE participant_a_id IN (SELECT id FROM participant_profiles WHERE user_id = auth.uid())
      OR participant_b_id IN (SELECT id FROM participant_profiles WHERE user_id = auth.uid())
    )
  );
```

#### 4. Admin Access (Metadata Only)
```sql
CREATE POLICY "Admins can view conversations metadata" ON conversations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM admin_users au
      WHERE au.user_id = auth.uid()
      AND au.accepted_at IS NOT NULL
    )
  );
-- NO policy for messages — admins CANNOT read private messages
```

### RLS Enforcement Checklist
- [x] Every table has RLS enabled
- [x] Every table has at least one policy
- [x] No `USING (true)` policies on sensitive tables
- [x] Admin policies use `admin_users` table (not user-editable fields)
- [x] Identity reveal table has NO admin policies
- [x] Messages table has NO admin read policy
- [x] Policies tested with multiple user contexts

## Mutual Identity Reveal — Security Critical

### Threat: One-Sided Identity Disclosure
**Risk**: Participant A reveals identity, Participant B sees it without consenting.

### Mitigation: Database-Enforced Mutual Consent

```sql
-- Identity reveal requires BOTH parties
CREATE TABLE identity_reveals (
  ...
  status identity_reveal_status NOT NULL DEFAULT 'pending',
  initiator_consented_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  recipient_consented_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  ...
);

-- Unique constraint prevents multiple pending reveals per match
CONSTRAINT one_pending_reveal_per_match UNIQUE (match_id, status)
  DEFERRABLE INITIALLY IMMEDIATE
```

### Reveal Flow (Atomic Transaction)
```sql
-- When recipient accepts:
BEGIN;
UPDATE identity_reveals
SET status = 'mutual_consent',
    recipient_consented_at = NOW(),
    completed_at = NOW()
WHERE id = $1
  AND status = 'pending'
  AND recipient_id = (SELECT id FROM participant_profiles WHERE user_id = auth.uid());

-- Verify mutual consent
SELECT * FROM identity_reveals WHERE id = $1 AND status = 'mutual_consent';
COMMIT;
```

### What Admins CANNOT Do
- ❌ Bypass mutual consent requirement
- ❌ Read identity reveals before mutual consent
- ❌ Force identity disclosure
- ❌ Access `identity_reveals` table at all (no RLS policy)

## Private Messaging Security

### Access Control
```sql
-- Only conversation participants can read messages
CREATE POLICY "Participants can view conversation messages" ON messages
  FOR SELECT USING (
    conversation_id IN (
      SELECT id FROM conversations
      WHERE participant_a_id IN (SELECT id FROM participant_profiles WHERE user_id = auth.uid())
      OR participant_b_id IN (SELECT id FROM participant_profiles WHERE user_id = auth.uid())
    )
  );

-- Only sender can insert their messages
CREATE POLICY "Participants can send messages" ON messages
  FOR INSERT WITH CHECK (
    sender_id IN (SELECT id FROM participant_profiles WHERE user_id = auth.uid())
    AND conversation_id IN (
      SELECT id FROM conversations
      WHERE status = 'active'
      AND (participant_a_id = sender_id OR participant_b_id = sender_id)
    )
  );
```

### Admin Investigation Protocol
If a safety report requires message review:
1. Admin opens report in dashboard
2. Clicks "Request Message Access" — creates audit log entry
3. Super admin approves — second audit log entry
4. Time-limited access granted via temporary policy
5. All access logged in `audit_logs` with IP, user agent, timestamp
6. Access auto-revokes after 24 hours

**No "god mode" or backdoor access to messages exists.**

## Input Validation & Injection Prevention

### Server Actions (All Mutations)
```typescript
// Every Server Action uses Zod validation
export async function createChatRequest(input: ChatRequestInput) {
  const validated = chatRequestSchema.parse(input); // Throws on invalid
  // ... database operation
}
```

### SQL Injection Prevention
- **Parameterized queries only** — Supabase client uses prepared statements
- **No raw SQL in application code** — All via Supabase client methods
- **RLS policies** — Even if injection occurred, policies limit damage

### XSS Prevention
- **React auto-escapes** — All dynamic content escaped by default
- **Content Security Policy** — Configured via Next.js headers
- **No `dangerouslySetInnerHTML`** — Not used in codebase
- **Sanitized user content** — Messages stored as plain text, rendered as text

## Rate Limiting & Abuse Prevention

### Supabase Built-in Limits
- Auth endpoints: 60 requests/hour per IP
- Database: 1000 requests/10 seconds per project
- Realtime: 1000 messages/second per project

### Application-Level Limits (Middleware)
```typescript
// src/middleware.ts
// - Login attempts: 5 per 15 minutes per IP
// - Registration: 3 per hour per IP
// - Password reset: 2 per hour per email
// - API routes: 100 per minute per user
```

### Additional Protections
- **CAPTCHA** on registration (recommended for production)
- **Email domain blocklist** for disposable emails
- **Username uniqueness** with case-insensitive check
- **Block list enforcement** at matching and chat request time

## Secure Headers (Next.js)

```typescript
// next.config.ts
async headers() {
  return [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        {
          key: 'Content-Security-Policy',
          value: [
            "default-src 'self'",
            "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data: https:",
            "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
          ].join('; '),
        },
      ],
    },
  ];
}
```

## Secrets Management

### Development
- `.env.local` — Local only, gitignored
- `.env.example` — Template with no real values
- Supabase CLI manages local secrets

### Production (Vercel)
```
NEXT_PUBLIC_SUPABASE_URL           → Vercel Environment Variable
NEXT_PUBLIC_SUPABASE_ANON_KEY      → Vercel Environment Variable
SUPABASE_SERVICE_ROLE_KEY          → Vercel Environment Variable (Secret)
RESEND_API_KEY                     → Vercel Environment Variable (Secret)
EMAIL_FROM                         → Vercel Environment Variable
```

**Never committed:**
- Service role keys
- Database passwords
- API keys
- JWT secrets
- Webhook secrets

### Secret Rotation
- Rotate Supabase service role key quarterly
- Rotate Resend API key quarterly
- Monitor for exposed secrets via GitHub secret scanning

## Audit Logging

### What's Logged
| Action | Logged | Details |
|--------|--------|---------|
| Admin login | ✅ | IP, user agent, timestamp |
| Participant suspension | ✅ | Admin, target, reason |
| Participant reinstatement | ✅ | Admin, target, reason |
| Matching round initiated | ✅ | Admin, round number, stats |
| Report decision | ✅ | Admin, report, action, reason |
| Message access request | ✅ | Admin, report, approval |
| Settings changes | ✅ | Admin, old/new values |
| Admin invitation | ✅ | Inviter, invitee, role |

### Audit Log Schema
```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  admin_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID,
  details JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Log Integrity
- **Append-only** — No UPDATE/DELETE policies for admins
- **Immutable** — `created_at` never changes
- **JSONB details** — Structured context for analysis

## Privacy & Data Protection

### Data Minimization
- Only collect: email, username, password, optional introduction
- No tracking, analytics, or third-party scripts
- No IP logging except for admin audit trail

### Data Retention
| Data Type | Retention | Deletion Trigger |
|-----------|-----------|------------------|
| Participant profiles | 90 days post-event | Manual cleanup job |
| Messages | 90 days post-event | Manual cleanup job |
| Matches | 90 days post-event | Manual cleanup job |
| Identity reveals | 90 days post-event | Manual cleanup job |
| Reports & moderation | 1 year | Legal requirement |
| Audit logs | 3 years | Compliance |
| Auth users | Until deletion requested | User request |

### User Rights (GDPR/CCPA)
- **Access** — Export all personal data via dashboard
- **Rectification** — Update profile via settings
- **Erasure** — "Delete Account" in settings (soft delete, anonymize)
- **Portability** — JSON export of all data
- **Restriction** — Withdraw from event (stops matching/messaging)

### Data Processing Agreement
Supabase DPA signed and on file. No other subprocessors.

## Security Testing

### Automated
```bash
# Dependency scanning
pnpm audit

# SAST (Semgrep rules)
pnpm security:scan

# Container scanning (if using Docker)
docker scan ah-valentines-2027
```

### Manual (Pre-Launch)
- [ ] OWASP Top 10 review
- [ ] Authentication flow testing
- [ ] Authorization bypass attempts
- [ ] Identity reveal logic verification
- [ ] Message access control testing
- [ ] Admin privilege escalation testing
- [ ] Rate limiting verification
- [ ] Input validation fuzzing
- [ ] CSP header verification
- [ ] Cookie security flags verification

### Penetration Testing
- Annual third-party pentest recommended
- Scope: Full application + Supabase configuration
- Remediation SLA: Critical 24h, High 72h, Medium 2 weeks

## Incident Response

### Severity Levels
| Level | Examples | Response Time |
|-------|----------|---------------|
| **Critical** | Identity leak, message exposure, auth bypass | 1 hour |
| **High** | Admin account compromise, RLS policy gap | 4 hours |
| **Medium** | Rate limit bypass, information disclosure | 24 hours |
| **Low** | Cosmetic issues, non-exploitable bugs | Next sprint |

### Response Process
1. **Detect** — Monitoring alert or user report
2. **Assess** — Determine severity, affected data
3. **Contain** — Disable feature, revoke sessions, block IPs
4. **Investigate** — Root cause, data impact assessment
5. **Remediate** — Fix vulnerability, rotate secrets
6. **Notify** — Affected users, authorities (if required)
7. **Document** — Post-incident report, lessons learned

### Contacts
- **Security Email**: security@ahvalentines.com
- **Incident Commander**: [Name], CTO
- **Legal**: [Name], Legal Counsel

## Compliance

| Standard | Status | Notes |
|----------|--------|-------|
| GDPR | ✅ Compliant | Data minimization, user rights, DPA |
| CCPA | ✅ Compliant | California user rights |
| SOC 2 Type II | 📋 Planned | Via Supabase + Vercel |
| ISO 27001 | 📋 Planned | Future certification |

## Security Checklist (Pre-Launch)

### Authentication
- [ ] Email verification required
- [ ] Strong password policy enforced
- [ ] Password reset tokens expire (1 hour)
- [ ] Session timeout configured (1 hour)
- [ ] Secure cookie flags set
- [ ] Rate limiting on auth endpoints

### Authorization
- [ ] RLS enabled on ALL tables
- [ ] Policies tested with multiple roles
- [ ] No admin bypass of mutual consent
- [ ] No admin access to private messages
- [ ] Block enforcement at database level

### Data Protection
- [ ] HTTPS everywhere (HSTS)
- [ ] CSP headers configured
- [ ] No secrets in codebase
- [ ] PII encrypted at rest (Supabase default)
- [ ] PII encrypted in transit (TLS 1.3)
- [ ] Data retention policy documented

### Application Security
- [ ] All mutations via Server Actions + Zod
- [ ] No raw SQL in application code
- [ ] No `dangerouslySetInnerHTML`
- [ ] File uploads restricted (if applicable)
- [ ] Error messages don't leak info
- [ ] Logging doesn't include PII

### Infrastructure
- [ ] Supabase RLS verified
- [ ] Vercel edge network configured
- [ ] Domain DNSSEC enabled
- [ ] CAA records for SSL
- [ ] Security.txt published

### Operational
- [ ] Audit logging functional
- [ ] Monitoring alerts configured
- [ ] Incident response plan documented
- [ ] Backup strategy tested
- [ ] Secret rotation schedule defined