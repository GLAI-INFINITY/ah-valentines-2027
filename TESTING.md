# Testing Strategy

## Testing Pyramid

```
                    ┌─────────────┐
                    │   E2E       │  ← Few, high-value user journeys
                    │  (Playwright)│
                   ┌───────────────┐
                   │  Integration  │  ← API, database, auth flows
                   │   (Vitest)    │
                  ┌─────────────────┐
                  │    Unit         │  ← Many, fast, isolated
                  │   (Vitest)      │
                 └───────────────────┘
```

## Test Categories

### 1. Unit Tests (Vitest)
**Location**: `tests/unit/`
**Target**: Pure functions, utilities, validation schemas, hooks

```bash
# Run unit tests
pnpm test:unit

# With coverage
pnpm test:unit --coverage

# Watch mode
pnpm test:unit --watch
```

**Coverage Targets**:
- Utilities: 90%+
- Validation schemas: 100%
- Hooks: 80%+
- Components: 70%+

**What to Test**:
- `cn()` utility — class merging
- Zod schemas — valid/invalid inputs
- `useAuth`, `useParticipant`, `useNotifications` — state transitions
- Helper functions — `calculatePasswordStrength`, `generateAnonymousIdentifier`
- Date formatting, string utilities

### 2. Integration Tests (Vitest)
**Location**: `tests/integration/`
**Target**: Server Actions, database operations, auth flows

```bash
# Run integration tests (requires local Supabase)
pnpm test:integration

# Requires: pnpm supabase start
```

**What to Test**:
- **Auth Flows**:
  - Registration → verification → login
  - Password reset request → token → update
  - Session refresh
- **Matching**:
  - Matching algorithm with various participant counts
  - Duplicate prevention
  - Block enforcement
  - Suspended participant exclusion
- **Chat Requests**:
  - Request creation
  - Accept/decline flow
  - Expiration handling
- **Messaging**:
  - Message sending/receiving
  - Read receipts
  - Conversation ending
- **Identity Reveal**:
  - Initiate → accept (mutual consent)
  - Initiate → decline
  - Initiate → withdraw
  - Admin bypass attempt (should fail)
- **Safety**:
  - Block creation/removal
  - Report submission
  - Admin moderation actions
- **Admin**:
  - Participant management
  - Matching round initiation
  - Settings updates
  - Audit log creation

### 3. End-to-End Tests (Playwright)
**Location**: `tests/e2e/`
**Target**: Critical user journeys in real browser

```bash
# Run E2E tests
pnpm test:e2e

# With UI
pnpm test:e2e --ui

# Headed mode (see browser)
pnpm test:e2e --headed

# Specific project
pnpm test:e2e --project=chromium
```

**Required Test Scenarios** (Release-Blocking):

#### Scenario 1: Complete Participant Journey
```
1. Participant A registers
2. Participant B registers
3. Both verify email
4. Admin starts matching round
5. Both receive same anonymous match
6. Participant A sends chat request
7. Participant B accepts
8. Both exchange messages
9. Participant A requests identity reveal
10. Participant B declines
11. Both identities remain hidden
12. Participant B requests identity reveal
13. Participant A accepts
14. Both see approved identity info
15. Either ends conversation
16. Participant blocks/reports other
17. Admin reviews report
```

#### Scenario 2: Security Boundary Tests
```
1. Unauthenticated user accesses /admin → 403/redirect
2. Participant accesses another's conversation → 403
3. Participant attempts identity reveal without consent → blocked
4. Simultaneous matching requests → no duplicates
5. Duplicate matching round initiation → prevented
6. Suspended account cannot match/message
7. Invalid chat request (not matched) → rejected
8. Blocked user attempts communication → blocked
```

#### Scenario 3: Edge Cases
```
1. Odd number of participants → one unmatched
2. Participant withdraws during matching → handled
3. Chat request expires → auto-declined
4. Conversation ended → no new messages
5. Identity reveal withdrawn before acceptance → cancelled
4. Network interruption during messaging → reconnection
```

## Test Infrastructure

### Local Supabase for Testing
```bash
# Start test database
pnpm supabase start

# Run migrations
pnpm supabase db reset

# Seed test data (optional)
pnpm supabase db seed
```

### Test Database Configuration
```toml
# supabase/config.toml
[db]
port = 54322  # Local test port
```

### CI/CD Pipeline
```yaml
# .github/workflows/test.yml
name: Test
on: [push, pull_request]
jobs:
  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm test:unit

  integration:
    runs-on: ubuntu-latest
    services:
      supabase:
        image: supabase/postgres:16
        ports: [5432:5432]
        env:
          POSTGRES_PASSWORD: postgres
    steps:
      - uses: actions/checkout@v4
      - run: pnpm install
      - run: pnpm supabase link --project-ref test
      - run: pnpm supabase db push
      - run: pnpm test:integration

  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: pnpm install
      - run: pnpm build
      - run: pnpm test:e2e
```

## Writing Tests

### Unit Test Example
```typescript
// tests/unit/validations/schemas.test.ts
import { describe, it, expect } from 'vitest';
import { registerSchema, loginSchema } from '@/lib/validations/schemas';

describe('registerSchema', () => {
  it('accepts valid registration data', () => {
    const valid = {
      username: 'testuser',
      email: 'test@example.com',
      password: 'SecurePass123!',
      confirmPassword: 'SecurePass123!',
      agreeToRules: true,
      confirmEligibility: true,
    };
    expect(registerSchema.parse(valid)).toEqual(valid);
  });

  it('rejects short password', () => {
    const invalid = { ...valid, password: 'short', confirmPassword: 'short' };
    expect(() => registerSchema.parse(invalid)).toThrow();
  });

  it('rejects mismatched passwords', () => {
    const invalid = { ...valid, confirmPassword: 'Different123!' };
    expect(() => registerSchema.parse(invalid)).toThrow('Passwords do not match');
  });
});
```

