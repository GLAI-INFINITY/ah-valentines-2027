# Database Schema Documentation

## Overview

PostgreSQL 16 database managed by Supabase with Row Level Security (RLS) as the primary authorization mechanism.

## Entity Relationship Diagram

```
┌─────────────────────┐       ┌─────────────────────┐
│    auth.users       │       │  participant_profiles│
│                     │       │                     │
│  id (PK)            │1   1  │  id (PK)            │
│  email              │───────│  user_id (FK, UQ)   │
│  encrypted_password │       │  anonymous_display_ │
│  email_confirmed_at │       │  name               │
│  created_at         │       │  anonymous_ident-   │
│  ...                │       │  ifier (UQ)         │
└─────────────────────┘       │  introduction       │
                              │  is_eligible        │
                              │  is_verified        │
                              │  suspended_at       │
                              └──────────┬──────────┘
                                         │
                    ┌────────────────────┼────────────────────┐
                    ▼                    ▼                    ▼
           ┌────────────────┐   ┌────────────────┐   ┌────────────────┐
           │     matches    │   │   blocks       │   │   reports      │
           │                │   │                │   │                │
           │ id (PK)        │   │ id (PK)        │   │ id (PK)        │
           │ round_id (FK)  │   │ blocker_id(FK) │   │ reporter_id(FK)│
           │ part_a_id(FK)  │   │ blocked_id(FK) │   │ reported_id(FK)│
           │ part_b_id(FK)  │   │ status         │   │ match_id (FK)  │
           │ status         │   │ reason         │   │ conv_id (FK)   │
           │ matched_at     │   └────────────────┘   │ category       │
           │ ended_at       │                        │ description    │
           └───────┬────────┘                        │ status         │
                   │                                 └────────────────┘
         ┌─────────┴─────────┐
         ▼                   ▼
┌─────────────────┐ ┌─────────────────┐
│ chat_requests   │ │  conversations  │
│                 │ │                 │
│ id (PK)         │ │ id (PK)         │
│ match_id (FK)   │ │ match_id (FK)   │
│ requester_id(FK)│ │ chat_req_id(FK) │
│ recipient_id(FK)│ │ part_a_id (FK)  │
│ status          │ │ part_b_id (FK)  │
│ message         │ │ status          │
│ requested_at    │ │ started_at      │
│ responded_at    │ │ ended_at        │
│ expires_at      │ │ last_message_at │
└─────────────────┘ └────────┬────────┘
                             │
                    ┌────────┴────────┐
                    ▼                 ▼
           ┌─────────────────┐ ┌─────────────────┐
           │   messages      │ │identity_reveals │
           │                 │ │                 │
           │ id (PK)         │ │ id (PK)         │
           │ conv_id (FK)    │ │ match_id (FK)   │
           │ sender_id (FK)  │ │ initiator_id    │
           │ content         │ │ recipient_id    │
           │ status          │ │ status          │
           │ sent_at         │ │ init_consented  │
           │ delivered_at    │ │ recip_consented │
           │ read_at         │ │ completed_at    │
           └─────────────────┘ └─────────────────┘
```

## Table Definitions

### `event_settings` (Singleton)
Event configuration — only one row exists.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Unique identifier |
| event_name | TEXT | NOT NULL, DEFAULT 'AH Valentine's 2027' | Event display name |
| event_description | TEXT | | Event description |
| registration_open | BOOLEAN | NOT NULL, DEFAULT true | Registration status |
| registration_closes_at | TIMESTAMPTZ | | Registration deadline |
| matching_open | BOOLEAN | NOT NULL, DEFAULT false | Matching status |
| matching_closes_at | TIMESTAMPTZ | | Matching deadline |
| minimum_age | INTEGER | NOT NULL, DEFAULT 18 | Minimum participant age |
| max_participants | INTEGER | | Maximum registrations |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update |

