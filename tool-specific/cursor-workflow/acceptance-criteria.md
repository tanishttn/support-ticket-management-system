# Cursor Workflow — Acceptance Criteria

**Project:** Support Ticket Management System (Core scope)  
**Tool:** Cursor  
**Related workflow docs:** `project-context.md`, `spec.md`, `tasks.md`, `cursor-rules-or-instructions.md`  
**Root checklist:** `acceptance-criteria.md` (repository-wide verification log)

---

## Purpose

This document defines the **Core acceptance criteria** used during Cursor-based, spec-driven development. It sits inside `tool-specific/cursor-workflow/` to show how requirements were translated into testable checks **before and during** AI-assisted implementation.

Unlike ad-hoc prompting, each Cursor session was anchored to:

1. **Specification** — `spec.md`, `api-contract.md`, `data-model.md`, `ui-flow.md`
2. **Acceptance criteria** — the checkboxes below (and the root `acceptance-criteria.md`)
3. **Verification** — backend integration tests (`cd backend && npm test`) and, where noted, manual UI checks

Authentication is **out of scope** for Core (optional Stretch). The API is open; the UI supplies `createdBy`, `changedBy`, and comment author IDs from seeded users.

### Verification legend

| Marker | Meaning |
|---|---|
| `[x]` | Implemented **and** verified by an automated test or explicit test case name |
| `[x]` | Implemented but **not verified** in this repository, or not implemented |

**Last recorded automated test run:** `test-results.md` — **55 tests passed**, 4 suites.  
There are **no frontend or E2E tests** in this repository.

---

## Assignment Requirements → Acceptance Criteria

| Assignment theme | Acceptance focus in this document |
|---|---|
| Full-stack ticket management | Architecture, ticket CRUD, comments, search/filter |
| Backend-enforced lifecycle | Status state machine; invalid transitions rejected by API |
| MongoDB persistence | Models, seed data, transactional operations |
| Validation and errors | Backend validators; unified error shape; frontend error states |
| Integration testing | Jest + Supertest + in-memory replica set |
| AI-assisted workflow | Criteria used to validate Cursor suggestions against spec |

---

## Architecture

- [x] **Monorepo layout** — `backend/` (Express + TypeScript API), `frontend/` (React + Vite SPA), `shared/` (cross-cutting rules)
- [x] **Layered backend** — routes → validators → controllers → services → Mongoose models (`backend/src/`)
- [x] **Frontend data flow** — pages → hooks → `frontend/src/api/*` → `fetch` client (`client.ts`)
- [x] **Shared state machine** — `shared/statusTransitions.ts` imported by backend and frontend (`@shared` alias)
- [x] **Health endpoint** — `GET /api/health` in `backend/src/app.ts`
- [x] **Global error handling** — `notFound.middleware.ts` + `error.middleware.ts` wired after routes in `app.ts`

---

## User Entity

Core minimum: users exist as seeded references for `createdBy`, `assignedTo`, `changedBy`, and comment authorship.

- [x] **User schema** — `name`, `email` (unique), `role` (`Admin` \| `Support` \| `User`), timestamps (`backend/src/models/User.ts`)
- [x] **User API CRUD** — `POST/GET/PUT/DELETE /api/users` (`user.routes.ts`, `user.service.ts`)
- [x] **Email and role validation** — `user.test.ts` — `should reject invalid email`, `should reject invalid role`, `should reject duplicate email`
- [x] **Referential delete guard** — user cannot be deleted while referenced by tickets, comments, or status history (`user.service.ts`)
- [x] **User management UI** — `/users` pages implemented (`Users.tsx`, `CreateUser.tsx`, `EditUser.tsx`); **not required for Core**; requires manual verification

---

## Ticket Entity

- [x] **Ticket schema** — `title`, `description`, `priority`, `status` (default `Open`), `assignedTo?`, `createdBy` (`backend/src/models/Ticket.ts`)
- [x] **StatusHistory audit** — records `fromStatus`, `toStatus`, `changedBy` on successful transitions (`backend/src/models/StatusHistory.ts`)
- [x] **Populated reads** — creator and assignee populated on ticket responses (`ticket.service.ts` — `POPULATE_FIELDS`)

---

## Comment Entity

- [x] **Comment schema** — `ticketId`, `message`, `createdBy`, `createdAt` only (`backend/src/models/Comment.ts`)
- [x] **Nested routes** — `POST/GET /api/tickets/:ticketId/comments` (`ticket.routes.ts`, `comment.routes.ts`)
- [x] **Ticket existence check** — missing ticket returns `404` (`comment.test.ts` — `should return 404 for a missing ticket`)

