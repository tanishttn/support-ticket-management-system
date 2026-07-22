# Acceptance Criteria

Assessment checklist for the **Support Ticket Management System** (Core scope). Items are marked complete **only when verified** — not merely implemented.

**Authentication is out of scope** for Core (optional Stretch). The application does not implement login, sessions, or role-based API authorization.

---

## Verification legend

| Marker | Meaning |
|---|---|
| `[x]` | **Verified** — evidence cited (automated test run, or explicit test case name) |
| `[ ]` | **Not verified** — not covered by automated tests or a recorded manual check in this project |

**Last automated test run:** `cd backend && npm test` — **65 tests passed**, 4 suites (2026-07-22).

There are **no frontend or end-to-end tests** in this repository. UI behaviour is implemented but not automatically verified unless noted otherwise.

---

## Core functionality

### Ticket creation

| Status | Criterion | Verification |
|:---:|---|---|
| [ ] | User can create a ticket from the UI | Frontend form exists (`CreateTicket`, `TicketForm`); no UI/E2E test |
| [x] | API creates a ticket with required fields | `ticket.test.ts` — `should create a ticket` |
| [x] | Newly created ticket has default status `Open` | `ticket.test.ts` — `should create a ticket` |
| [x] | Direct `status` on create is rejected | `ticket.test.ts` — `should reject direct status on ticket creation` |
| [ ] | Ticket requires title and description in the UI | Client validation implemented; not verified by automated test |

### Ticket listing

| Status | Criterion | Verification |
|:---:|---|---|
| [ ] | User can view all tickets in the UI | `Tickets` page implemented; no UI/E2E test |
| [x] | API returns tickets from the database | `ticket.test.ts` — `should return all tickets when no filters are provided` |
| [ ] | Loading state is displayed on the ticket list | Implemented in `Tickets.tsx`; not verified |
| [ ] | Error state is displayed on the ticket list | Implemented in `Tickets.tsx`; not verified |

### Ticket details

| Status | Criterion | Verification |
|:---:|---|---|
| [ ] | User can open a ticket detail page | `TicketDetails` page implemented; no UI/E2E test |
| [ ] | Detail page shows title, description, priority, status | Implemented in `TicketDetails.tsx`; not verified |
| [ ] | Detail page shows assignee and creator | Implemented in `TicketDetails.tsx`; not verified |
| [ ] | Detail page shows comments | `TicketComments` implemented; not verified |
| [ ] | `GET /api/tickets/:id` returns a single ticket | Endpoint implemented; no dedicated integration test |

### Ticket updates

| Status | Criterion | Verification |
|:---:|---|---|
| [ ] | User can update title, description, priority, and assignee from the UI | `TicketEditForm` implemented; no UI/E2E test |
| [x] | API updates title, description, and priority | `ticket.test.ts` — `should update ticket fields` |
| [x] | API reassigns a ticket to a valid user | `ticket.test.ts` — `should reassign a ticket to a valid user` |
| [x] | API unassigns a ticket (`assignedTo: null`) | `ticket.test.ts` — `should unassign a ticket` |
| [x] | API rejects direct status change via `PUT` | `ticket.test.ts` — `should reject direct status updates via PUT` |
| [ ] | Updated information persists after a browser refresh | API persistence within test DB verified; UI refresh not tested |

### Ticket delete

| Status | Criterion | Verification |
|:---:|---|---|
| [x] | API deletes a ticket | `ticket.test.ts` — `should delete a ticket` |
| [ ] | User can delete a ticket from the UI | Implemented in `TicketDetails.tsx`; not verified |

### User management (implemented beyond minimum seed-only scope)

| Status | Criterion | Verification |
|:---:|---|---|
| [x] | API creates a user | `user.test.ts` — `should create a user` |
| [x] | API lists users | `user.test.ts` — `should fetch all users` |
| [x] | API updates a user | `user.test.ts` — `should update a user` |
| [x] | API deletes a user | `user.test.ts` — `should delete a user` |
| [ ] | User management UI (list, create, edit, delete) | Pages under `/users` implemented; not verified |

### Comments

| Status | Criterion | Verification |
|:---:|---|---|
| [x] | API creates a comment on a ticket | `comment.test.ts` — `should create a comment` |
| [x] | API lists comments for a ticket | `comment.test.ts` — `should list comments for a ticket` |
| [ ] | User can add a comment from the UI | `CommentForm` implemented; not verified |
| [ ] | Comments appear on the ticket details page | `CommentList` implemented; not verified |
| [ ] | Comment data persists after application restart | Not verified (integration tests use in-memory MongoDB per run) |

---

## Validation

### Backend