### `participant_profiles`
Anonymous participant information — linked 1:1 to `auth.users`.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Internal profile ID |
| user_id | UUID | NOT NULL, UNIQUE, FK→auth.users(id) | Auth user reference |
| anonymous_display_name | TEXT | NOT NULL | Display name for matches |
| anonymous_identifier | TEXT | NOT NULL, UNIQUE | Public identifier (e.g., AH-2027-A7K9) |
| introduction | TEXT | | Optional self-introduction |
| is_eligible | BOOLEAN | NOT NULL, DEFAULT true | Can be matched |
| is_verified | BOOLEAN | NOT NULL, DEFAULT false | Email verified |
| withdrawal_requested_at | TIMESTAMPTZ | | Withdrawal timestamp |
| suspended_at | TIMESTAMPTZ | | Suspension timestamp |
| suspension_reason | TEXT | | Suspension reason |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update |

**Indexes:**
- `idx_participant_profiles_user_id` (user_id)
- `idx_participant_profiles_anonymous_identifier` (anonymous_identifier)
- `idx_participant_profiles_eligible` (is_eligible) WHERE is_eligible
- `idx_participant_profiles_verified` (is_verified) WHERE is_verified
- `idx_participant_profiles_suspended` (suspended_at) WHERE suspended_at IS NOT NULL

### `matching_rounds`
Records of matching execution.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Round ID |
| round_number | INTEGER | NOT NULL, UNIQUE | Sequential round number |
| status | TEXT | NOT NULL, DEFAULT 'pending' | pending/in_progress/completed/cancelled |
| initiated_by | UUID | FK→auth.users(id) | Admin who started round |
| started_at | TIMESTAMPTZ | | Round start time |
| completed_at | TIMESTAMPTZ | | Round completion time |
| total_participants | INTEGER | NOT NULL, DEFAULT 0 | Eligible participants |
| matched_pairs | INTEGER | NOT NULL, DEFAULT 0 | Successful pairs |
| unmatched_participants | INTEGER | NOT NULL, DEFAULT 0 | Unmatched count |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update |

### `matches`
Pairings between two participants.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Match ID |
| round_id | UUID | NOT NULL, FK→matching_rounds(id) | Round reference |
| participant_a_id | UUID | NOT NULL, FK→participant_profiles(id) | First participant |
| participant_b_id | UUID | NOT NULL, FK→participant_profiles(id) | Second participant |
| status | match_status | NOT NULL, DEFAULT 'active' | pending/active/completed/withdrawn/cancelled |
| matched_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Match creation time |
| ended_at | TIMESTAMPTZ | | Match end time |
| ended_by | UUID | FK→participant_profiles(id) | Who ended it |
| ended_reason | TEXT | | End reason |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update |

**Constraints:**
- `CHECK (participant_a_id != participant_b_id)` — No self-matching
- `CHECK (participant_a_id < participant_b_id)` — Ordered for uniqueness
- `UNIQUE (round_id, participant_a_id, participant_b_id)` — No duplicate pairs per round

**Indexes:**
- `idx_matches_round_id` (round_id)
- `idx_matches_participant_a` (participant_a_id)
- `idx_matches_participant_b` (participant_b_id)
- `idx_matches_status` (status)
- `idx_matches_active` (participant_a_id, participant_b_id) WHERE status='active'

### `chat_requests`
Conversation initiation requests.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Request ID |
| match_id | UUID | NOT NULL, FK→matches(id) | Match reference |
| requester_id | UUID | NOT NULL, FK→participant_profiles(id) | Who sent request |
| recipient_id | UUID | NOT NULL, FK→participant_profiles(id) | Who receives request |
| status | chat_request_status | NOT NULL, DEFAULT 'pending' | pending/accepted/declined/expired |
| message | TEXT | | Optional initial message |
| requested_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Request time |
| responded_at | TIMESTAMPTZ | | Response time |
| expires_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() + 7 days | Expiration |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update |

**Constraints:**
- `CHECK (requester_id != recipient_id)`
- `UNIQUE (match_id, requester_id, status)` DEFERRABLE — One pending request per match per requester