---

## Ticket Creation

- [x] **API creates ticket with required fields** — `ticket.test.ts` — `should create a ticket`
- [x] **Default status is `Open`** — asserted in `should create a ticket`
- [x] **Direct `status` on create rejected** — `ticket.test.ts` — `should reject direct status on ticket creation`
- [x] **`createdBy` must reference existing user** — enforced in `ticket.service.ts` via `assertUserExists`
- [x] **UI create form** — `CreateTicket.tsx`, `TicketForm.tsx`, `useCreateTicket.ts`; requires manual verification
- [x] **Client-side required-field validation on create** — `validateTicketFields` in `frontend/src/utils/validation.ts`; requires manual verification

---

## Ticket Listing

- [x] **API returns tickets from database** — `ticket.test.ts` — `should return all tickets when no filters are provided`
- [x] **Pagination on list API** — `paginationHelpers.ts`; default page/limit on `GET /api/tickets`
- [x] **UI ticket list** — `Tickets.tsx`, `TicketCard.tsx`, `useTickets.ts`; requires manual verification
- [x] **Loading state on list** — implemented in `Tickets.tsx`; requires manual verification
- [x] **Empty state on list** — implemented in `Tickets.tsx`; requires manual verification

---

## Ticket Details

- [x] **Single-ticket endpoint exists** — `GET /api/tickets/:id` (`ticket.controller.ts`, `ticket.service.ts`)
- [x] **Dedicated `GET /api/tickets/:id` integration test** — endpoint implemented; no isolated test case
- [x] **UI detail page** — `TicketDetails.tsx`, `useTicketDetails.ts`; requires manual verification
- [x] **Detail page shows title, description, priority, status, creator, assignee, timestamps** — implemented in `TicketDetails.tsx`; requires manual verification
- [x] **Comments section on detail page** — `TicketComments.tsx`; requires manual verification

---

## Ticket Update

- [x] **API updates title, description, priority** — `ticket.test.ts` — `should update ticket fields`
- [x] **API rejects invalid title on update** — `ticket.test.ts` — `should reject invalid input`
- [x] **Status cannot be changed via `PUT`** — `ticket.test.ts` — `should reject direct status updates via PUT`
- [x] **Update returns `404` for missing ticket** — `ticket.test.ts` — `should reject update for non-existent ticket`
- [x] **UI inline edit** — `TicketEditForm.tsx` wired in `TicketDetails.tsx`; requires manual verification

---

## Ticket Reassignment

- [x] **API assigns ticket to valid user** — `ticket.test.ts` — `should reassign a ticket to a valid user`
- [x] **API unassigns ticket (`assignedTo: null`)** — `ticket.test.ts` — `should unassign a ticket`
- [x] **Invalid assignee rejected** — `ticket.test.ts` — `should reject invalid assignee`
- [x] **UI assignee dropdown in edit form** — `TicketEditForm.tsx`; requires manual verification

---

## Comments

- [x] **API creates comment on ticket** — `comment.test.ts` — `should create a comment`
- [x] **API lists comments for ticket** — `comment.test.ts` — `should list comments for a ticket`
- [x] **Empty message rejected** — `comment.test.ts` — `should reject an empty message`
- [x] **Missing `createdBy` rejected** — `comment.test.ts` — `should reject missing createdBy`
- [x] **UI add comment** — `CommentForm.tsx`, `useTicketComments.ts`; requires manual verification
- [x] **UI comment list** — `CommentList.tsx`; requires manual verification

---

## Keyword Search

- [x] **Search by keyword in title** — `ticket.test.ts` — `should filter tickets by keyword search`
- [x] **Search by keyword in description** — `ticket.test.ts` — `should filter tickets by keyword search in description`
- [x] **Regex special characters escaped** — `escapeRegExp` in `searchHelpers.ts`
- [x] **UI debounced search** — `TicketFilters.tsx` + `useTickets.ts` (300 ms debounce); requires manual verification

---

## Status Filtering

- [x] **Filter tickets by status** — `ticket.test.ts` — `should filter tickets by status`
- [x] **Combine search and status filter** — `ticket.test.ts` — `should combine keyword search and status filters`
- [x] **Invalid status filter value rejected** — `ticket.test.ts` — `should reject invalid status filter`
- [x] **UI status filter dropdown** — `TicketFilters.tsx`; requires manual verification

---

## Status State Machine