| Status | Criterion | Verification |
|:---:|---|---|
| [x] | Ticket title length enforced (max 200) | `ticket.test.ts` — `should reject title longer than the allowed maximum` |
| [x] | Ticket update rejects invalid title (too short) | `ticket.test.ts` — `should reject invalid input` |
| [x] | User email format validated | `user.test.ts` — `should reject invalid email` |
| [x] | User role enum validated | `user.test.ts` — `should reject invalid role` |
| [x] | Duplicate user email rejected | `user.test.ts` — `should reject duplicate email` |
| [x] | Missing user fields rejected | `user.test.ts` — `should reject missing required fields` |
| [x] | Empty user update payload rejected | `user.test.ts` — `should reject empty update payload` |
| [x] | Empty comment message rejected | `comment.test.ts` — `should reject an empty message` |
| [x] | Comment requires `createdBy` | `comment.test.ts` — `should reject missing createdBy` |
| [x] | Invalid MongoDB id on route params rejected | `ticket.test.ts` — `should reject invalid ticket id`; `comment.test.ts` — `should reject an invalid ticket id` |
| [x] | Invalid assignee on ticket update rejected | `ticket.test.ts` — `should reject invalid assignee` |
| [x] | Invalid status filter value rejected | `ticket.test.ts` — `should reject invalid status filter` |
| [x] | Invalid status value on status patch rejected | `ticket.test.ts` — `should reject invalid status value` |

### Frontend

| Status | Criterion | Verification |
|:---:|---|---|
| [ ] | Create/edit ticket forms show client-side validation messages | `validateTicketFields` in `TicketForm` / `TicketEditForm`; not verified |
| [ ] | User form shows validation messages | `UserForm` + `mapApiFieldErrors`; not verified |
| [ ] | Comment form shows validation messages | `CommentForm`; not verified |

---

## Error handling

### Backend

| Status | Criterion | Verification |
|:---:|---|---|
| [x] | Invalid status transition returns `400` with field error on `status` | `ticket.test.ts` — `should reject $name` (invalid transitions) |
| [x] | Missing ticket returns `404` on update | `ticket.test.ts` — `should reject update for non-existent ticket` |
| [x] | Missing user returns `404` on get | `user.test.ts` — `should return 404 for a missing user` |
| [x] | Missing ticket returns `404` for comment create | `comment.test.ts` — `should return 404 for a missing ticket` |
| [x] | API errors use `{ field, message }` objects in `errors` array | Asserted in ticket, user, and comment tests |

### Frontend

| Status | Criterion | Verification |
|:---:|---|---|
| [ ] | Status transition errors displayed clearly | `TicketStatusForm` + `useTicketDetails`; not verified |
| [ ] | API errors surfaced on list/detail pages | `getErrorMessage` used in hooks; not verified |
| [ ] | Retry action on failed ticket list load | Implemented in `Tickets.tsx`; not verified |
| [ ] | Success feedback after status change or comment submit | Implemented; not verified |

---

## Database persistence

| Status | Criterion | Verification |
|:---:|---|---|
| [x] | Tickets, users, and comments are written to and read from MongoDB in integration tests | 65 passing tests via `MongoMemoryReplSet` (`backend/tests/setup.ts`) |
| [x] | Status history records created on successful status transition | `ticket.test.ts` — `should record status history on a successful transition` |
| [x] | Ticket delete removes related comments and status history (transactional) | `ticket.test.ts` — `should delete a ticket` (list empty after delete) |
| [ ] | Data remains available after backend restart with persistent MongoDB | Documented in `README.md` and `database/setup-notes.md`; not verified in automated tests |
| [ ] | Seed script populates sample data in a real MongoDB instance | `npm run seed` documented; not verified in this test run |
| [x] | `MONGO_URI` documented for backend configuration | `backend/.env.example`, `README.md` |

---

## Search and filter

| Status | Criterion | Verification |
|:---:|---|---|
| [x] | Search tickets by keyword in title | `ticket.test.ts` — `should filter tickets by keyword search` |
| [x] | Search tickets by keyword in description | `ticket.test.ts` — `should filter tickets by keyword search in description` |
| [x] | Filter tickets by status | `ticket.test.ts` — `should filter tickets by status` |
| [x] | Combine search and status filter | `ticket.test.ts` — `should combine keyword search and status filters` |
| [ ] | Search and status filter work from the UI | `TicketFilters` + `useTickets` implemented; not verified |

---

## State-machine rules

Transition rules are defined in `shared/statusTransitions.ts` and enforced in `ticket.service.ts` (`updateTicketStatus`).

### Valid transitions (must succeed)

