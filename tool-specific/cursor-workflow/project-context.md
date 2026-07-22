# Project Context

Persistent context for **Cursor** when working on the Support Ticket Management System assessment repository. This file summarizes what was provided to the agent across sessions so prompts stay aligned with the implemented system.

**Related files:**

| File | Role |
|---|---|
| `tool-specific/cursor-workflow/cursor-rules-or-instructions.md` | Short stack and engineering rules given to Cursor |
| `tool-specific/cursor-workflow/project-context.md` | This document — architecture and domain summary |
| `ai-prompts/planning.md` | Early analysis prompts (read-only) |
| `ai-prompts/implementation.md` | Incremental build prompts |
| `ai-prompts/testing.md` | Test tooling prompts |
| `candidate-info.md` | Assessment metadata and tool attribution |

---

## Project purpose

Build a **Support Ticket Management System** for internal support workflows:

- Create and manage support tickets
- Search and filter tickets
- Update ticket fields and assignees
- Add comments on tickets
- Move tickets through a **backend-enforced status lifecycle** (state machine)
- Persist data in **MongoDB**

Selected assessment option: **Support Ticket Management System** (see `candidate-info.md`).

---

## Technology stack

As implemented (see `backend/package.json`, `frontend/package.json`, `README.md`):

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 6, React Router 7 |
| HTTP client | Native `fetch` (`frontend/src/api/client.ts`) — not Axios |
| Backend | Node.js, Express 5, TypeScript |
| ODM | Mongoose 9 |
| Request validation | `express-validator` (not Zod — see note below) |
| Security / ops | `helmet`, `cors`, `morgan`, `dotenv` |
| Database | MongoDB (`MONGO_URI`); local via Docker Compose |
| Tests | Jest, ts-jest, Supertest, `mongodb-memory-server` (replica set) |

**Note on `cursor-rules-or-instructions.md`:** That file instructs **Zod** and a **repository** layer. The implemented backend uses **`express-validator`** and **services calling Mongoose models directly** (no repository layer). When editing code, follow the **actual codebase**, not the outdated instruction lines.

---

## Repository structure

```
support-ticket-management-system/
├── backend/
│   ├── src/
│   │   ├── app.ts, server.ts
│   │   ├── config/db.ts
│   │   ├── routes/          # Express routers
│   │   ├── controllers/     # HTTP handlers
│   │   ├── services/        # Business logic + DB access
│   │   ├── validators/      # express-validator chains
│   │   ├── models/          # Mongoose schemas
│   │   ├── middlewares/
│   │   ├── constants/
│   │   ├── types/
│   │   └── utils/
│   └── tests/               # Jest integration tests
├── frontend/
│   └── src/
│       ├── api/             # client + resource APIs
│       ├── components/
│       ├── hooks/
│       ├── pages/
│       └── utils/
├── shared/                  # Cross-cutting rules (status machine, lengths)
│   ├── statusTransitions.ts
│   └── ticketValidation.ts
├── database/                # setup-notes.md
├── ai-prompts/              # Recorded Cursor prompts
├── tool-specific/cursor-workflow/
├── api-contract.md
├── data-model.md
├── design-notes.md
├── requirements-analysis.md
├── ui-flow.md
├── acceptance-criteria.md
└── docker-compose.yml
```

Frontend imports shared code via `@shared` alias (`frontend/vite.config.ts`).

---

## Database

- **Engine:** MongoDB
- **Connection:** `MONGO_URI` in `backend/.env` (see `backend/.env.example`)
- **Local dev:** `docker compose up -d mongodb` (persistent volume)
- **ODM:** Mongoose models in `backend/src/models/`
- **Seed:** `cd backend && npm run seed` — idempotent; sample users/tickets/comments/status history (`backend/src/utils/seed.ts`)

### Collections (Mongoose model → collection name)

| Model | Collection |
|---|---|
| `User` | `users` |
| `Ticket` | `tickets` |
| `Comment` | `comments` |
| `StatusHistory` | `statushistories` |

Details: `data-model.md`.

---

## Core entities

### User

- **Fields:** `name`, `email` (unique), `role` (`Admin` | `Support` | `User`), timestamps
- **Purpose:** Creator, assignee, comment author, status change actor

### Ticket

- **Fields:** `title`, `description`, `priority` (`Low` | `Medium` | `High`), `status`, `assignedTo?`, `createdBy`, timestamps
- **Default status:** `Open` on create
- **References:** `createdBy` → User (required), `assignedTo` → User (optional, `null` = unassigned)

### Comment

- **Fields:** `ticketId`, `message`, `createdBy`, `createdAt` only (no `updatedAt`)
- **References:** `ticketId` → Ticket, `createdBy` → User

### StatusHistory (audit)

- **Fields:** `ticketId`, `fromStatus?`, `toStatus`, `changedBy`, `createdAt`
- Written on successful status patch; **no public read API**

---

## API architecture

**Base URL:** `http://localhost:5000/api` (port from `PORT`)

**Layers (backend):**

```
Routes → Validators (express-validator) → Controllers → Services → Models → MongoDB
```