The transition table is the single source of truth in `shared/statusTransitions.ts` and is enforced in `ticket.service.ts` (`updateTicketStatus`). Status changes use `PATCH /api/tickets/:id/status` with `changedBy`.

**Enforcement rules:**

- [x] **Backend rejects any transition not in the allowed map** — invalid cases return `400` with field error on `status`
- [x] **Failed transition does not change ticket status in DB** — `expectRejectedTransition` in `ticket.test.ts`
- [x] **Failed transition does not append status history** — `expectRejectedTransition` asserts history count unchanged
- [x] **Successful transition writes StatusHistory** — `ticket.test.ts` — `should record status history on a successful transition`
- [x] **Status update is transactional** — `mongoose.startSession()` + `withTransaction` in `updateTicketStatus`
- [x] **Backend and shared maps stay in sync** — `statusTransitions.test.ts` — `keeps backend and shared transition maps in sync`
- [x] **Frontend offers only allowed next statuses** — `getNextStatuses` / `TicketStatusForm.tsx`; requires manual verification

**Invalid state transitions must be rejected by the backend** regardless of UI behaviour. Clients cannot bypass the state machine by calling the API directly.

---

## Valid State Transitions

All five assignment-required valid transitions are implemented and covered by integration tests:

| Transition | Criterion | Verification |
|---|---|---|
| Open → In Progress | [x] | `ticket.test.ts` — `should allow Open to In Progress` |
| In Progress → Resolved | [x] | `ticket.test.ts` — `should allow In Progress to Resolved` |
| Resolved → Closed | [x] | `ticket.test.ts` — `should allow Resolved to Closed` |
| Open → Cancelled | [x] | `ticket.test.ts` — `should allow Open to Cancelled` |
| In Progress → Cancelled | [x] | `ticket.test.ts` — `should allow In Progress to Cancelled` |

Additional verified behaviour:

- [x] **Full happy path Open → In Progress → Resolved → Closed** — `ticket.test.ts` — `should follow the full happy path Open to Closed`
- [x] **Transition map matches assignment** — `statusTransitions.test.ts` — `defines exactly the assignment-required valid transitions`

---

## Invalid State Transitions

Terminal states (`Closed`, `Cancelled`) have no outgoing transitions (`[]` in `shared/statusTransitions.ts`). The backend returns `400` with message `Invalid status transition` and a field error on `status`.

| Transition | Criterion | Verification |
|---|---|---|
| Closed → Open | [x] | `ticket.test.ts` — `should reject Closed to Open` |
| Resolved → Open | [x] | `ticket.test.ts` — `should reject Resolved to Open` |
| Cancelled → Open | [x] | `ticket.test.ts` — `should reject Cancelled to Open` |
| Open → Resolved | [x] | `ticket.test.ts` — `should reject Open to Resolved` |
| Open → Closed | [x] | `ticket.test.ts` — `should reject Open to Closed` |
| Resolved → Cancelled | [x] | `ticket.test.ts` — `should reject Resolved to Cancelled` |
| Closed → Resolved | [x] | Enforced in code (`Closed: []`); **not covered by a dedicated integration test** |
| Cancelled → In Progress | [x] | Enforced in code (`Cancelled: []`); **not covered by a dedicated integration test** |

Unit-level guardrails additionally verify transition logic in `statusTransitions.test.ts` (`it.each` — 13 cases including `Closed → In Progress` → `false`).

---

## Backend Validation

- [x] **Ticket title max length (200)** — `ticket.test.ts` — `should reject title longer than the allowed maximum`
- [x] **Ticket title min length on update** — `ticket.test.ts` — `should reject invalid input`
- [x] **Invalid MongoDB id on ticket routes** — `ticket.test.ts` — `should reject invalid ticket id`
- [x] **Invalid status value on status patch** — `ticket.test.ts` — `should reject invalid status value`
- [x] **User required fields** — `user.test.ts` — `should reject missing required fields`
- [x] **User empty update payload** — `user.test.ts` — `should reject empty update payload`
- [x] **Comment invalid ticket id** — `comment.test.ts` — `should reject an invalid ticket id`
- [x] **Shared validation constants** — `shared/ticketValidation.ts` (title/description limits aligned with validators)

---

## Error Handling

### Backend

- [x] **Unified error shape** — `{ success: false, message, errors: [{ field, message }] }` via `ServiceError` and `error.middleware.ts`
- [x] **Field errors asserted in tests** — ticket, user, and comment integration tests
- [x] **404 for missing resources** — ticket update, user get, comment create (see respective test files)