### `conversations`
Accepted chat channels.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Conversation ID |
| match_id | UUID | NOT NULL, UNIQUE, FK→matches(id) | Match reference |
| chat_request_id | UUID | NOT NULL, UNIQUE, FK→chat_requests(id) | Originating request |
| participant_a_id | UUID | NOT NULL, FK→participant_profiles(id) | First participant |
| participant_b_id | UUID | NOT NULL, FK→participant_profiles(id) | Second participant |
| status | conversation_status | NOT NULL, DEFAULT 'active' | active/ended/blocked |
| started_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Conversation start |
| ended_at | TIMESTAMPTZ | | End time |
| ended_by | UUID | FK→participant_profiles(id) | Who ended it |
| ended_reason | TEXT | | End reason |
| last_message_at | TIMESTAMPTZ | | Last message timestamp |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update |

**Constraints:**
- `CHECK (participant_a_id != participant_b_id)`
- `CHECK (participant_a_id < participant_b_id)`

### `messages`
Private messages within conversations.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Message ID |
| conversation_id | UUID | NOT NULL, FK→conversations(id) | Conversation reference |
| sender_id | UUID | NOT NULL, FK→participant_profiles(id) | Message sender |
| content | TEXT | NOT NULL, CHECK(length(trim(content)) > 0) | Message content |
| status | message_status | NOT NULL, DEFAULT 'sent' | sent/delivered/read |
| sent_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Send timestamp |
| delivered_at | TIMESTAMPTZ | | Delivery timestamp |
| read_at | TIMESTAMPTZ | | Read timestamp |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |

### `identity_reveals`
Mutual consent identity disclosure.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Reveal ID |
| match_id | UUID | NOT NULL, FK→matches(id) | Match reference |
| initiator_id | UUID | NOT NULL, FK→participant_profiles(id) | Who initiated |
| recipient_id | UUID | NOT NULL, FK→participant_profiles(id) | Who receives |
| status | identity_reveal_status | NOT NULL, DEFAULT 'pending' | pending/mutual_consent/declined/withdrawn |
| initiator_consented_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Initiator consent time |
| recipient_consented_at | TIMESTAMPTZ | | Recipient consent time |
| recipient_declined_at | TIMESTAMPTZ | | Recipient decline time |
| completed_at | TIMESTAMPTZ | | Completion time |
| withdrawn_at | TIMESTAMPTZ | | Withdrawal time |
| withdrawn_by | UUID | FK→participant_profiles(id) | Who withdrew |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update |

**Constraints:**
- `CHECK (initiator_id != recipient_id)`
- `UNIQUE (match_id, status)` DEFERRABLE — One pending reveal per match

### `blocks`
Participant blocking relationships.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Block ID |
| blocker_id | UUID | NOT NULL, FK→participant_profiles(id) | Who blocked |
| blocked_id | UUID | NOT NULL, FK→participant_profiles(id) | Who was blocked |
| status | block_status | NOT NULL, DEFAULT 'active' | active/removed |
| reason | TEXT | | Block reason |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update |

**Constraints:**
- `CHECK (blocker_id != blocked_id)`
- `UNIQUE (blocker_id, blocked_id)` — One block per pair

### `reports`
Safety reports.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Report ID |
| reporter_id | UUID | NOT NULL, FK→participant_profiles(id) | Who reported |
| reported_id | UUID | NOT NULL, FK→participant_profiles(id) | Who was reported |
| match_id | UUID | FK→matches(id) | Related match |
| conversation_id | UUID | FK→conversations(id) | Related conversation |
| category | report_category | NOT NULL | harassment/inappropriate/impersonation/threats/spam/other |
| description | TEXT | | Optional details |
| status | report_status | NOT NULL, DEFAULT 'pending' | pending/investigating/resolved/dismissed |
| submitted_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Submission time |
| reviewed_at | TIMESTAMPTZ | | Review time |
| reviewed_by | UUID | FK→auth.users(id) | Reviewing admin |
| resolution | TEXT | | Resolution notes |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update |

**Constraints:**
- `CHECK (reporter_id != reported_id)`

### `moderation_actions`
Admin actions on reports.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Action ID |
| report_id | UUID | NOT NULL, FK→reports(id) | Related report |
| admin_id | UUID | NOT NULL, FK→auth.users(id) | Acting admin |
| action_type | moderation_action_type | NOT NULL | warning/suspension/ban/content_removal/account_reinstatement |
| target_user_id | UUID | FK→auth.users(id) | Target user |
| reason | TEXT | NOT NULL | Action reason |
| expires_at | TIMESTAMPTZ | | For temporary actions |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |

