# Implementation — Support Ticket Management System

Major implementation activities grouped by phase. Original incremental prompts (prompts 1–5) are preserved in the appendix.

---

## Prompt/Activity 1 — Express and MongoDB foundation

### Context
First backend implementation session.

### Prompt or Prompt Summary
```
Implement the Express application setup.

server.js: start server, load env, listen on PORT
app.js: cors, json, helmet, morgan, GET /api/health

Response: { "status": "success", "message": "Server is running" }
```

Follow-up: **setup mongo as well** (~12:57 PM).

### AI Response Summary
Created `backend/src/app.ts`, `server.ts`, `config/db.ts` (TypeScript, not `.js` as named in prompt). MongoDB connection via `MONGO_URI`; graceful shutdown on SIGTERM/SIGINT.

### What I Accepted
- Production-style middleware stack
- Env-based configuration (`backend/.env.example`)

### What I Changed
- Implemented as **TypeScript** (`app.ts` / `server.ts`) compiling to `dist/`

### What I Rejected
N/A

### Why
Backend foundation per Milestone 1.

### Validation
- Git: `c6c11fb`, `61f140e`
- `npm run dev` connects to MongoDB

---

## Prompt/Activity 2 — Database schemas and seed

### Context

### Prompt or Prompt Summary
1. Create Mongoose schemas (User, Ticket, Comment, StatusHistory) — no APIs yet
2. Create `src/utils/seed.js` — sample users, tickets, comments, status history; idempotent cleanup; not on server start

### AI Response Summary
Four models with validation, indexes, relationships. Seed script with `npm run seed` in `backend/package.json`.

### What I Accepted
- Idempotent seed (delete prior seed records before insert)
- StatusHistory in seed data

### What I Changed
**To be completed from my actual Cursor history** for seed email/content choices.

### What I Rejected
- Auto-seed on server start

### Why
Repeatable demo data for API and UI development.

### Validation
- `backend/src/models/`, `backend/src/utils/seed.ts`
- `tasks.md` 2 Database

---

## Prompt/Activity 3 — Backend API layer (tickets, users, comments)

### Context
Incremental vertical slices after gap analysis.

### Prompt or Prompt Summary
Sequence included:
- API scaffold (routes/controllers/services/validators) — stubs only
- Ticket service → controller → routes → `app.ts` registration
- `express-validator` for tickets
- User CRUD API (same architecture)
- Comment nested routes (`POST/GET /api/tickets/:ticketId/comments`)

### AI Response Summary
Full REST surface for users and tickets; nested comments; `PATCH /api/tickets/:id/status` added in later sessions. Layered pattern with `ServiceError` and controller helpers.

### What I Accepted
- express-validator on routes
- User delete guard when referenced
- Pagination and search helpers

### What I Changed
- `.js` stubs → **TypeScript** across backend
- Removed duplicate `.d.ts` artifact files

### What I Rejected
- Authentication middleware on routes

### Why
Core API requirements before frontend.

### Validation
- `backend/tests/ticket.test.ts`, `user.test.ts`, `comment.test.ts`
- `api-contract.md`

---

## Prompt/Activity 4 — TypeScript backend cleanup

### Context
After mixed `.js`/`.ts`/`.d.ts` artifacts caused confusion.

### Prompt or Prompt Summary
```
@backend/src/routes/user.routes.d.ts why we have these files can we just have .ts file

fix all these files in backend folder
```

### AI Response Summary
Consolidated backend to TypeScript source only; removed erroneous declaration/stub duplicates; aligned imports and build output.

### What I Accepted
- Single `.ts` source per module

### What I Changed
**To be completed from my actual Cursor history** for exact files removed.

### What I Rejected
Keeping parallel `.js` and `.ts` implementations

### Why
TypeScript project should compile from `src/` only.

### Validation
- `backend/tsconfig.json`, `npm run build`

---

## Prompt/Activity 5 — Frontend scaffold and API client

### Context

### Prompt or Prompt Summary
1. Create `frontend/src/api/` — `client.ts`, `ticketApi.ts`, `userApi.ts`, `commentApi.ts`
2. `useTickets.ts` hook
3. `Tickets.tsx` list page
4. `TicketForm.tsx` create form
5. `TicketDetails.tsx` with status + comments
6. Routes: `/tickets`, `/tickets/create`, `/tickets/:id`

### AI Response Summary
Vite + React 19 + TypeScript frontend. Native `fetch` client with `ApiError`. Pages and components with loading/empty/error states. No global state library.

### What I Accepted
- Custom hooks for server state
- Reusable components (`TicketCard`, `StatusBadge`, etc.)

### What I Changed
- Route `/tickets/create` (prompt examples used `/tickets/new` in places)
- Added user management UI beyond Core minimum (scope creep — see `code-review-notes.md`)