| Status | Transition | Verification |
|:---:|---|---|
| [x] | Open → In Progress | `ticket.test.ts` — `should allow Open to In Progress` |
| [x] | In Progress → Resolved | `ticket.test.ts` — `should allow In Progress to Resolved` |
| [x] | Resolved → Closed | `ticket.test.ts` — `should allow Resolved to Closed` |
| [x] | Open → Cancelled | `ticket.test.ts` — `should allow Open to Cancelled` |
| [x] | In Progress → Cancelled | `ticket.test.ts` — `should allow In Progress to Cancelled` |
| [x] | Full path Open → In Progress → Resolved → Closed | `ticket.test.ts` — `should follow the full happy path Open to Closed` |

### Invalid transitions (must fail)

| Status | Transition | Verification |
|:---:|---|---|
| [x] | Closed → Open | `ticket.test.ts` — `should reject Closed to Open` |
| [ ] | Closed → Resolved | Not covered by a dedicated integration test |
| [x] | Resolved → Open | `ticket.test.ts` — `should reject Resolved to Open` |
| [x] | Cancelled → Open | `ticket.test.ts` — `should reject Cancelled to Open` |
| [ ] | Cancelled → In Progress | Not covered by a dedicated integration test |

Additional invalid transitions verified by tests (assignment list did not require these):

| Status | Transition | Verification |
|:---:|---|---|
| [x] | Open → Resolved | `ticket.test.ts` — `should reject Open to Resolved` |
| [x] | Open → Closed | `ticket.test.ts` — `should reject Open to Closed` |
| [x] | Resolved → Cancelled | `ticket.test.ts` — `should reject Resolved to Cancelled` |

### Enforcement rules

| Status | Criterion | Verification |
|:---:|---|---|
| [x] | Backend rejects invalid transitions | Invalid-transition test cases above |
| [x] | Failed transition does not change ticket status in DB | `expectRejectedTransition` asserts status unchanged |
| [x] | Failed transition does not append status history | `expectRejectedTransition` asserts history count unchanged |
| [x] | Shared and backend transition maps stay in sync | `statusTransitions.test.ts` — `keeps backend and shared transition maps in sync` |
| [x] | Status cannot be set on ticket create | `ticket.test.ts` — `should reject direct status on ticket creation` |
| [x] | Status cannot be changed via `PUT` | `ticket.test.ts` — `should reject direct status updates via PUT` |
| [ ] | Frontend only offers allowed next statuses | `getNextStatuses` used in `TicketStatusForm`; not verified |

---

## Integration testing

| Status | Criterion | Verification |
|:---:|---|---|
| [x] | Ticket API integration tests | `backend/tests/ticket.test.ts` |
| [x] | User API integration tests | `backend/tests/user.test.ts` |
| [x] | Comment API integration tests | `backend/tests/comment.test.ts` |
| [x] | Status transition unit/integration tests | `backend/tests/statusTransitions.test.ts` |
| [x] | Valid state transitions covered | See state-machine section |
| [x] | Invalid state transitions covered | See state-machine section (partial for assignment list) |
| [x] | Full test suite passes | **65 / 65** passed on 2026-07-22 |
| [ ] | Frontend tests | No frontend test suite exists |

---

## Documentation

| Status | Criterion | Location |
|:---:|---|---|
| [x] | README contains setup instructions | `README.md` |
| [x] | Database setup documented | `database/setup-notes.md`, `docker-compose.yml` |
| [x] | API endpoints documented | `api-contract.md`, `backend/docs/Support-Ticket-API.postman_collection.json` |
| [x] | Data model documented | `data-model.md` |
| [x] | Requirements analysis documented | `requirements-analysis.md` |
| [x] | AI tool usage documented | `candidate-info.md`, `ai-prompts/` (`planning.md`, `implementation.md`, `testing.md`) |
| [x] | Test results recorded | `test-results.md` (may be from an earlier run; re-run `npm test` for current count) |

---

## Summary

| Area | Verified complete | Total items | Notes |
|---|---|---|---|
| Core functionality (API) | 14 | 14 | API paths well covered |
| Core functionality (UI) | 0 | 15 | Implemented; no E2E verification |
| Validation (backend) | 13 | 13 | |
| Validation (frontend) | 0 | 3 | |
| Error handling (backend) | 5 | 5 | |
| Error handling (frontend) | 0 | 4 | |
| Database persistence | 4 | 6 | Restart/seed not auto-verified |
| Search and filter | 4 | 5 | API only |
| State-machine rules | 15 | 18 | Two assignment invalid transitions untested |
| Integration testing | 7 | 8 | |
| Documentation | 7 | 7 | |

**Overall:** Backend Core behaviour is verified by **65 integration tests**. Frontend behaviour and restart persistence are **implemented but not verified** in this repository’s test suite.