### `notifications`
In-app notifications.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Notification ID |
| user_id | UUID | NOT NULL, FK→auth.users(id) | Recipient |
| type | notification_type | NOT NULL | Enum of notification types |
| title | TEXT | NOT NULL | Notification title |
| body | TEXT | | Notification body |
| reference_id | UUID | | Related entity ID |
| reference_type | TEXT | | Related entity type |
| is_read | BOOLEAN | NOT NULL, DEFAULT false | Read status |
| read_at | TIMESTAMPTZ | | Read timestamp |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |

### `audit_logs`
Immutable admin action trail.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Log ID |
| admin_id | UUID | NOT NULL, FK→auth.users(id) | Acting admin |
| action | TEXT | NOT NULL | Action description |
| target_type | TEXT | NOT NULL | Target entity type |
| target_id | UUID | | Target entity ID |
| details | JSONB | | Additional context |
| ip_address | INET | | Request IP |
| user_agent | TEXT | | Request User-Agent |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Timestamp |

### `admin_users`
Admin role assignments.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | UUID | PK, DEFAULT gen_random_uuid() | Admin ID |
| user_id | UUID | NOT NULL, UNIQUE, FK→auth.users(id) | Auth user reference |
| role | user_role | NOT NULL, DEFAULT 'admin' | participant/admin/super_admin |
| permissions | JSONB | NOT NULL, DEFAULT '{}' | Additional permissions |
| invited_by | UUID | FK→auth.users(id) | Inviting admin |
| invited_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Invitation time |
| accepted_at | TIMESTAMPTZ | | Acceptance time |
| created_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() | Last update |

## Row Level Security Policies

### Core Principles

1. **Participants see only their own data** — `user_id = auth.uid()`
2. **Matched participants see each other's anonymous profiles** — Via `matches` join
3. **Messages only readable by conversation participants** — Via `conversations` join
4. **Admins see metadata, not private content** — Separate policies
5. **No admin bypass of mutual consent** — Identity reveals protected

### Policy Examples

```sql
-- Participants can view their own profile
CREATE POLICY "Users can view own profile" ON participant_profiles
  FOR SELECT USING (user_id = auth.uid());

-- Matched participants can view each other's anonymous profile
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

-- Messages: Only conversation participants can read
CREATE POLICY "Participants can view conversation messages" ON messages
  FOR SELECT USING (
    conversation_id IN (
      SELECT id FROM conversations
      WHERE participant_a_id IN (SELECT id FROM participant_profiles WHERE user_id = auth.uid())
      OR participant_b_id IN (SELECT id FROM participant_profiles WHERE user_id = auth.uid())
    )
  );

-- Identity reveals: Mutual consent enforced
-- NO admin policy for identity_reveals — admins cannot bypass
```

## Helper Functions

```sql
-- Check if two participants are blocked
are_blocked(p1 UUID, p2 UUID) RETURNS BOOLEAN

-- Check if participants have an active match
have_active_match(p1 UUID, p2 UUID) RETURNS UUID

-- Get current user's participant profile
get_my_participant_profile() RETURNS participant_profiles

-- Generate unique anonymous identifier
generate_anonymous_identifier() RETURNS TEXT
```

## Triggers

All tables with `updated_at` have triggers to auto-update on modification:
```sql
CREATE TRIGGER update_<table>_updated_at
  BEFORE UPDATE ON <table>
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## Realtime Publications

Enabled for real-time subscriptions:
- `messages` — Live messaging
- `chat_requests` — Request notifications
- `conversations` — Conversation state changes
- `notifications` — In-app notifications
- `matches` — Match updates
- `identity_reveals` — Reveal status changes

## Migration Strategy

1. All schema changes via migration files in `supabase/migrations/`
2. Migrations are numbered sequentially (001_, 002_, etc.)
3. Run locally: `pnpm supabase db reset`
4. Push to remote: `pnpm supabase db push`
4. Never modify applied migrations — create new ones