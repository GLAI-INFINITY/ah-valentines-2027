# Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            AH Valentine's 2027                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐               │
│  │   Browser    │     │   Browser    │     │   Browser    │               │
│  │ (Participant)│     │ (Participant)│     │   (Admin)    │               │
│  └──────┬───────┘     └──────┬───────┘     └──────┬───────┘               │
│         │                    │                    │                        │
│         ▼                    ▼                    ▼                        │
│  ┌──────────────────────────────────────────────────────────────────┐     │
│  │                    Next.js 15 (Vercel Edge)                      │     │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌───────────┐  │     │
│  │  │  Public     │ │  Participant│ │   Admin     │ │  API/     │  │     │
│  │  │  Pages      │ │  Routes     │ │  Routes     │ │  Actions  │  │     │
│  │  └─────────────┘ └─────────────┘ └─────────────┘ └───────────┘  │     │
│  │  ┌─────────────────────────────────────────────────────────────┐  │     │
│  │  │              Middleware (Auth, Rate Limiting)               │  │     │
│  │  └─────────────────────────────────────────────────────────────┘  │     │
│  └────────────────────────────────┬────────────────────────────────┘     │
│                                   │                                      │
│         ┌─────────────────────────┼─────────────────────────┐            │
│         ▼                         ▼                         ▼            │
│  ┌─────────────┐          ┌─────────────┐          ┌─────────────┐      │
│  │  Supabase   │          │  Supabase   │          │  Supabase   │      │
│  │   Auth      │          │  Database   │          │  Realtime   │      │
│  │             │          │  (PostgreSQL)│         │  (WebSocket)│      │
│  │ - Email/Pass│          │             │          │             │      │
│  │ - Sessions  │          │ - RLS       │          │ - Messages  │      │
│  │ - Password  │          │ - Triggers  │          │ - Notifs    │      │
│  │   Reset     │          │ - Functions │          │ - Presence  │      │
│  └─────────────┘          └─────────────┘          └─────────────┘      │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Core Design Principles

### 1. Server-First Architecture
- **Server Components by default** — Minimize client-side JavaScript
- **Server Actions for mutations** — Direct database access without API layer
- **Middleware for auth** — Centralized session validation

### 2. Database as Authorization Layer
- **Row Level Security (RLS)** on every table
- **Policy-driven access control** — No application-layer permission checks needed for reads
- **Mutual consent enforced via constraints** — Identity reveal requires both parties

### 3. Real-time via Supabase
- **WebSocket connections** managed by Supabase Realtime
- **Automatic reconnection** and presence handling
- **Broadcast for ephemeral events** (typing indicators, etc.)

### 4. Anonymity by Design
- **Separate identity tables** — `auth.users` (real) vs `participant_profiles` (anonymous)
- **No JOIN exposure** — RLS prevents cross-table identity leakage
- **Database-enforced mutual consent** — Identity reveal requires transaction with both parties

## Route Structure

```
app/
├── (public)/                    # No auth required
│   ├── page.tsx                 # Landing page
│   └── layout.tsx               # Public layout (no header/footer)
│
├── (auth)/                      # Auth pages
│   ├── login/page.tsx
│   ├── register/page.tsx
│   ├── forgot-password/page.tsx
│   ├── reset-password/page.tsx
│   └── verify-email/page.tsx
│
├── (participant)/               # Requires auth + verified participant
│   ├── dashboard/page.tsx
│   ├── matching/page.tsx
│   ├── messages/
│   │   ├── page.tsx             # Conversation list
│   │   └── [conversationId]/    # Individual conversation
│   ├── profile/page.tsx
│   └── settings/page.tsx
│
├── (admin)/                     # Requires auth + admin role
│   ├── page.tsx                 # Admin dashboard
│   ├── participants/page.tsx
│   ├── matches/page.tsx
│   ├── reports/page.tsx
│   ├── settings/page.tsx
│   └── audit-logs/page.tsx
│
├── api/                         # API routes (webhooks, etc.)
│   ├── auth/
│   ├── webhooks/
│   └── admin/
│
└── layout.tsx                   # Root layout with providers
```

## Data Flow Examples