### Frontend error states

Implemented in code; **requires manual verification** (no automated UI tests):

- [x] **Ticket list error + retry** — `Tickets.tsx` (`role="alert"`, “Try again”)
- [x] **Ticket detail error + retry** — `TicketDetails.tsx`
- [x] **Status transition field errors** — `TicketStatusForm.tsx` (`role="alert"`)
- [x] **Edit form API errors** — `TicketEditForm.tsx`
- [x] **Comment form errors** — `CommentForm.tsx`
- [x] **Comments section load error + retry** — `TicketComments.tsx`
- [x] **Network error message** — `ApiError` + `NETWORK_ERROR_MESSAGE` in `client.ts`

---

## Database Persistence

- [x] **Mongoose models persist to MongoDB** — all integration tests read/write via Mongoose
- [x] **Transactional ticket delete** — removes ticket, comments, and status history (`ticket.service.ts` — `deleteTicket`)
- [x] **Delete verified in tests** — `ticket.test.ts` — `should delete a ticket`
- [x] **`MONGO_URI` configuration** — `backend/.env.example`, `backend/src/config/db.ts`
- [x] **Docker Compose for local MongoDB** — `docker-compose.yml`, documented in `README.md`
- [x] **Data survives backend restart with persistent MongoDB** — documented in `README.md`; not verified in automated tests
- [x] **Seed script against real MongoDB instance** — `npm run seed` documented; not verified in recorded test run

---

## Seed / Sample Data

- [x] **Idempotent seed script** — `backend/src/utils/seed.ts` (`npm run seed`)
- [x] **Sample users** — Admin, Support agent, Alice, Bob (4 users)
- [x] **Sample tickets** — one per status (Open, In Progress, Resolved, Closed, Cancelled)
- [x] **Sample comments** — attached to seed tickets
- [x] **Cleanup before re-seed** — removes prior `@support-ticket-seed.local` records

---

## Integration Testing

- [x] **Ticket API tests** — `backend/tests/ticket.test.ts`
- [x] **User API tests** — `backend/tests/user.test.ts`
- [x] **Comment API tests** — `backend/tests/comment.test.ts`
- [x] **Status transition tests** — `backend/tests/statusTransitions.test.ts`
- [x] **Full suite passes** — `test-results.md`: **55 / 55** tests, 4 suites
- [x] **Frontend test suite** — not present in repository

---

## Test Database Setup

- [x] **In-memory MongoDB replica set** — `MongoMemoryReplSet` in `backend/tests/setup.ts`
- [x] **WiredTiger storage engine** — required for multi-document transactions in tests
- [x] **Collection cleanup between tests** — `afterEach` deletes all collections
- [x] **No local MongoDB required for tests** — `mongodb-memory-server` dev dependency
- [x] **Jest runs in band** — `jest --runInBand` in `backend/package.json`

---

## Using Acceptance Criteria with Cursor

These criteria were used throughout the Cursor workflow as follows:

1. **Spec-first prompts** — Before implementation, Cursor was asked to analyze requirements (`spec.md`, `requirements-analysis.md`) read-only. Outputs were checked against the criteria above before any code was accepted (`ai-prompts/planning.md`, `cursor-rules-or-instructions.md` — “Prefer read-only analysis first”).

2. **Incremental build with verification** — Each vertical slice (e.g. ticket list API → tests → UI) was prompted separately. After backend changes, the acceptance gate was `cd backend && npm test` (`tasks.md`, `cursor-rules-or-instructions.md`).

3. **Rejecting out-of-scope AI suggestions** — Auth/login was explicitly excluded from Core after a dedicated scope review (`ai-prompts/planning.md` — auth scope activity). User-management UI was built but marked as beyond Core minimum in `spec.md`.

4. **Code review against criteria** — Read-only review prompts compared the codebase to mandatory features and state-machine rules (`ai-prompts/code-review.md`, `code-review-notes.md`). Approved fixes (e.g. transactional delete, unified errors, expanded transition tests) were implemented only after mapping to failing or missing criteria.

5. **Documentation alignment** — When AI-generated docs drifted from code (e.g. stale gap analysis), criteria were re-checked against actual files (`TicketEditForm` wired in `TicketDetails.tsx`, creator/assignee displayed) before updating workflow artifacts.

6. **Checkbox discipline** — Items are marked `[x]` only when a test or explicit test name exists. UI behaviour remains `[x]` until manually verified, preventing over-claiming in submission evidence.

