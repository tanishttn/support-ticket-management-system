# Code Review — Support Ticket Management System

## Prompt/Activity 1 — Backend code review (layered architecture)

### Context
Backend APIs were implemented (tickets, users, comments, status patch). Before further work, I requested a structured backend-only review.

### Prompt or Prompt Summary
```
Perform a backend code review.

Review:
- Controllers
- Services
- Routes
- Models
- Validation
- Tests

Check for:
- Duplicate logic
- Missing error handling
- Poor naming
- Security issues
- Performance issues
- Incorrect API responses

Do not change code.

Provide a review report.
```

### AI Response Summary
Cursor produced a **Backend Code Review Report** (read-only). Key themes:

**Strengths:**
- Clear routes → controllers → services → models layering
- Status state machine in service layer
- Consistent `{ success, data }` / `{ success, message, errors }` on most endpoints
- Cascade delete and user delete reference guards

**High-priority gaps identified:**
1. Empty global error + 404 middleware not wired in `app.ts`
2. Missing integration tests for status transitions
3. Missing param validation on ticket `GET/:id` and `DELETE/:id`
4. Status update + history not atomic (no transaction)

**Medium-priority gaps:**
- Duplicate validation in `createTicket` controller vs validators
- Duplicated `assertUserExists` across services
- Unescaped regex in search
- Health endpoint response shape inconsistent with other APIs
- No pagination on list endpoints

**Security notes (expected for Core):**
- No authentication; client supplies `createdBy` / `changedBy`
- Open CORS

**Test coverage rated C** — happy paths only; status transitions not tested.

### What I Accepted
- Phased fix list (high priority first)
- Need for global middleware wiring
- Need for status transition tests
- Transaction for status update + history

### What I Changed
**To be completed from my actual Cursor history** for exact prioritization within “fix all priority issues” (Activity 2).

Observed outcomes after follow-up implementation:
- Error/404 middleware wired (`error.middleware.ts`, `notFound.middleware.ts`, `app.ts`)
- `ticketIdParamValidation` on GET/DELETE ticket routes
- MongoDB transaction for `updateTicketStatus`
- Initial status transition integration tests added
- Shared `assertUserExists`, `escapeRegExp`, pagination helpers

### What I Rejected
- Implementing authentication as part of this review pass (out of Core scope)
- Production hardening items (rate limiting, CORS lockdown) — documented only

### Why
I wanted an objective quality check before declaring backend APIs complete, with explicit categories and severity.

### Validation
- Follow-up prompt at 2:04 PM: “fix all priority issues”
- `tasks.md` 10 references middleware, transactions, and transition tests from this review cycle

---

## Prompt/Activity 2 — Apply backend review high/medium fixes

### Context
Immediately after Activity 1.

### Prompt or Prompt Summary
```
fix all priority issues
```

### AI Response Summary
Cursor implemented high- and medium-priority items from the backend review, including:
- Global error + 404 middleware
- Status transition integration tests (initial set)
- Ticket route param validation
- Transactional status update with `StatusHistory`
- Removed duplicate `createTicket` controller validation
- Shared `assertUserExists`, regex escaping, pagination helpers

### What I Accepted
Broad automated fix pass for items flagged as high/medium in Activity 1.

### What I Changed
**To be completed from my actual Cursor history** — whether I manually trimmed any medium-priority items from that batch.

### What I Rejected
N/A (implementation follow-up, not a read-only review).

### Why
Close the highest-risk backend gaps before frontend/Core acceptance testing.

### Validation
- Cursor transcript: assistant summary at ~2:04 PM
- `tasks.md` 9 Debugging / 10 Code review evidence
- Tests runnable via `cd backend && npm test`

> **Note:** This activity is implementation triggered by review. Detailed file changes belong in `implementation.md`; listed here because it was a direct response to Activity 1.

---

## Prompt/Activity 3 — State machine implementation review

### Context
Assignment requires a backend-enforced ticket status state machine with integration tests.

### Prompt or Prompt Summary
```
Review the current ticket status update implementation against the assignment requirements.

Required valid transitions:
Open -> In Progress
In Progress -> Resolved
Resolved -> Closed
Open -> Cancelled
In Progress -> Cancelled

All other transitions must be rejected by the backend.

Do not modify any files.

Check:
1. Where the state machine is implemented.
2. Whether the backend enforces it.
3. Whether the frontend handles rejected transitions correctly.
4. Whether integration tests cover valid transitions.
5. Whether integration tests cover invalid transitions.

Provide a gap analysis and identify any missing tests.
```