### Participant Registration
```
1. User submits registration form
2. Server Action: supabase.auth.signUp()
3. Supabase sends verification email
4. User clicks verification link
5. Server verifies OTP, creates participant_profiles row
6. Redirect to login with success message
```

### Matching Process
```
1. Admin initiates matching round via Server Action
2. Server Action: Transactional matching algorithm
   - Fetch eligible, verified, non-suspended participants
   - Random shuffle with constraints (no self, no duplicates, no blocks)
   - Insert matches with status='active'
   - Update matching_rounds statistics
3. Real-time: New matches broadcast to participants
4. Participants see match on dashboard
```

### Chat Request Flow
```
1. Participant A clicks "Start Chat" on match
2. Server Action: Insert chat_request (status='pending')
3. Real-time: Notification sent to Participant B
4. Participant B accepts/declines via Server Action
5. If accepted: Create conversation, update match status
6. Real-time: Both participants see new conversation
```

### Identity Reveal Flow
```
1. Participant A requests identity reveal
2. Server Action: Insert identity_reveal (status='pending')
3. Real-time: Notification to Participant B
4. Participant B accepts via Server Action
5. Server Action: Transaction
   - Update identity_reveal status='mutual_consent'
   - Record completed_at timestamp
   - Both participants can now see approved identity fields
6. Real-time: Both participants notified
```

## Security Boundaries

```
┌─────────────────────────────────────────────────────────────┐
│                    TRUST BOUNDARIES                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────┐    ┌──────────────────────────────┐  │
│  │   CLIENT        │    │         SERVER               │  │
│  │   (Browser)     │    │   (Next.js + Supabase)       │  │
│  │                 │    │                              │  │
│  │ - UI State      │    │ - Auth Session Validation    │  │
│  │ - Form Input    │    │ - Server Actions (Mutations) │  │
│  │ - Display Only  │    │ - Database Queries (RLS)     │  │
│  │                 │    │ - Real-time Subscriptions    │  │
│  │ ❌ NO:          │    │ ✅ YES:                      │  │
│  │   - Auth logic  │    │   - All authorization        │  │
│  │   - DB queries  │    │   - Identity reveal logic    │  │
│  │   - Secrets     │    │   - Matching algorithm       │  │
│  └────────┬────────┘    └──────────────┬───────────────┘  │
│           │                             │                  │
│           │      HTTPS / WSS            │                  │
│           └─────────────────────────────┘                  │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│                    DATABASE (Source of Truth)               │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  RLS Policies enforce ALL access control             │  │
│  │  • Participants see only their data                  │  │
│  │  • Matched participants see each other's anon profiles│ │
│  │  • Messages only readable by conversation participants│ │
│  │  • Identity reveals require mutual consent (constraint)│
│  │  • Admins see metadata, NOT private messages         │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

## Key Components

### Supabase Client (Browser)
```typescript
// src/lib/supabase/client.ts
createBrowserClient(url, anonKey)
// Used in Client Components for:
// - Real-time subscriptions
// - Auth state listening
// - Optimistic UI updates
```

### Supabase Client (Server)
```typescript
// src/lib/supabase/server.ts
createServerClient(url, anonKey, { cookies })
// Used in:
// - Server Components
// - Server Actions
// - Route Handlers
// - Middleware
```

### Middleware
```typescript
// src/middleware.ts
// - Refreshes auth session
// - Protects routes
// - Redirects unauthenticated users
// - Runs on every request
```

## Scalability Considerations

| Component | Scaling Strategy |
|-----------|-----------------|
| Next.js | Vercel Edge Functions (automatic) |
| Supabase Auth | Managed (horizontal scaling) |
| PostgreSQL | Connection pooling (PgBouncer), read replicas |
| Realtime | Elixir-based, horizontally scalable |
| Storage | Supabase Storage (S3-compatible) |

## Monitoring & Observability

- **Vercel Analytics** — Page views, performance
- **Supabase Dashboard** — Database metrics, auth logs, realtime connections
- **Sentry** (optional) — Error tracking
- **Custom Audit Logs** — All admin actions tracked in `audit_logs` table

## Future Extensibility

The architecture supports:
- Multiple matching rounds per event
- Webhook integrations for external systems
- Admin API for custom tooling
- Mobile app via same Supabase backend
- Multi-event support (with `event_id` column additions)