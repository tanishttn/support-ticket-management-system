# PR Description

---

## Summary

This PR delivers a full-stack **Support Ticket Management System** for internal support teams to create, track, update, comment on, search, and resolve support requests through a controlled ticket lifecycle.

The application consists of:

- **Frontend:** React 19 + Vite SPA with React Router
- **Backend:** Express 5 + TypeScript REST API
- **Database:** MongoDB with Mongoose ODM

The central business rule is a **backend-enforced ticket status state machine**: status cannot be set arbitrarily on create or update; only predefined transitions are allowed via a dedicated status endpoint.

**Authentication is out of scope for Core** (optional Stretch). The API is open; the UI selects seeded users for `createdBy`, `changedBy`, and comment authorship.

---

## Features Implemented

### Backend (API)

- [x] **Ticket creation** — `POST /api/tickets` with title, description, priority, `createdBy`; default status `Open`
- [x] **Ticket listing** — `GET /api/tickets` with pagination
- [x] **Ticket details** — `GET /api/tickets/:id` with populated creator and assignee
- [x] **Ticket updates** — `PUT /api/tickets/:id` for title, description, priority (not status)
- [x] **Ticket reassignment** — assign or unassign via `assignedTo` on `PUT`
- [x] **Ticket delete** — transactional cascade of comments and status history
- [x] **Comments** — `POST/GET /api/tickets/:ticketId/comments`
- [x] **Keyword search** — search title and description on ticket list API
- [x] **Status filtering** — filter tickets by status (and priority on API)
- [x] **Status state machine** — `PATCH /api/tickets/:id/status` with backend enforcement
- [x] **Backend validation** — `express-validator` + shared field limits
- [x] **Error handling** — unified `{ field, message }[]` error responses
- [x] **Database persistence** — MongoDB via Mongoose models
- [x] **User API** — full CRUD at `/api/users` (Core minimum is seeded users; API is fully implemented)
- [x] **Seed data** — idempotent `npm run seed`

### Frontend (UI)

- [x] **Ticket list** — `/tickets` with cards, loading/empty/error states, retry on failure
- [x] **Ticket creation** — `/tickets/create` with client-side validation
- [x] **Ticket details** — `/tickets/:id` with creator, assignee, timestamps, comments
- [x] **Ticket updates** — inline edit form for title, description, priority
- [x] **Ticket reassignment** — assignee dropdown in edit form; unassign supported
- [x] **Status changes** — form limited to allowed next statuses
- [x] **Comments** — add and list comments on detail page
- [x] **Keyword search** — debounced search on list page
- [x] **Status filtering** — dropdown filter on list page
- [x] **Error handling** — inline field errors and page-level API error display

**Beyond Core minimum:** user-management UI at `/users` (list, create, edit, delete). Not required for Core acceptance but included for completeness.

### Status state machine (required transitions)

**Valid (enforced and tested):**

| From | To |
|---|---|
| Open | In Progress |
| In Progress | Resolved |
| Resolved | Closed |
| Open | Cancelled |
| In Progress | Cancelled |

**Invalid transitions are rejected by the backend** with HTTP `400`. Failed transitions do not change ticket status or append status history.

---

## Technical Changes

### Frontend architecture

- React 19 + Vite + TypeScript SPA
- React Router for `/tickets`, `/tickets/create`, `/tickets/:id`, and `/users/*`
- Custom hooks (`useTickets`, `useTicketDetails`, `useCreateTicket`, etc.) for data fetching and mutations
- API layer: `fetch` client with `ApiError` (`frontend/src/api/client.ts`) and resource modules (`ticketApi.ts`, `userApi.ts`, `commentApi.ts`)
- Shared validation constants via `@shared/ticketValidation` alias
- Reusable components: `TicketForm`, `TicketEditForm`, `TicketStatusForm`, `TicketFilters`, `CommentForm`, etc.

### Backend API

- Express 5 + TypeScript with layered architecture: **routes → validators → controllers → services → models**
- Middleware: CORS, JSON body parser, Helmet, Morgan, global 404 and error handlers
- `ServiceError` for consistent API failure responses
- MongoDB transactions for status updates and ticket delete

### Data models (Mongoose)

| Model | Collection | Purpose |
|---|---|---|
| `User` | `users` | Creators, assignees, comment authors, status actors |
| `Ticket` | `tickets` | Support requests with priority and lifecycle status |
| `Comment` | `comments` | Messages on tickets |
| `StatusHistory` | `statushistories` | Audit trail for successful status transitions |