### AI Response Summary
**Implementation: PASS** — rules matched assignment in both backend (`ticket.service.ts` / `statusTransitions.ts`) and frontend (`ticketStatus.ts`).

**Testing: PARTIAL** — only 1 of 5 valid transitions and 1 invalid transition explicitly tested at that moment.

Recommended additions:
- Tests for all 5 valid transitions + representative invalid cases
- Assert DB status unchanged on rejection
- Assert no spurious `StatusHistory` rows on failed transitions
- Optional: full Open → Closed happy-path chain

Also noted: transition rules duplicated between backend and frontend (drift risk).

### What I Accepted
- Backend is authoritative; frontend mirrors for UX only
- Test coverage was the real gap, not business logic
- Need stronger assertions on rejected transitions

### What I Changed
- Follow-up sessions added comprehensive transition tests and `statusTransitions.test.ts`
- Later moved transition map to `shared/statusTransitions.ts` (Activity 10)

### What I Rejected
- Treating frontend-only validation as sufficient (backend enforcement already correct)

### Why
State machine is the central Core business rule; I needed verification evidence, not just implementation confidence.

### Validation
- Subsequent test expansion: 46 tests → later **65 tests** (`acceptance-criteria.md`)
- `backend/tests/ticket.test.ts` — valid/invalid transition suites

---

## Prompt/Activity 4 — Core Acceptance Criteria gap analysis (20 requirements)

### Context
Holistic Core checklist before final UI/doc work.

### Prompt or Prompt Summary
```
Review the current implementation against the provided Support Ticket Management System assignment.

Do not modify any files.

Create a Core Acceptance Criteria Gap Analysis.

Check each mandatory requirement: [20 numbered items including UI, API, search, state machine, tests, README]

For each requirement, report: PASS / PARTIAL / MISSING
[+ files, current state, missing pieces, next action for gaps]

Do not implement anything yet.
```

### AI Response Summary
Summary at time of review:

| Status | Count |
|---|---|
| PASS | 12 |
| PARTIAL | 7 |
| MISSING | 1 |