### What I Rejected
- Redux / React Query

### Why
Milestone 5 frontend per `implementation-plan.md`.

### Validation
- `frontend/npm run build` passes
- `ui-flow.md`

---

## Prompt/Activity 6 — Search, filter, and ticket updates

### Context

### Prompt or Prompt Summary
1. Implement keyword search + status filter (backend query params + frontend `TicketFilters`)
2. Gap analysis on ticket update (title, description, priority, assignee)
3. Implement missing ticket update UI wired to `PUT /api/tickets/:id`

### AI Response Summary
- Backend: `search` + `status` on `GET /api/tickets`; regex escaped via `searchHelpers.ts`
- Frontend: debounced search, status dropdown, refetch UX
- `TicketEditForm` wired into `TicketDetails.tsx`; creator/assignee displayed

### What I Accepted
- Combined search + status filter
- Backend validation on PUT; client-side validation on edit form

### What I Changed
**To be completed from my actual Cursor history** for exact UI wiring details.

### What I Rejected
N/A

### Why
Close highest-priority gaps from `code-review-notes.md`.

### Validation
- `ticket.test.ts` — search/filter tests
- `code-review-notes.md` — items #4–7 addressed

---

## Prompt/Activity 7 — Status state machine (implementation + tests)

### Context

### Prompt or Prompt Summary
- Implement state machine (backend enforce, frontend limit options, block bypass)
- Add missing transition integration tests per gap analysis
- Dedicated prompt for valid/invalid transition test matrix

### AI Response Summary
- `statusTransitions.ts` (later `shared/statusTransitions.ts`)
- Reject direct status on create/PUT
- Expanded `ticket.test.ts` with 5 valid + 11 invalid transitions, history assertions
- `statusTransitions.test.ts` unit/contract tests

### What I Accepted
- DB unchanged on rejected transition
- History count unchanged on failure

### What I Changed
- Moved canonical map to `shared/` (Activity 8)

### What I Rejected
N/A

### Why
Core mandatory requirement with test evidence.

### Validation
- `acceptance-criteria.md` — state machine section
- 46 → 65 tests over session

---

## Prompt/Activity 8 — Code review approved fixes (H2–H6, M7+M14)

### Context
After full AI code review.

### Prompt or Prompt Summary
```
Fix only approved issues:
H3 — Transactional delete
H4 + H5 — Unify error format and validation rules
H2 — Single source of truth for transitions
H6 — Expand user/comment tests
M7 + M14 — Consolidate frontend validation/error helpers
```

### AI Response Summary
- Transactional `deleteTicket`
- `apiErrors.ts`, `shared/ticketValidation.ts`, `shared/statusTransitions.ts`
- Expanded `user.test.ts`, `comment.test.ts`
- `frontend/src/utils/validation.ts`, `formatDate.ts`

### What I Accepted
Listed items only; explained fixes before coding per prompt.

### What I Changed
Minor compile fixes during same session (`useTicketComments` imports, `TicketEditForm` types, `ticket.test.ts` syntax)

### What I Rejected
All other review findings (H1, M1–M13, L1–L7)

### Why
Targeted remediation without scope creep.

### Validation
- `cd backend && npm test` → **65 passed**
- `cd frontend && npm run build` → passes
- See `code-review.md` Activity 10

---

## Prompt/Activity 9 — Infrastructure and tooling extras

### Context

### Prompt or Prompt Summary
- Postman collection for all APIs
- Fix database setup/seed documentation gaps
- Frontend error/loading states
- Git merge conflict resolution

### AI Response Summary
- `backend/docs/Support-Ticket-API.postman_collection.json`
- `docker-compose.yml`, `database/setup-notes.md`, expanded `README.md`
- Improved error/success UX on ticket flows
- Resolved conflicts in ticket service/validator/tests keeping strict status rules

### What I Accepted
- Docker Compose for local MongoDB
- Postman for manual API verification

### What I Changed
**To be completed from my actual Cursor history** for conflict resolution choices.

### What I Rejected
N/A

### Why
Reproducible setup and manual test tooling for assessment.

### Validation
- `README.md`, `database/setup-notes.md`
- `candidate-info.md` — Postman listed

---

## Appendix — Original recorded prompts (preserved)

The following verbatim prompts were stored in `ai-prompts/implementation.md` before this reconstruction:

**Prompt 1** — Express application setup (`server.js` / `app.js`, health check)

**Prompt 2** — Database seed (`src/utils/seed.js`, users/tickets/comments/status history)

**Prompt 3** — API layer scaffold only (no business logic)

**Prompt 4** — Frontend API client (`src/api/client.ts`, resource APIs; no UI)

**Prompt 5** — Ticket list page (`Tickets.tsx`, loading/empty/error, no new state library)