### Integration Test Example
```typescript
// tests/integration/matching.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!);

describe('Matching Engine', () => {
  beforeEach(async () => {
    // Clean test data
    await supabase.from('matches').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('participant_profiles').update({ is_eligible: true });
  });

  it('creates valid pairs without duplicates', async () => {
    // Create 10 eligible participants
    const participants = await createTestParticipants(10);

    // Run matching
    const { data, error } = await supabase.rpc('run_matching_round');

    expect(error).toBeNull();
    expect(data.matched_pairs).toBe(5);
    expect(data.unmatched_participants).toBe(0);

    // Verify no duplicate pairs
    const pairs = new Set();
    for (const match of data.matches) {
      const key = [match.participant_a_id, match.participant_b_id].sort().join('-');
      expect(pairs.has(key)).toBe(false);
      pairs.add(key);
    }
  });

  it('excludes blocked participants', async () => {
    // Create participants with block relationship
    // Verify they are not matched together
  });

  it('handles odd participant count', async () => {
    // Create 11 participants
    // Verify 5 pairs + 1 unmatched
  });
});
```

### E2E Test Example
```typescript
// tests/e2e/participant-journey.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Complete Participant Journey', () => {
  test('two participants match, chat, and reveal identities', async ({ page, context }) => {
    // Participant A registers
    await page.goto('/auth/register');
    await page.fill('[name="username"]', 'alice2027');
    await page.fill('[name="email"]', 'alice@test.com');
    await page.fill('[name="password"]', 'SecurePass123!');
    await page.fill('[name="confirmPassword"]', 'SecurePass123!');
    await page.check('[name="agreeToRules"]');
    await page.check('[name="confirmEligibility"]');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Account Created')).toBeVisible();

    // Verify email (via test helper or Supabase)
    await verifyEmail('alice@test.com');

    // Participant B registers (similar steps)
    // ...

    // Admin starts matching
    await page.goto('/admin');
    await page.click('text=Start Matching Round');
    await expect(page.locator('text=Matching Complete')).toBeVisible();

    // Both participants see match
    // ... continue journey
  });
});
```

## Test Data Management

### Factories
```typescript
// tests/factories/participant.ts
export async function createTestParticipant(overrides = {}) {
  const user = await supabase.auth.admin.createUser({
    email: `test-${Date.now()}@example.com`,
    password: 'SecurePass123!',
    email_confirm: true,
  });

  const profile = await supabase.from('participant_profiles').insert({
    user_id: user.data.user.id,
    anonymous_display_name: `TestUser${Date.now()}`,
    anonymous_identifier: `AH-2027-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    is_eligible: true,
    is_verified: true,
    ...overrides,
  }).single();

  return { user: user.data.user, profile: profile.data };
}
```

### Cleanup
```typescript
// tests/setup.ts
import { afterAll } from 'vitest';

afterAll(async () => {
  // Clean up test data
  await supabase.from('messages').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('conversations').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('chat_requests').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('matches').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase.from('participant_profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000');
});
```

## Accessibility Testing

### Automated (axe-core)
```bash
# Run in E2E tests
import { injectAxe, checkA11y } from 'axe-playwright';

test('dashboard is accessible', async ({ page }) => {
  await page.goto('/dashboard');
  await injectAxe(page);
  await checkA11y(page);
});
```

### Manual Checklist
- [ ] Keyboard navigation works everywhere
- [ ] Focus indicators visible
- [ ] Screen reader labels present
- [ ] Color contrast meets WCAG 2.2 AA
- [ ] Reduced motion respected
- [ ] Form labels associated
- [ ] Error messages announced

## Performance Testing

### Load Testing (k6)
```javascript
// tests/load/matching.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 50 },
    { duration: '30s', target: 0 },
  ],
};

export default function () {
  const res = http.post('https://api.example.com/api/matching/start', JSON.stringify({}), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(1);
}
```

## Test Commands Summary

```bash
# All tests
pnpm test:all

# Unit only
pnpm test:unit

# Integration only (needs local Supabase)
pnpm supabase start && pnpm test:integration

# E2E only (needs running app)
pnpm dev & pnpm test:e2e

# Coverage report
pnpm test:unit --coverage

# Update snapshots
pnpm test:unit -u

# Debug specific test
pnpm test:unit --run tests/unit/specific.test.ts
```

## Quality Gates

| Metric | Threshold | Enforced |
|--------|-----------|----------|
| Unit test coverage | 80% | CI fail |
| Integration test coverage | 70% | CI fail |
| E2E critical paths | 100% | Release block |
| Accessibility violations | 0 critical | CI fail |
| TypeScript errors | 0 | CI fail |
| ESLint errors | 0 | CI fail |
| Build success | Required | CI fail |

## Debugging Failed Tests

### Unit/Integration
```bash
# Verbose output
pnpm test:unit --reporter=verbose

# Single test file
pnpm test:unit tests/unit/specific.test.ts

# With debugger
pnpm test:unit --inspect-brk
```

### E2E
```bash
# Headed mode (see browser)
pnpm test:e2e --headed

# Slow motion
pnpm test:e2e --slow-mo=1000

# Trace viewer
pnpm test:e2e --trace=on
# Then: npx playwright show-trace trace.zip
```

## Test Maintenance

- **Add tests for every new feature** — PR requirement
- **Update tests when behavior changes** — Not optional
- **Remove obsolete tests** — Keep suite clean
- **Flaky test quarantine** — Fix within 48h or remove
- **Regular review** — Monthly test suite health check