### Validation

- Route-level validation with `express-validator`
- Shared limits in `shared/ticketValidation.ts` (title/description lengths)
- Mongoose schema constraints (enums, max lengths, unique email)
- Client-side validation helpers in `frontend/src/utils/validation.ts`

### Error handling

- Backend: `{ success: false, message, errors: [{ field, message }] }`
- Frontend: `ApiError` parsing, field error mapping, loading/error/retry/success states on pages

### State-machine business logic

- Single source of truth: `shared/statusTransitions.ts`
- Enforced in `ticket.service.ts` → `updateTicketStatus`
- Status bypass blocked on ticket create and `PUT` update
- Frontend mirrors allowed transitions for UX only (`utils/ticketStatus.ts`)

### Search / filter

- Backend: case-insensitive regex search on title/description with escaped special characters (`searchHelpers.ts`)
- Query params: `search`, `status`, `priority`, `page`, `limit`
- Frontend: debounced search input and status dropdown on ticket list

### Shared module

- `shared/statusTransitions.ts` and `shared/ticketValidation.ts` used by backend and frontend

---

## Database Changes

### Technology

- **MongoDB** with **Mongoose** ODM
- Connection via `MONGO_URI` in `backend/.env` (`backend/src/config/db.ts`)

### Models and relationships

- **User** — `name`, `email` (unique), `role` (`Admin` | `Support` | `User`)
- **Ticket** — `title`, `description`, `priority`, `status` (default `Open`), `assignedTo?` → User, `createdBy` → User
- **Comment** — `ticketId` → Ticket, `message`, `createdBy` → User
- **StatusHistory** — `ticketId` → Ticket, `fromStatus`, `toStatus`, `changedBy` → User

No separate migration framework: Mongoose creates collections on first use.

### Seed / sample data

- `backend/src/utils/seed.ts` — idempotent script (`npm run seed`)
- Inserts 4 users, 5 tickets (one per status), 5 comments, and status history
- Cleans up prior seed records (`@support-ticket-seed.local` emails) before re-insert

### Test database

- `backend/tests/setup.ts` — **MongoMemoryReplSet** (WiredTiger) for isolated integration tests
- Collections cleared after each test; database dropped on teardown
- No dependency on local MongoDB for `npm test`

### Local setup

- `docker-compose.yml` — MongoDB with persistent volume for development
- Documented in `README.md` and `database/setup-notes.md`

---

## Testing Done

### Framework and approach

- **Jest** + **Supertest** integration tests against the real Express `app`
- Tests run in band: `jest --runInBand`
- No frontend or E2E automated test suite in this repository

### Test suites

| Suite | File | Coverage |
|---|---|---|
| Ticket API | `backend/tests/ticket.test.ts` | CRUD, search/filter, status transitions, validation |
| User API | `backend/tests/user.test.ts` | CRUD, email/role validation, 404 cases |
| Comment API | `backend/tests/comment.test.ts` | Create, list, validation, 404 |
| State machine | `backend/tests/statusTransitions.test.ts` | Shared/backend map sync, transition contract |

### State-machine tests

**Valid transitions (integration):** Open → In Progress, In Progress → Resolved, Resolved → Closed, Open → Cancelled, In Progress → Cancelled; full Open → Closed happy path; status history recorded on success.

**Invalid transitions (integration):** e.g. Open → Resolved, Open → Closed, Resolved → Open, Resolved → Cancelled, Closed → Open, Cancelled → Open — assert `400`, unchanged DB status, unchanged history count.

**Bypass prevention:** reject `status` on create; reject status change via `PUT`.

**Unit tests:** `statusTransitions.test.ts` — 13 `isValidStatusTransition` cases plus map contract tests.

### Test cleanup

- `afterEach` in `setup.ts` deletes all collections between tests

### Final test result

From `test-results.md`:

```
Test Suites: 4 passed, 4 total
Tests:       55 passed, 55 total
Time:        7.54 s
```

### Manual validation

- Local `npm run dev` for backend and frontend
- Postman collection: `backend/docs/Support-Ticket-API.postman_collection.json`
- Docker Compose + `npm run seed` for persistent local MongoDB
- Manual UI walkthrough (not automated)

---

## AI Usage Summary

This project was developed with **Cursor** as the primary AI assistant across the lifecycle. Prompt history is archived in `ai-prompts/`; workflow artifacts are in `tool-specific/cursor-workflow/`.

