# AH Valentine's 2027

> **Some connections begin with a mystery.**

An anonymous matching platform for AH's Valentine's 2027 event. Connect with someone new, discover a connection, and reveal your identity only when you're both ready.

## Features

- 🔐 **Complete Anonymity** — Real identities never exposed until mutual consent
- 💘 **Random Matching** — Genuine serendipitous pairings among verified participants
- 💬 **Mutual Consent Chat** — Conversations only start when both accept
- ✨ **Mutual Identity Reveal** — Both must agree to reveal identities
- 🛡️ **Built-in Safety** — Block, report, end conversations anytime
- ✅ **Verified Community** — Curated event for approved participants only

## Tech Stack

- **Framework**: Next.js 15 (App Router) with TypeScript
- **Styling**: Tailwind CSS 4 + shadcn/ui components
- **Database**: PostgreSQL via Supabase
- **Auth**: Supabase Auth (email/password, verification, password reset)
- **Real-time**: Supabase Realtime (messaging, notifications)
- **Security**: Row Level Security (RLS) on all tables
- **Deployment**: Vercel
- **Testing**: Vitest (unit/integration) + Playwright (E2E)

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 9+
- Supabase CLI (for local development)

### Installation

```bash
# Clone the repository
cd ah-valentines-2027

# Install dependencies
pnpm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your Supabase credentials

# Start local Supabase (optional - for local development)
pnpm supabase start

# Run database migrations
pnpm supabase db reset

# Start development server
pnpm dev
```

Visit `http://localhost:3000` to see the application.

### Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run the migrations: `pnpm supabase db push` (or use the dashboard SQL editor)
3. Enable Realtime for tables: `messages`, `chat_requests`, `conversations`, `notifications`, `matches`, `identity_reveals`
4. Configure Auth providers (Email/Password)
5. Set up email templates in Supabase Auth settings

## Project Structure

```
ah-valentines-2027/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── (auth)/            # Auth route group (login, register, etc.)
│   │   ├── (admin)/           # Admin route group
│   │   ├── api/               # API routes
│   │   ├── dashboard/         # Participant dashboard
│   │   ├── messages/          # Messaging interface
│   │   ├── matching/          # Matching views
│   │   └── profile/           # Profile management
│   ├── components/
│   │   ├── ui/                # Base UI components (Button, Input, etc.)
│   │   ├── layout/            # Layout components (Header, Footer, etc.)
│   │   ├── auth/              # Auth-specific components
│   │   ├── matching/          # Matching components
│   │   ├── messaging/         # Messaging components
│   │   ├── admin/             # Admin dashboard components
│   │   └── profile/           # Profile components
│   ├── lib/
│   │   ├── supabase/          # Supabase clients (client & server)
│   │   ├── utils/             # Utility functions
│   │   ├── validations/       # Zod schemas
│   │   └── constants/         # Application constants
│   ├── hooks/                 # Custom React hooks
│   ├── types/                 # TypeScript types
│   └── styles/                # Global styles & design tokens
├── supabase/
│   ├── migrations/            # Database migrations
│   └── config.toml            # Local Supabase config
├── tests/
│   ├── unit/                  # Unit tests
│   ├── integration/           # Integration tests
│   └── e2e/                   # Playwright E2E tests
└── docs/                      # Documentation
```

## Database Schema

Key tables:
- `participant_profiles` — Anonymous participant information
- `matching_rounds` — Matching execution records
- `matches` — Pairings between participants
- `chat_requests` — Conversation initiation requests
- `conversations` — Accepted chat channels
- `messages` — Private messages
- `identity_reveals` — Mutual consent tracking
- `blocks` — Participant blocking
- `reports` — Safety reports
- `notifications` — In-app notifications
- `audit_logs` — Admin action trail

See [DATABASE.md](DATABASE.md) for full schema documentation.

## Security

- All authorization enforced via Row Level Security (RLS)
- Mutual identity consent enforced at database level
- Admins cannot access private messages without audit-logged investigation
- No secrets in codebase — all via environment variables
- See [SECURITY.md](SECURITY.md) for full security documentation

## Testing

```bash
# Unit & integration tests
pnpm test

# E2E tests
pnpm test:e2e

# Run all tests
pnpm test:all
```

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Environment Variables (Production)

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
RESEND_API_KEY=re_your-key
EMAIL_FROM=AH Valentine's 2027 <noreply@yourdomain.com>
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed deployment guide.

## Scripts

```bash
pnpm dev              # Start development server
pnpm build            # Build for production
pnpm start            # Start production server
pnpm lint             # Run ESLint
pnpm type-check       # Run TypeScript compiler check
pnpm test             # Run unit/integration tests
pnpm test:e2e         # Run Playwright E2E tests
pnpm test:ui          # Run tests with Vitest UI
pnpm supabase start   # Start local Supabase
pnpm supabase db reset # Reset local database
pnpm supabase db push # Push migrations to remote
```

## Documentation

- [Architecture](ARCHITECTURE.md) — System architecture overview
- [Database](DATABASE.md) — Database schema & relationships
- [Security](SECURITY.md) — Security model & best practices
- [Deployment](DEPLOYMENT.md) — Deployment guide
- [Testing](TESTING.md) — Testing strategy & guidelines

## License

Private — AH Valentine's 2027. All rights reserved.