**Main gaps identified:**
- Ticket field updates (#4–7): backend supported PUT; `TicketEditForm` existed but **not wired** in UI
- Ticket details (#3): creator/assignee not displayed
- Frontend error states (#15): partial
- DB setup docs (#16): partial
- README setup instructions (#20): **MISSING**

**Strong areas:** state machine, search/filter, comments API, backend validation, transition tests.

Output was captured in **`code-review-notes.md`** (expanded version after a follow-up prompt at 3:44 PM).

### What I Accepted
- PASS/PARTIAL/MISSING framing for assessment honesty
- Highest priority: wire `TicketEditForm` into `TicketDetails.tsx`
- Second priority: expand `README.md`
- Do not extend user-management UI (scope creep)

### What I Changed
- Implemented ticket edit UI, details fields, README/database docs in later sessions
- Did not remove user-management UI (noted as low-severity scope creep)

### What I Rejected
- Prioritizing Stretch features (auth, notifications)
- Treating user-management UI as Core-required

### Why
Needed a single rubric-aligned view of what remained for Core acceptance.

### Validation
- `code-review-notes.md` in repository
- `acceptance-criteria.md` (later updated with verified `[x]` items only)

---

## Prompt/Activity 5 — Database implementation review

### Context
Assignment infrastructure checklist for database layer.

### Prompt or Prompt Summary
```
Review the database implementation against the assignment requirements.

The project must provide:
1. Database choice documentation.
2. Local database setup instructions.
3. Database schema/model definitions.
4. Database initialization or migration setup.
5. Seed/sample data.
6. Environment variable example.
7. Instructions to run the project locally.
8. Data must survive application restart.

Do not modify files.

Classify each requirement as: PASS / PARTIAL / MISSING.
[+ technology, models, seed content, risks]
```

### AI Response Summary

| # | Requirement | Status |
|---|---|---|
| 1 | Database choice documentation | PARTIAL |
| 2 | Local setup instructions | MISSING |
| 3 | Schema/model definitions | PASS |
| 4 | Initialization/migration | PARTIAL |
| 5 | Seed/sample data | PASS |
| 6 | Environment variable example | PARTIAL |
| 7 | Run locally instructions | MISSING |
| 8 | Data survives restart | PASS |

**Finding:** Implementation solid (MongoDB + Mongoose, 4 models, idempotent `npm run seed`); **documentation** was the gap (`README.md` nearly empty).

### What I Accepted
- Mongoose auto-creates collections (no separate migration tool) is acceptable for Core
- Seed script + models are sufficient implementation evidence

### What I Changed
- Later added `README.md`, `database/setup-notes.md`, `docker-compose.yml` (`tasks.md` 10)

### What I Rejected
- Adding a formal migration framework before closing doc gaps

### Why
Evaluators need reproducible DB setup, not just working code.

### Validation
- Current repo: `database/setup-notes.md`, `docker-compose.yml`, `backend/.env.example`

---

## Prompt/Activity 6 — Frontend error states gap analysis

### Context
ßCore requirement: “Show meaningful error states in the UI.”

### Prompt or Prompt Summary
```
Review the frontend against the Core requirement:
"Show meaningful error states in the UI."

Inspect all core user flows: [create, list, details, edit, reassign, status, comments, search, filter]

Check handling for: API failure, validation errors, invalid transitions, not found,
empty states, network failure, loading, success feedback.

Do not modify files.

Create a gap analysis: PASS / PARTIAL / MISSING
Recommend the smallest changes needed.
```

### AI Response Summary
**Overall: PARTIAL**

**PASS areas:**
- API failures with retry on list/details/comments
- Invalid status transition messages from backend
- Ticket not found handling
- Loading and empty states on most flows

**PARTIAL gaps:**
- Comment form: message-level errors only (no field mapping)
- Edit form: weaker client validation vs create form
- Missing success feedback on some actions
- Raw network error wording in places

Recommended smallest fixes: align edit validation with create, add brief success banners, use `getErrorMessage()` consistently.

### What I Accepted
- Shared `api/client.ts` + `ApiError` pattern is sound
- Gaps are polish-level, not architectural

### What I Changed
- Partially addressed via M7+M14 helpers in Activity 10 (`validation.ts`, `formatDate.ts`, `getErrorMessage`)

### What I Rejected
- Adding frontend E2E test suite as blocker for Core

### Why
Error UX is an explicit Core criterion; needed flow-by-flow evidence.

### Validation
- `ui-flow.md` 10–12 documents loading/error/empty patterns

---

## Prompt/Activity 7 — Core acceptance test report (static)

### Context
Pre-submission acceptance pass across 19 criteria.

### Prompt or Prompt Summary
```
Perform a complete Core acceptance test of the application.

Do not modify files.

Validate every mandatory acceptance criterion: [19 items]

For each requirement report: PASS / PARTIAL / FAIL
```

### AI Response Summary
**17 PASS · 2 PARTIAL · 0 FAIL** (by code inspection + test inventory; **no live UI click-through** in that session).

PARTIAL items related to:
- Invalid transition test parity (assignment-named cases)
- Restart persistence (documented but not auto-tested)

Noted: `npm test` was **not re-run** in that specific session (commands skipped).

### What I Accepted
- Code + integration tests as primary evidence
- Honest limitation: UI not E2E-tested

### What I Changed
- Later updated `acceptance-criteria.md` to mark only **verified** items `[x]`

### What I Rejected
- Claiming full UI verification without automated E2E tests

### Why
Final confidence check before assessment submission.

### Validation
- `acceptance-criteria.md`, `test-results.md`

---

## Prompt/Activity 8 — Full AI-assisted code review (CRITICAL → LOW)

### Context
Comprehensive review of completed Core app (backend + frontend + tests + security).

### Prompt or Prompt Summary
```
Perform an AI-assisted code review of the completed Core application.

Review: [Backend architecture through DB queries, Frontend structure through reusability,
Testing quality, Security, Maintainability]

Do not modify files.

Categorize findings: CRITICAL / HIGH / MEDIUM / LOW

For each finding include: File, Problem, Why it matters, Recommended fix

Also identify any AI-generated code that needs human review.
```

### AI Response Summary
**Verdict:** Assessment-ready structure; main risks are **no auth** (expected for Core), **duplication**, and **thin user/comment tests**.

**HIGH findings (selected):**

| ID | Issue |
|---|---|
| H1 | No authentication/authorization |
| H2 | Duplicated status transition maps (backend + frontend) |
| H3 | Non-transactional ticket delete |
| H4 | Inconsistent API `errors[]` shape (`string[]` vs `{ field, message }`) |
| H5 | Frontend/backend validation drift (title/description max lengths) |
| H6 | Thin user/comment integration tests |

**MEDIUM examples:** swallowed unexpected errors (M1), duplicate controller/service validation (M2), frontend form duplication (M7), inconsistent `getErrorMessage` on user pages (M14), open CORS (M10), unused `zod` (M12).

**CRITICAL:** None for local unauthenticated Core; client-controlled identity flagged if deployed.

**AI-pattern callouts:** duplicated frontend forms/validation (M7), mirrored state machine in UI (H2).

### What I Accepted
- H2, H3, H4, H5, H6, M7+M14 as worth fixing before submission
- H1/C1 as documented out-of-scope for Core
- Most MEDIUM/LOW items as deferred

### What I Changed
See Activity 10 (approved fix batch).

### What I Rejected
- Fixing every MEDIUM/LOW item (pagination polish, remove user UI, initial StatusHistory on create, etc.)
- Implementing auth middleware

### Why
Needed a severity-ranked backlog I could selectively approve, matching assignment scope.

### Validation
- Repeated review at 5:27 PM with similar findings after interim fixes

---

## Prompt/Activity 9 — Attempted approved-fix prompt (empty list)

### Context
Intended to implement selected review fixes.

### Prompt or Prompt Summary
```
Based on the code review findings, fix only the following approved issues:

[PASTE THE ISSUES YOU AGREE WITH HERE]

Before changing code: explain fix, files, risks, tests.
Then implement. Run full test suite.

Do not implement unapproved suggestions.
```

### AI Response Summary
Cursor **did not implement** — placeholder `[PASTE THE ISSUES YOU AGREE WITH HERE]` was still empty. Assistant asked me to paste approved IDs (e.g. H3, H4, H5, H2, H6, M7).

### What I Accepted
- Gate: no fixes without explicit approval list

### What I Changed
- Resubmitted prompt with concrete IDs at 5:32 PM (Activity 10)

### What I Rejected
- Letting AI choose which review items to fix automatically

### Why
Deliberate human-in-the-loop control over review remediation.

---

## Prompt/Activity 10 — Implement approved review fixes only

### Context
Final remediation pass from Activity 8 findings.

### Prompt or Prompt Summary
```
Based on the code review findings, fix only the following approved issues:

H3 — Transactional delete
H4 + H5 — Unify error format and validation rules
H2 — Single source of truth for transitions
H6 — Expand user/comment tests
M7 + M14 — Consolidate frontend validation/error helpers

Before changing code: explain fix, files, risks, tests.
Then implement. Run full test suite.
Do not implement unapproved review suggestions.
```

### AI Response Summary
Implemented only the approved set:

| Fix | What changed |
|---|---|
| **H3** | `deleteTicket()` uses MongoDB transaction; cascade comments + status history |
| **H4** | `{ field, message }[]` via `apiErrors.ts`, `serviceError.ts`, `controllerHelpers.ts` |
| **H5** | `shared/ticketValidation.ts` used by backend validators + frontend forms |
| **H2** | `shared/statusTransitions.ts`; backend re-export; frontend `@shared`; sync test |
| **H6** | Expanded `user.test.ts` and `comment.test.ts` |
| **M7+M14** | `frontend/src/utils/validation.ts`, `formatDate.ts`; wired into forms/hooks |

**Not implemented (examples from review):** auth (H1), open CORS (M10), remove unused zod (M12), dead `useTickets` exports (M8), pagination query validators (M3).

### What I Accepted
All six approved groups above.

### What I Changed
Minor fix-ups during implementation (per `tasks.md` 9):
- `useTicketComments.ts` React import fix
- `TicketEditForm.tsx` TypeScript fix for assignee field errors
- `ticket.test.ts` syntax fix
- `formatDate.ts` wired into display components

### What I Rejected
All unlisted review findings (M1–M6, M8–M13, L1–L7, H1).

### Why
Close highest-impact maintainability and correctness gaps without scope creep.

### Validation
- `cd backend && npm test` → **65 tests passed**, 4 suites (`acceptance-criteria.md`, 2026-07-22)
- `cd frontend && npm run build` → passes
- `tasks.md` 10 Code review table

---

## Review workflow principles used

| Principle | How it showed up |
|---|---|
| Read-only first | “Do not modify files” on all gap analyses |
| Severity ranking | CRITICAL / HIGH / MEDIUM / LOW in full review |
| Selective remediation | “Fix only approved issues” with explicit IDs |
| Core scope boundary | Auth findings documented, not implemented |
| Evidence over claims | `acceptance-criteria.md` marks only verified `[x]` items |
| Review drives tests | State machine review → expanded transition test suite |

---

## Artifacts produced from reviews

| Artifact | Source activity |
|---|---|
| `code-review-notes.md` | Activity 4 |
| `acceptance-criteria.md` | Activities 4, 7, 10 |
| `shared/statusTransitions.ts` | Activity 10 (H2) |
| `shared/ticketValidation.ts` | Activity 10 (H5) |
| `backend/src/types/apiErrors.ts` | Activity 10 (H4) |
| `frontend/src/utils/validation.ts` | Activity 10 (M7) |