---

## Traceability

| Requirement | Acceptance criterion | Implementation | Test / validation |
|---|---|---|---|
| Persist tickets in MongoDB | Ticket schema + CRUD API | `models/Ticket.ts`, `ticket.service.ts` | `ticket.test.ts` — create, list, update, delete |
| Controlled ticket lifecycle | Backend-enforced state machine | `shared/statusTransitions.ts`, `ticket.service.ts` → `updateTicketStatus` | Valid/invalid transition tests in `ticket.test.ts`; unit sync in `statusTransitions.test.ts` |
| Open → In Progress | Allow valid transition | `PATCH /api/tickets/:id/status` | `should allow Open to In Progress` |
| In Progress → Resolved | Allow valid transition | Same | `should allow In Progress to Resolved` |
| Resolved → Closed | Allow valid transition | Same | `should allow Resolved to Closed` |
| Open → Cancelled | Allow valid transition | Same | `should allow Open to Cancelled` |
| In Progress → Cancelled | Allow valid transition | Same | `should allow In Progress to Cancelled` |
| Reject invalid transitions | 400 + unchanged DB state | `isValidStatusTransition` check before save | `should reject $name` (6 integration cases) |
| No status on create/PUT | Bypass prevention | Validators + service guards | `should reject direct status on ticket creation`; `should reject direct status updates via PUT` |
| Search tickets | Keyword on title/description | `buildSearchRegex` in `searchHelpers.ts` | `should filter tickets by keyword search`; description variant |
| Filter by status | Query param `status` | `getTickets` filter in `ticket.service.ts` | `should filter tickets by status` |
| Comments on tickets | Nested comment routes | `comment.service.ts`, `comment.routes.ts` | `comment.test.ts` — create + list |
| Seeded sample data | Idempotent seed | `backend/src/utils/seed.ts` | Documented in `README.md`; manual `npm run seed` |
| Sample users for actors | User seed + references | `User` model, seed script | `user.test.ts`; UI uses `useUsers` for actor selection |
| API validation errors | `{ field, message }[]` | `ServiceError`, validators | Asserted across ticket/user/comment tests |
| Ticket list UI | List with loading/error/empty | `Tickets.tsx`, `useTickets.ts` | Requires manual verification |
| Ticket detail + edit UI | Details, edit, status, comments | `TicketDetails.tsx`, `TicketEditForm.tsx`, `TicketStatusForm.tsx` | Requires manual verification |
| Isolated test DB | No external Mongo for CI | `backend/tests/setup.ts` | `test-results.md` — suite passes without local MongoDB |

---

## Validation Status

### Completed and verified (automated)

- **Architecture** — layered backend, shared state machine, global middleware
- **Entities** — User, Ticket, Comment, StatusHistory schemas and APIs
- **Ticket CRUD** — create, list, update, reassign, unassign, delete (API)
- **Comments** — create and list with validation
- **Search and status filter** — API keyword search, status filter, combined filters
- **State machine** — all five required valid transitions; six invalid transitions via integration tests; enforcement rules (no status on create/PUT, transactional updates, history on success)
- **Backend validation and error handling** — field-level errors, 404s, unified shape
- **Database persistence in tests** — MongoMemoryReplSet, transactional delete
- **Seed script** — implemented and documented
- **Integration test suite** — **55 / 55** passing (`test-results.md`)

### Requires manual verification

- All **frontend UI flows** (create, list, detail, edit, reassign, status change, comments, search/filter UI)
- **Frontend error and success states** (loading, empty, retry, inline field errors)
- **Data persistence after backend restart** with Docker MongoDB
- **`npm run seed`** against a real local MongoDB instance
- **Frontend status dropdown** limited to allowed next statuses

### Remaining gaps (not blockers for Core API)

| Gap | Notes |
|---|---|
| No dedicated `GET /api/tickets/:id` integration test | Endpoint works; covered indirectly by update/status flows |
| `Closed → Resolved` and `Cancelled → In Progress` not in integration tests | Enforced by empty transition arrays; unit tests cover similar terminal-state logic |
| No frontend/E2E test suite | Consistent with Core scope; UI criteria stay unchecked |
| Root `acceptance-criteria.md` cites 65 tests | Recorded output in `test-results.md` shows **55** — use `test-results.md` as source of truth until re-run |

**Overall:** Backend Core behaviour is **verified by 55 integration tests**. Frontend behaviour is **implemented** per `ui-flow.md` and `tasks.md` but **not automatically verified** in this repository.
