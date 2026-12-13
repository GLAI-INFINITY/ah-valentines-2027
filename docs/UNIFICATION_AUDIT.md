# AH Valentines unified-branch technical audit

Branch: `epic-unified-experience`

This audit records blockers found while consolidating the mature matching, chat, notification, moderation, and admin capabilities from `HollowTorch/ah-valentines` into the Next.js/Supabase application. It is deliberately non-destructive: no production database, deployment, credentials, or existing production repository has been changed.

## 1. Critical: there is no single database contract yet

The checked-in SQL migrations, application actions, TypeScript interfaces, and `DATABASE.md` describe materially different schemas. This is broader than a table-name mismatch.

### Participant identity
- `001_initial_schema.sql` creates `participants` with `id` directly referencing `auth.users(id)`, and stores `email`, `status`, `is_profile_complete`, and `last_active_at` on that row.
- `002_rls_policies.sql`, `004_functions*.sql`, and `005_admin_tables.sql` continue to reference `participants`.
- Application hooks/actions query `participant_profiles`, whose documented contract has a separate profile UUID `id` and unique `user_id` referencing Auth.
- `src/app/matching/page.tsx` still queries `participants`, while the profile hooks and most actions query `participant_profiles`.
- `src/types/database.ts` and `DATABASE.md` describe the latter model, not the table created by migration 001.

### Other confirmed contract conflicts
| Area | SQL migrations | App/type/documentation contract |
|---|---|---|
| Matches | `chat_request_status`; no match lifecycle `status` column in migration 001 | `status`, `matched_at`, `ended_at`, `ended_by`, `ended_reason` |
| Chat requests | `sender_id`, `receiver_id`, `created_at` | `requester_id`, `recipient_id`, `requested_at` |
| Conversations | `identity_revealed`, participant identity-accepted booleans; no `chat_request_id` in migration 001 | `chat_request_id`, `started_at`, lifecycle fields |
| Identity consent | `identity_reveal_requests` with requester/recipient accepted booleans | `identity_reveals` with initiator/recipient consent timestamps and different status values |
| Event configuration | No `event_settings` table in migrations 001–005 | `EventSettings` interface and application configuration contract |
| Moderation | `reports` plus report status/admin notes; no `moderation_actions` table in migration 001–005 | `moderation_actions` and a different report/status/category contract |
| Notifications | `body` is required, `data` JSON, `read` boolean; FK points to `participants` | `body` nullable, `reference_id`/`reference_type`, `is_read`, Auth-user ownership in the type contract |

These differences affect foreign keys, RLS, profile-ID versus Auth-ID assumptions, joins, inserts, and updates. The current app cannot be considered database-ready. Do not fix this by merely renaming `participants`: the related table contracts and policies must move together.

### Required canonical direction
Use one canonical participant-profile model with a profile UUID primary key and a unique `user_id` foreign key to `auth.users(id)`, as already expected by the bulk of the app actions, hooks, types, and database documentation. All participant-owned foreign keys must consistently reference that profile ID. Auth IDs should only be used where the field explicitly represents an Auth principal (for example, an admin actor).

Before writing a schema migration, inventory every application query and every foreign key, then build one explicit mapping from the legacy SQL columns to the canonical app contract. Preserve existing data through deliberate backfills and compatibility checks. Do not drop the legacy table or columns as a shortcut.

## 2. Critical: duplicate migration version and two competing function files

The migrations directory contains both:
- `004_functions.sql`
- `004_functions_fixed.sql`

Both use migration version `004`, so the migration history is ambiguous for a clean Supabase migration run.

The files are not identical. The fixed variant:
- corrects the matching function's `RETURNS TABLE` output assignment/return handling;
- moves several parameter validations from invalid parameter declarations into function bodies;
- corrects identity-reveal response update logic;
- changes the `resolve_report` execute-grant signature.

The fixed variant appears to address real defects, but it still targets the legacy `participants`-based schema. It must not be treated as a complete solution to the app/schema mismatch. Compare and test the full function set before establishing a single ordered migration history. Do not simply rename/delete either file or rewrite migrations that may already have been applied to a shared database.

## 3. Matching behavior needs one server-authoritative implementation

The SQL matching function is a random pairing engine over `participants`. The app action separately pairs `participant_profiles` in application code, shuffles with `Math.random`, and writes matches directly. These are competing matching paths.

The mature original app has richer eligibility and compatibility behavior: age ranges, gender preferences, shared interests, exclusions for blocks and prior pairs, and mutual acceptance before a match becomes active.

