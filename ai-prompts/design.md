# Design — Support Ticket Management System

Design decisions for data model, API layering, state machine, and cross-cutting concerns.

---

## Prompt/Activity 1 — Entity and relationship design (analysis)

### Context
Before finalizing schemas, I asked for a requirements-based entity map.

### Prompt or Prompt Summary
```
Review requirements-analysis.md and design-notes.md.

Identify all database entities needed with fields, types, relationships, validation rules.

Do not write code yet.
```

### AI Response Summary
Defined **User**, **Ticket**, **Comment** with:
- Ticket lifecycle states and **backend-enforced** transition table
- References: `createdBy`, `assignedTo`, `ticketId`
- Comment append-only model

Concluded **StatusHistory** was optional / not named in those docs.

### What I Accepted
- Service-layer state machine (not schema-only)
- Enum values for priority and status

### What I Changed
- Implemented **StatusHistory** collection for audit trail on status patch

### What I Rejected
- Embedding comments in Ticket documents (separate collection chosen)

### Why
Clarify domain model before Mongoose implementation.

### Validation
- `data-model.md`, `backend/src/models/`

---

## Prompt/Activity 2 — Mongoose schema design

### Context
Implement schemas from `requirements-analysis.md` and `data-model.md`.

### Prompt or Prompt Summary
```
Based on requirements-analysis.md and data-model.md:

Create MongoDB schemas for: User, Ticket, Comment, StatusHistory

Include: validation, timestamps, indexes, relationships

Do not create APIs yet.
```

### AI Response Summary
Created four Mongoose models under `backend/src/models/`:
- **User** — unique email, role enum, timestamps
- **Ticket** — default status `Open`, refs, text index on title, enums
- **Comment** — `createdAt` only (append-only)
- **StatusHistory** — audit fields for transitions

### What I Accepted
- Schema-level validation + indexes
- Barrel export via `models/index.ts`

### What I Changed
**To be completed from my actual Cursor history** for any field limit tweaks vs early `data-model.md`.

### What I Rejected
- APIs in same step (explicitly deferred)

### Why
Database layer before HTTP layer per `implementation-plan.md` Milestone 2.

### Validation
- `backend/src/models/User.ts`, `Ticket.ts`, `Comment.ts`, `StatusHistory.ts`

---

## Prompt/Activity 3 — Document schemas in data-model.md

### Context
Sync documentation with implemented schemas.

### Prompt or Prompt Summary
```
Update data-model.md based on the implemented MongoDB schemas.

Include: schema diagrams, relationships, field descriptions, validation rules.

Add Mermaid ER diagram.
```

### AI Response Summary
Rewrote `data-model.md` with ER diagram, per-collection fields, indexes, validation summary, state machine section, and design decisions (including StatusHistory rationale).

### What I Accepted
- Docs reflect code, not aspirational design
- Mermaid diagrams for assessment readability

### What I Rejected
N/A (documentation task).

### Why
Keep data model doc as single reference for agents and evaluators.

### Validation
- `data-model.md` in repository

---

## Prompt/Activity 4 — API layer architecture (clean architecture scaffold)

### Context
After backend gap analysis approval.

### Prompt or Prompt Summary
```
Create the API layer structure following clean architecture.

Create routes/, controllers/, services/, validators/ for ticket, user, comment.

Only create files. Do not implement business logic yet.
```

### AI Response Summary
Scaffolded 12 files (initially `.js` stubs) with method signatures throwing "Not implemented". Established pattern:

```
Routes → Validators → Controllers → Services → Models
```

### What I Accepted
- Layered separation; thin controllers
- Per-resource modules (ticket, user, comment)

### What I Changed
- Migrated to **TypeScript** (`.ts`) across backend
- **No repository layer** — services call Mongoose directly
- **express-validator** instead of Zod from early `design-notes.md`

### What I Rejected
- Repository pattern from original design notes
- Zod (dependency remained unused until later cleanup discussion)

### Why
Incremental vertical slices; match assessment stack (Express + Mongoose).

### Validation
- Git: `c6b2e38` chore: setup api and testing
- `tasks.md` 3 Backend

---

## Prompt/Activity 5 — Status state machine design

### Context
Multiple prompts refined transition rules and bypass prevention (implementation + review). Design decisions consolidated here.

### Prompt or Prompt Summary
Representative implementation prompt:
```
Implement the mandatory ticket status state machine.

Valid transitions: OPEN→IN_PROGRESS, IN_PROGRESS→RESOLVED, RESOLVED→CLOSED,
OPEN→CANCELLED, IN_PROGRESS→CANCELLED

Backend: enforce in service layer; reject invalid; no direct status on create/PUT.
Frontend: only valid next statuses; handle rejection.
Testing: integration tests for valid and invalid transitions.
```

### AI Response Summary
**Design decisions:**
- Single enforcement point: `updateTicketStatus()` in `ticket.service.ts`
- Dedicated endpoint: `PATCH /api/tickets/:id/status` only
- Block `status` on POST and PUT bodies
- Record `StatusHistory` in same transaction as status change
- Later: **`shared/statusTransitions.ts`** as canonical map (H2 fix)

### What I Accepted
- Backend authoritative; frontend mirrors for UX
- Terminal states `Closed` and `Cancelled` have no outbound transitions

### What I Changed
- Moved transition map from duplicated backend/frontend files to `shared/`
- Added contract test `statusTransitions.test.ts`

### What I Rejected
- Allowing initial status override on create
- Status changes via PUT ticket update

### Why
Core assignment centers on controlled lifecycle.

### Validation
- `shared/statusTransitions.ts`, `api-contract.md` state machine section
- `acceptance-criteria.md` — transition tests verified

---

## Prompt/Activity 6 — Update design-notes.md from implementation

### Context
Align architecture documentation with actual code.

### Prompt or Prompt Summary
```
Update design-notes.md based on the actual implementation.

Document: architecture overview, frontend/backend/database design,
validation strategy, error handling, testing strategy.

Do not invent architecture.
```

### AI Response Summary
Updated `design-notes.md` to reflect:
- Routes → validators → controllers → services → models (no repository)
- `express-validator` + shared validation constants
- Unified `{ field, message }` errors
- MongoMemoryReplSet for integration tests
- Auth out of scope

### What I Accepted
- Honest doc: actual patterns only
- Note mismatches vs early instructions (Zod, repository)

### What I Changed
N/A (documentation).

### What I Rejected
- Documenting unimplemented repository or Zod validation

### Why
Assessment requires design doc matching delivered system.

### Validation
- `design-notes.md` in repository
- Cross-check: `tool-specific/cursor-workflow/project-context.md`

---

## Summary

| Topic | Decision | Location |
|---|---|---|
| Collections | User, Ticket, Comment, StatusHistory | `backend/src/models/` |
| API layers | Routes → Validators → Controllers → Services → Models | `backend/src/` |
| State machine | Backend-enforced; PATCH only | `ticket.service.ts`, `shared/statusTransitions.ts` |
| Validation | express-validator + shared limits | `validators/`, `shared/ticketValidation.ts` |
| Errors | `{ field, message }[]` | `apiErrors.ts`, `serviceError.ts` |
| Auth | Out of Core scope | `requirements-analysis.md` |