| Phase | How Cursor was used |
|---|---|
| **Requirement analysis** | Read-only reviews of requirements, entity identification, backend gap analysis, auth scope confirmation |
| **Planning** | Milestone plan (`implementation-plan.md`), task log (`tasks.md`), acceptance criteria |
| **Design** | Schema design, API contract, state machine rules, data-model documentation |
| **Implementation** | Incremental prompts: Express/Mongo setup → models/seed → API layer → frontend client → UI pages |
| **Testing** | Jest/TypeScript setup, `mongodb-memory-server`, replica set for transactions, transition test expansion |
| **Debugging** | Terminal error diagnosis (Jest imports, MongoDB `ECONNREFUSED`, replica set init) |
| **Code review** | Read-only backend/full-app reviews; prioritized fixes (middleware, transactions, shared transitions, expanded tests) |
| **Documentation** | README, API contract, UI flow, design notes, workflow docs |

**All AI-generated output was reviewed and validated** before acceptance: diff review, comparison against `acceptance-criteria.md`, `npm test`, manual API/UI checks, and selective rejection of out-of-scope suggestions (e.g. adding authentication during Core).

---

## Screenshots / Demo Notes

No screenshots are currently included. The application was validated through local frontend and backend execution and API/integration testing.

**Quick demo:**

```bash
docker compose up -d mongodb
cp backend/.env.example backend/.env
cd backend && npm install && npm run seed && npm run dev
cd ../frontend && npm install && npm run dev
```

- Frontend: `http://localhost:5173`
- API: `http://localhost:5000/api`
- Health: `curl http://localhost:5000/api/health`

---

## Known Limitations

These reflect the **current Core scope**, not missing mandatory requirements:

| Limitation | Notes |
|---|---|
| **No authentication** | Optional Stretch; API is open; identity supplied in request body |
| **No role-based API authorization** | User `role` is stored but not enforced on endpoints |
| **No frontend/E2E automated tests** | UI implemented; verified manually and via API tests only |
| **No CI/CD pipeline** | Tests run locally; no GitHub Actions workflow in repo |
| **No OpenAPI/Swagger** | API documented in `api-contract.md` and Postman collection |
| **Two invalid transition cases lack dedicated integration tests** | `Closed → Resolved` and `Cancelled → In Progress` are enforced in code (`[]` outgoing transitions) but not named in `ticket.test.ts` |
| **No dedicated `GET /api/tickets/:id` integration test** | Endpoint implemented; covered indirectly by other flows |

**Already implemented (not limitations):** API pagination, Docker Compose for local MongoDB, keyword search, status filtering, backend state machine, seed script, 55 passing integration tests.

---

## Future Improvements

Reasonable enhancements beyond Core (not in this PR):

- **Authentication** — JWT or session-based login
- **Role-based access control** — enforce `Admin` / `Support` / `User` on API routes
- **CI workflow** — GitHub Actions running `npm test` on push
- **OpenAPI/Swagger** — generated API docs from code
- **Frontend/E2E tests** — Playwright or Cypress for UI regression
- **Additional integration tests** — `GET /api/tickets/:id`, explicit terminal-state invalid transitions
- **Unit tests** — pure helpers (`searchHelpers`, transition utilities) in isolation
- **Remove unused dependencies** — e.g. `zod` listed in `backend/package.json` but unused
- **Commit lockfiles** — currently gitignored; would improve install reproducibility

---

## AI-Assisted Development Notes

This assessment used a structured **Cursor workflow**:

1. **Persistent project context** — `tool-specific/cursor-workflow/project-context.md`, `spec.md`, `cursor-rules-or-instructions.md` referenced at session start
2. **Structured planning** — milestones, tasks, and acceptance criteria before coding
3. **Spec-driven implementation** — changes checked against `api-contract.md`, `data-model.md`, and acceptance checklists
4. **Iterative development** — one vertical slice per prompt (API → test → UI); “do not modify unrelated features”
5. **AI-assisted testing and debugging** — Jest/TypeScript and MongoDB test harness fixes guided by pasted terminal output
6. **AI-assisted code review** — read-only reviews mapped to prioritized fix batches; out-of-scope items rejected
7. **Manual validation** — human review of diffs, `npm test`, Postman, browser testing, and honest “not verified” labels for UI items without E2E coverage

The integration test suite and acceptance criteria exist to verify AI output against assignment requirements—not to assume it is correct by default.