**Response shapes:**

- Success (single): `{ success: true, data: T }`
- Success (list): `{ success: true, data: T[], pagination: { page, limit, total, totalPages } }`
- Error: `{ success: false, message: string, errors: { field, message }[] }`

**Endpoints (implemented):**

| Area | Methods |
|---|---|
| Health | `GET /api/health` |
| Users | CRUD `/api/users`, `/api/users/:id` |
| Tickets | CRUD + `PATCH /api/tickets/:id/status` |
| Comments | `POST` + `GET` `/api/tickets/:ticketId/comments` |

**Key behaviours:**

- Status changes **only** via `PATCH /api/tickets/:id/status` (not create/PUT)
- List tickets: `search`, `status`, `priority`, `page`, `limit` query params
- Ticket delete: transactional cascade (comments + status history)
- User delete: blocked if referenced
- **No authentication** — `createdBy`, `changedBy`, comment `createdBy` are client-supplied ObjectIds

Full contract: `api-contract.md`.

---

## Status state machine

**Source of truth:** `shared/statusTransitions.ts` (imported by backend and frontend).

| From | Allowed to |
|---|---|
| `Open` | `In Progress`, `Cancelled` |
| `In Progress` | `Resolved`, `Cancelled` |
| `Resolved` | `Closed` |
| `Closed` | *(terminal)* |
| `Cancelled` | *(terminal)* |

**Enforcement:**

- Backend: `ticket.service.ts` → `updateTicketStatus()` inside a MongoDB transaction; appends `StatusHistory`
- Frontend: `getNextStatuses()` limits dropdown options (`TicketStatusForm`)

Invalid transitions return `400` with `errors[].field === "status"`.

---

## Coding conventions

Derived from the **implemented codebase** (not aspirational rules):

### Backend

- **TypeScript** throughout; CommonJS module output in backend `package.json`
- **Thin controllers** — parse request, call service, `sendSuccess` / `handleServiceError`
- **Business logic in services** — including transition checks, referential checks, transactions
- **Validators** in `validators/*.validator.ts`; end chains with `handleValidationErrors`
- **Errors** — throw `ServiceError` with HTTP status + `fieldError()` objects; `handleDatabaseError` for Mongo duplicates/casts
- **async/await** for all async code
- **Population** — `createdBy` / `assignedTo` populated with `name email role` on ticket responses
- **No repository layer** — services use Mongoose models directly

### Frontend

- **Functional components** + custom hooks (`useTickets`, `useTicketDetails`, `useTicketComments`, etc.)
- **No global state library** (explicit constraint in `ai-prompts/implementation.md`)
- **API layer** — `frontend/src/api/*` wraps `client.ts`; pages do not call `fetch` directly
- **Shared validation** — `frontend/src/utils/validation.ts` + `@shared/ticketValidation`
- **Inline errors** — loading, empty, and error states on pages; no toast library
- **Identity without login** — hooks pick default `createdBy` / `changedBy` / comment author from users list

### General (from `cursor-rules-or-instructions.md` + repo practice)

- Prefer reusable components and small focused changes
- Never hardcode secrets; use environment variables
- Backend validation is source of truth; frontend validation is UX only
- Match existing naming, folder layout, and error patterns when adding code

---

## Validation requirements

### Shared constants (`shared/ticketValidation.ts`)

| Constant | Value |
|---|---|
| `TICKET_TITLE_MIN_LENGTH` | 5 |
| `TICKET_TITLE_MAX_LENGTH` | 200 |
| `TICKET_DESCRIPTION_MAX_LENGTH` | 5000 |

### Backend

- **HTTP:** `express-validator` on all write endpoints and id params
- **Mongoose:** required fields, enums, max lengths, unique email
- **Service:** user/ticket existence, transition validity, empty update guards, filter enum checks
- **API errors:** always `{ field, message }[]` via `backend/src/types/apiErrors.ts`

### Frontend

- `validateTicketFields()` before ticket create/edit submit
- `mapApiFieldErrors()` / `getFieldErrorMessage()` for API failures
- Comment empty check in `useTicketComments` before POST

---

## Testing requirements

- **Backend integration tests only** — `cd backend && npm test`
- **Stack:** Jest (`jest.config.js`), ts-jest, Supertest against Express `app`, `MongoMemoryReplSet` in `tests/setup.ts`
- **Suites:** `ticket.test.ts`, `user.test.ts`, `comment.test.ts`, `statusTransitions.test.ts`
- **Must cover:** valid and invalid status transitions, ticket CRUD, search/filter, comments, user validation
- **No frontend unit/E2E tests** in repo (not required for Core)
- Prompts in `ai-prompts/testing.md` focused on fixing Jest + TypeScript configuration

Record results in `test-results.md` when verifying manually.

---

## Assignment constraints (Core scope)

Constraints reflected in project docs and implementation:

1. **Ticket lifecycle** — backend-enforced state machine; invalid transitions rejected
2. **Persistence** — MongoDB; data survives backend restart when DB stays up
3. **Tickets** — create, list, detail, update (title, description, priority, assignee), status change, comments
4. **Search / filter** — keyword search (title/description) and status filter on ticket list API (and UI)
5. **Validation** — meaningful API errors; frontend displays errors
6. **Integration tests** — especially status transitions
7. **Documentation** — README, API contract, data model, setup notes, AI usage (`ai-prompts/`, `candidate-info.md`)

**Users:** Required as entities for `createdBy` / assignment / comments. Seed data provided; full user CRUD API and UI exist but user UI was **not required** for Core (scope creep — harmless).

**Identity:** Without auth, client sends `createdBy`, `changedBy`, and comment `createdBy`; UI selects defaults from loaded users.

---

## Explicitly out-of-scope features

Do **not** implement these unless explicitly requested (Stretch / nice-to-have):

| Feature | Notes |
|---|---|
| **Authentication / authorization** | Optional Stretch; no JWT, sessions, or login UI |
| **Role-based API permissions** | Roles are informational only |
| **Status history UI / read API** | Written on change; not exposed to clients |
| **Email / notifications** | Not implemented |
| **Dashboard / analytics** | Not implemented |
| **Frontend E2E test framework** | Backend integration tests satisfy Core testing |
| **Pagination UI** | API supports `page`/`limit`; UI loads first page only |
| **Priority filter in UI** | API supports `priority`; UI does not expose it |
| **Assignee on create ticket form** | API supports optional `assignedTo`; create form does not |
| **Comment edit/delete** | Append-only comments |
| **Toast notification library** | Inline messages only |

---

## How this context was reused across Cursor prompts

Context was not a single Cursor Rules file in `.cursor/`; it was **reapplied through a combination of workflow docs, recorded prompts, and growing project documentation**.

### 1. Static workflow files (this folder)

- **`project-context.md`** (this file) — domain, stack, and architecture summary for new chats
- **`cursor-rules-or-instructions.md`** — short mandatory stack list and principles (thin controllers, validation, tests)

These were intended to be pasted or `@`-referenced at the start of implementation sessions.

### 2. Recorded prompts (`ai-prompts/`)

| File | How context was reused |
|---|---|
| `planning.md` | Read-only analysis; lists available REST endpoints; asks to inspect existing docs before coding |
| `implementation.md` | Incremental steps (server → seed → routes/controllers/services skeleton → API client → ticket list) with constraints: no new state library, use existing components, don’t change unrelated code |
| `testing.md` | Jest + TypeScript + Supertest setup; explicit “do not change application logic” |

Later implementation work referenced **behaviour already documented** in `api-contract.md`, `data-model.md`, and `acceptance-criteria.md` instead of re-explaining the state machine in every prompt.

### 3. Evolving documentation as shared context

As features landed, these became the **source of truth** for follow-up Cursor tasks:

| Document | Reused for |
|---|---|
| `api-contract.md` | Endpoint shapes, validation, error format |
| `data-model.md` | Schemas, references, indexes |
| `design-notes.md` | Layer responsibilities, testing strategy |
| `ui-flow.md` | Frontend behaviour and states |
| `requirements-analysis.md` | Scope, assumptions, out-of-scope |
| `acceptance-criteria.md` | What is verified vs implemented |
| `code-review-notes.md` | Gap analysis and approved fix lists |

Prompts such as “fix only approved review issues H3, H4…” relied on **review notes + existing patterns**, not re-stating the whole architecture.

### 4. Shared code as living context

`shared/statusTransitions.ts` and `shared/ticketValidation.ts` were introduced so backend, frontend, and tests **stay aligned** without repeating transition rules in every prompt. Cursor tasks for “single source of truth” pointed agents at `shared/` rather than duplicating maps.

### 5. Practical reuse pattern

Typical session flow:

1. `@` reference `tool-specific/cursor-workflow/project-context.md` or relevant doc (`api-contract.md`, `data-model.md`)
2. State task scope (“backend only”, “do not modify application code”, “fix approved items only”)
3. Ask agent to **read existing files** in the target layer before editing
4. Run `npm test` (backend) or `npm run build` (frontend) to validate

### 6. Divergences to remember

When reusing old prompts or `cursor-rules-or-instructions.md`, verify against the repo:

| Instruction | Actual implementation |
|---|---|
| Use Zod | `express-validator` in `validators/` |
| Repository layer | Services → Mongoose models directly |
| `repository/service architecture` | Controller → Service → Model |
| Early prompts reference `.js` files | TypeScript `.ts` throughout |

Always prefer **implemented code and current docs** over older prompt text.

---

## Quick reference for new Cursor sessions

```
Project:     Support Ticket Management System (assessment)
Stack:       React + Vite | Express 5 + TS | MongoDB + Mongoose
Architecture: routes → validators → controllers → services → models
State machine: shared/statusTransitions.ts — PATCH .../status only
Errors:      { success, message, errors: [{ field, message }] }
Tests:       cd backend && npm test (65 integration tests)
Out of scope: auth, status history UI, E2E frontend tests
Docs:        api-contract.md, data-model.md, ui-flow.md, design-notes.md
```