The unified product must have one server-authoritative matching transaction. It should validate eligibility and reciprocal preferences, exclude blocked/prior pairs, prevent duplicate concurrent assignments, persist match reasons/scores as appropriate, and require both participants to accept before activation. The UI must not independently create competing match records.

## 4. Messaging and identity-reveal review

The newer application has action modules for chat requests, conversations, and identity reveal, plus messaging UI. The messaging page still labels identity reveal as “Coming Soon” and contains a hidden placeholder modal with sample identity values. Connect the UI to the real server-side consent workflow and remove sample identity values.

The SQL migration and TypeScript types describe different identity-reveal shapes. Align them before exposing identity details. Real names/emails must remain unavailable until both participants explicitly consent. Verify RLS and server actions enforce this even if a client bypasses the UI.

## 5. Development mocks must remain isolated

Matching, messaging, and participant hooks include development/E2E mock paths. Keep those useful for tests, but ensure production requests cannot silently fall back to mock participants, conversations, or matches when Supabase configuration or a query fails.

## 6. Safe implementation sequence

1. Inventory all table queries, SQL functions, foreign keys, RLS policies, and TypeScript contracts.
2. Define the canonical schema and a legacy-to-canonical data mapping.
3. Reconcile the duplicate 004 migration history without rewriting potentially applied migrations; test the resulting migration sequence on a clean local Supabase database.
4. Add forward-only schema migrations that preserve existing rows and establish consistent foreign keys, constraints, indexes, triggers, and RLS.
5. Regenerate database types from the actual migrated schema; remove hand-maintained type drift.
6. Add migration and RLS tests for participant isolation, chat access, blocks, reports, identity consent, and admin-only operations.
7. Port the original app's reciprocal preference/compatibility rules into one database/server-authoritative transaction.
8. Finish chat-request, notification, identity-reveal, block/report, and admin workflows against that same schema.
9. Run type-check, lint, unit/integration tests, and Playwright before considering a merge.
10. Plan any existing-account/data migration separately, with backups and a rehearsed rollback. Do not point production at the new schema until this is approved and tested.

## 7. Safety boundary

The existing `HollowTorch/ah-valentines` Vercel/Railway/Neon deployment remains the reference production system. This branch and its pull request are development-only. No production migration or deployment is authorized by this audit.


## 8. Work completed on the unified branch

The following development-only changes have now been added after the initial audit:

- `006_profile_contract_bridge.sql`: introduces the `participant_profiles` contract expected by the app, backfills existing participant records, preserves the existing participant IDs/FKs during transition, and adds RLS. Verification and moderation fields are protected by a database trigger. This is intentionally a compatibility bridge, not permission to keep two participant models permanently.
- `007_reciprocal_matching.sql`: adds private age/gender matching preferences, participant request queue, event matching switch, interest-based compatibility metadata, a single transactional request-matching function, and an admin queue processor that invokes the same engine. The engine checks reciprocal age/gender preferences, eligibility, blocks, previous pairs, and existing pending/active matches.
- `006_profile_contract_bridge.sql` also adds match acceptance state and `respond_to_match`; a match remains pending until both participants accept.
- `008_messaging_contract_bridge.sql`: adds compatibility fields for chat-request, conversation, identity-reveal, message, and notification actions while retaining legacy fields used by existing SQL policies/functions.
- The matching page now loads profiles from `participant_profiles` and provides accept/decline controls for pending matches.
- The matching-preferences page and server actions save private preferences/interests and submit requests to the database matching engine.
- The admin matching action no longer creates a separate random pairing set; it calls the same database queue processor.

## 9. Remaining validation and implementation blockers

These changes have **not** been applied to any Supabase database and have not been validated with `supabase db reset`, a PostgreSQL parser, TypeScript, lint, unit tests, or Playwright. No GitHub Actions workflow runs were available for the branch at the time of the latest check. Do not deploy these migrations yet.

The profile bridge intentionally preserves the old `participants` table as a temporary FK target. A later migration must port every remaining SQL function, view, admin endpoint, and RLS policy to `participant_profiles` before that legacy table can be retired. The matching-preferences form currently uses a small, explicit gender model (MALE/FEMALE; MEN/WOMEN/EVERYONE) inherited from the original app. The messaging contract bridges also require end-to-end tests, particularly around RLS and mutual identity consent. The identity-reveal server action and UI still need a full security and workflow reconciliation.

The next mandatory step is to run the migration chain against a clean local Supabase instance, correct every SQL error, then add integration tests for profile creation, reciprocal matching, concurrent requests, mutual acceptance, chat requests, notification delivery, and identity consent. Until those checks pass, the branch is development work only.
