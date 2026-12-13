# AH Valentines unified-branch technical audit

Branch: `epic-unified-experience`

This audit records blockers found while preparing to consolidate the mature matching, chat, notification, moderation, and admin capabilities from `HollowTorch/ah-valentines` into the Next.js/Supabase application. It is deliberately non-destructive: no production database, deployment, credentials, or existing production repository has been changed.

## 1. Critical: the database contract is inconsistent

The initial SQL migration (`supabase/migrations/001_initial_schema.sql`) creates a `participants` table whose primary key is the Supabase Auth user ID. The RLS migration and SQL functions also refer to `participants`.

However, the application layer is split:
- `src/hooks/use-participant.ts` queries `participant_profiles`.
- `src/lib/actions/chat-requests.ts`, `conversations.ts`, and `identity-reveal.ts` query `participant_profiles`.
- `src/lib/actions/matching.ts` queries `participant_profiles`.
- `src/app/matching/page.tsx` also queries `participants` in its match-loading path.
- `src/types/database.ts` describes `ParticipantProfile` with a separate `id` and `user_id`, and documents `participant_profiles`.
- `DATABASE.md` documents `participant_profiles`, which does not match the table created by migration 001.

This is not a cosmetic naming issue. Foreign keys, identity ownership, RLS policies, joins, and the profile ID versus Auth user ID assumptions differ. The app cannot be considered database-ready until one canonical model is selected and every migration, action, query, relationship, and type is aligned.

## 2. Critical: duplicate migration version

The migrations directory contains both:
- `004_functions.sql`
- `004_functions_fixed.sql`

Both use migration version `004`. Supabase migration versions must be unique. Keep one reviewed implementation and give subsequent migrations unique, ordered versions. Do not simply rename or delete either file until the intended SQL changes are compared and tested against a clean local database.

## 3. Matching behavior needs a product-level reconciliation

The current SQL matching function is a random pairing engine over the `participants` table. The application matching action separately performs pairing through `participant_profiles`. The mature original app has richer eligibility and compatibility behavior (age ranges, gender preferences, shared interests, exclusions for blocks and prior pairs, and mutual acceptance before a match becomes active).

The unified product should have one server-authoritative matching path. It should validate eligibility and reciprocal preferences, exclude blocked/prior pairs, prevent duplicate concurrent assignments, and record the outcome transactionally. The UI must not independently create competing match records.

## 4. Messaging and identity-reveal review

The newer application already contains action modules for chat requests, conversations, and identity reveal, plus a messaging UI. The messaging page still labels the identity-reveal flow as “Coming Soon” and contains a hidden placeholder modal with sample identity values. The UI must be connected to the real server-side consent workflow, and sample identity values must never be presented as real participant data.

The SQL migration and TypeScript types also describe different identity-reveal shapes in places. These must be aligned before exposing identity details. Real names/emails must remain unavailable until both participants have explicitly consented.

## 5. Development mocks must remain isolated

Matching, messaging, and participant hooks include development/E2E mock paths. Keep those useful for tests, but ensure production requests cannot silently fall back to mock participants, conversations, or matches when Supabase configuration or a query fails.

## 6. Safe implementation sequence

1. Choose and document one canonical participant identity model.
2. Consolidate the SQL migrations into unique, ordered versions; verify a clean local Supabase reset.
3. Regenerate database types from the actual migrated schema.
4. Add migration tests and RLS tests for participant isolation, chat access, blocks, reports, and admin-only operations.
5. Port the original app's reciprocal preference/compatibility matching rules into one database/server-authoritative transaction.
6. Finish chat-request, notification, identity-reveal, block/report, and admin workflows against that same schema.
7. Run type-check, lint, unit/integration tests, and Playwright before considering a merge.
8. Plan any existing-account/data migration separately, with backups and a rehearsed rollback. Do not point production at the new schema until this is approved and tested.

## 7. Safety boundary

The existing `HollowTorch/ah-valentines` Vercel/Railway/Neon deployment remains the reference production system. This branch and its pull request are development-only. No production migration or deployment is authorized by this audit.
