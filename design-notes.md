# Design Notes

Design documentation for the **Support Ticket Management System**, based on the code as implemented. Authentication is **not** implemented (optional Stretch scope); the API is open and the UI supplies actor IDs (`createdBy`, `changedBy`) via default user selection.

---

## Architecture overview

The application is a **monorepo** with three main areas:

| Area | Path | Role |
|---|---|---|
| Frontend | `frontend/` | React SPA for ticket and user management |
| Backend | `backend/` | Express REST API and business rules |
| Shared | `shared/` | Cross-cutting constants and state-machine rules |

```
┌─────────────────────────────────────────────────────────────┐
│                     Browser (React SPA)                      │
│  pages · components · hooks · api/* · utils · @shared       │
└───────────────────────────┬─────────────────────────────────┘
                            │ fetch (JSON)
                            │ /api/*  (Vite proxy in dev)
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  Express API (backend/)                      │
│  routes → validators → controllers → services → models       │
└───────────────────────────┬─────────────────────────────────┘
                            │ Mongoose ODM
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                         MongoDB                              │
│  users · tickets · comments · statushistories                │
└─────────────────────────────────────────────────────────────┘
```

### Request flow

1. **Route** maps HTTP method + path to a controller handler and attaches `express-validator` chains.
2. **Validator middleware** (`handleValidationErrors`) returns `400` with field errors or calls `next()`.
3. **Controller** reads request data, calls a service, and formats the response via `sendSuccess` / `sendPaginatedSuccess` / `handleServiceError`.
4. **Service** enforces business rules (status transitions, referential checks), runs Mongoose queries, and throws `ServiceError` on failure.
5. **Model** defines schema shape, enums, indexes, and timestamps.

There is **no separate repository layer**. Services call Mongoose models directly.

### API surface

| Mount | Routes |
|---|---|
| `/api/health` | Health check |
| `/api/users` | User CRUD |
| `/api/tickets` | Ticket CRUD, search/filter, status patch |
| `/api/tickets/:ticketId/comments` | Comment create + list (nested under tickets) |

### Shared module

`shared/` holds rules used by both backend and frontend:

| File | Purpose |
|---|---|
| `shared/statusTransitions.ts` | Allowed status transitions, `getAllowedNextStatuses`, `isValidStatusTransition` |
| `shared/ticketValidation.ts` | `TICKET_TITLE_MIN_LENGTH`, `TICKET_TITLE_MAX_LENGTH`, `TICKET_DESCRIPTION_MAX_LENGTH` |

Backend re-exports shared transitions from `backend/src/constants/statusTransitions.ts`. Frontend imports via the `@shared` alias (`frontend/vite.config.ts`, `frontend/tsconfig.json`).

---

## Frontend design

### Technology

| Choice | Detail |
|---|---|
| React 19 | UI library |
| TypeScript | Typed components and API clients |
| Vite 6 | Dev server, build, `@shared` alias, `/api` proxy to port 5000 |
| React Router 7 | Client-side routing in `App.tsx` |
| Native `fetch` | HTTP client in `frontend/src/api/client.ts` (not Axios) |
| Plain CSS | Global styles in `frontend/src/index.css`; no component library |

### Folder structure

```
frontend/src/
├── api/           # HTTP client, typed API modules (ticketApi, userApi, commentApi)
├── components/    # Presentational and form components
├── hooks/         # Data-fetching and mutation logic (one hook per feature area)
├── pages/         # Route-level screens
├── utils/         # Shared helpers (validation, dates, status/priority mapping)
├── App.tsx        # Router and shell layout
└── main.tsx       # React entry point
```

### Routing

| Path | Page | Purpose |
|---|---|---|
| `/` | redirect | → `/tickets` |
| `/tickets` | `Tickets` | List, search, status filter |
| `/tickets/create` | `CreateTicket` | New ticket form |
| `/tickets/:id` | `TicketDetails` | View, edit, status change, comments, delete |
| `/users` | `Users` | User list |
| `/users/create` | `CreateUser` | New user form |
| `/users/:id/edit` | `EditUser` | Edit or delete user |

### State management

There is **no global store** (no Redux, Zustand, or React Query). Each feature uses a custom hook with `useState` / `useEffect` / `useCallback`:

| Hook | Responsibility |
|---|---|
| `useTickets` | Ticket list, search/filter params, loading/refetching/error |
| `useTicketDetails` | Single ticket, edit, status change, delete |
| `useCreateTicket` | Create flow; resolves default `createdBy` from users API |
| `useTicketComments` | Load/post comments; resolves default comment author |
| `useUsers` / `useUserDetails` / `useCreateUser` | User list and CRUD |

### API client

`frontend/src/api/client.ts` provides:

- `request<T>()` — unwraps `{ success, data }` responses
- `requestPaginated<T>()` — unwraps paginated list responses
- `ApiError` — carries `statusCode` and `errors[]`
- `getErrorMessage()` — user-facing message from API or network failures

`toApiPath()` in `api/config.ts` builds URLs from `VITE_API_BASE_URL` or falls back to `/api/*` (Vite dev proxy).

### Components

| Component | Role |
|---|---|
| `TicketCard` | Ticket summary on list page |
| `TicketFilters` | Search input + status dropdown |
| `TicketForm` / `TicketEditForm` | Create and edit ticket fields |
| `TicketStatusForm` | Dropdown of allowed next statuses only |
| `TicketComments` / `CommentForm` / `CommentList` | Comment thread |
| `StatusBadge` / `UserRoleBadge` | Status and role display |
| `UserCard` / `UserForm` | User list item and create/edit form |

Priority is rendered with CSS classes (`priority-low`, etc.), not a separate badge component.

### Validation and errors (frontend)

`frontend/src/utils/validation.ts` centralizes:

- `validateTicketFields()` — client-side checks using `@shared/ticketValidation` limits
- `mapApiFieldErrors()` — maps API `{ field, message }[]` to form field keys
- `getFieldErrorMessage()` — reads a single field error from an API response
- `PRIORITY_OPTIONS` — shared priority dropdown values

Forms run client validation first, then display API field errors on failure. List and detail pages use `getErrorMessage()` for page-level errors and optional retry buttons.

### Identity without authentication

Because there is no login, hooks pick default actors from the users list:

- **Create ticket:** first `User`-role user (or first user)
- **Status change:** first `Support`, else `Admin`, else ticket creator, else first user
- **Comment:** preferred ticket creator, else first `User`-role user

`changedBy` / `createdBy` are sent in API request bodies by the hooks; the user does not select their identity in the UI.

### Status display

`frontend/src/utils/ticketStatus.ts` re-exports `getNextStatuses` from `@shared/statusTransitions` and maps stored statuses to API input enums (`STATUS_TO_INPUT`).

---

## Backend design

### Technology

| Choice | Detail |
|---|---|
| Node.js + Express 5 | HTTP server |
| TypeScript | Typed services, controllers, models |
| Mongoose | ODM for MongoDB |
| express-validator | Request validation (not Zod) |
| helmet, cors, morgan | Security headers, CORS, request logging |

### Folder structure

```
backend/src/
├── app.ts              # Express app, middleware, route mounting
├── server.ts           # DB connect, listen, graceful shutdown
├── config/db.ts        # Mongoose connection (MONGO_URI)
├── routes/             # Express routers
├── controllers/        # HTTP handlers
├── services/           # Business logic + Mongoose access
├── validators/         # express-validator chains per resource
├── models/             # Mongoose schemas
├── middlewares/        # notFound, errorHandler
├── constants/          # enums, re-export of shared transitions
├── types/              # apiErrors (FieldValidationError)
└── utils/              # controllerHelpers, serviceError, pagination, search, seed
```

### Layer responsibilities

**Routes** (`routes/*.routes.ts`)

- Define HTTP endpoints and attach validator middleware before controllers.
- Comments are nested: `ticket.routes.ts` mounts `comment.routes.ts` at `/:ticketId/comments`.

**Validators** (`validators/*.validator.ts`)

- `express-validator` rules on body and route params.
- Normalize request enums (e.g. `HIGH` → `High`) via `customSanitizer`.
- End each chain with `handleValidationErrors`.

**Controllers** (`controllers/*.controller.ts`)

- Thin: extract request data, call service, return JSON.
- Use `sendSuccess`, `sendPaginatedSuccess`, or `handleServiceError`.
- Do not contain business rules.

**Services** (`services/*.service.ts`)

- Business logic and database operations.
- Throw `ServiceError` with HTTP status and field errors.
- Key behaviours:
  - `ticket.service.ts` — CRUD, search/filter, status machine, transactional status update and delete
  - `user.service.ts` — CRUD, search/filter, delete guard when user is referenced
  - `comment.service.ts` — create and list by ticket

**Models** (`models/*.ts`)

- Schema definition, enums, indexes, `ref` population targets.
- Mongoose `timestamps` on `User` and `Ticket`; append-only `createdAt` on `Comment` and `StatusHistory`.

### Status state machine

Rules live in `shared/statusTransitions.ts`. `ticket.service.ts` → `updateTicketStatus()`:

1. Validates `changedBy` user exists.
2. Loads ticket inside a MongoDB **transaction**.
3. Calls `isValidStatusTransition(from, to)`; rejects with `ServiceError` if invalid.
4. Updates ticket status and inserts a `StatusHistory` record in the same transaction.

Status cannot be set on create or via `PUT`; only `PATCH /api/tickets/:id/status`.

### Ticket delete

`deleteTicket()` runs a **transaction** that deletes comments, status history, then the ticket document.

### Pagination and search

- `paginationHelpers.ts` — parses `page` / `limit` query params (defaults: 1 and 20; max limit 100).
- `searchHelpers.ts` — `escapeRegExp` + case-insensitive regex for title/description (tickets) and name/email (users).
- List endpoints return `{ success, data, pagination }`.

### Seeding

`utils/seed.ts` is a standalone script (`npm run seed`) that loads sample users, tickets, comments, and status history into a real MongoDB instance. It is not part of the runtime API.

### Startup and shutdown

`server.ts` loads `dotenv`, connects via `connectDB()`, starts the HTTP server, and closes the Mongoose connection on `SIGINT` / `SIGTERM`.

---

## Database design

MongoDB with four collections (Mongoose model names):

| Collection | Model | Purpose |
|---|---|---|
| `users` | `User` | People who create, assign, comment, and change status |
| `tickets` | `Ticket` | Support issues and lifecycle state |
| `comments` | `Comment` | Messages on a ticket |
| `statushistories` | `StatusHistory` | Audit trail for status transitions |

### Relationships

- `Ticket.createdBy` → `User`
- `Ticket.assignedTo` → `User` (optional)
- `Comment.ticketId` → `Ticket`, `Comment.createdBy` → `User`
- `StatusHistory.ticketId` → `Ticket`, `StatusHistory.changedBy` → `User`

Responses populate `createdBy`, `assignedTo`, and comment authors with `name`, `email`, and `role`.

### Enums (stored values)

| Field | Values |
|---|---|
| `User.role` | `Admin`, `Support`, `User` |
| `Ticket.priority` | `Low`, `Medium`, `High` |
| `Ticket.status` | `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |

API request bodies accept uppercase variants; validators sanitize to stored values before persistence.

### Indexes

Defined on schemas for common query paths, for example:

- `Ticket`: `status`, `priority`, `createdBy`, `assignedTo`, text index on `title`
- `Comment`: `ticketId`
- `StatusHistory`: `ticketId`, `(ticketId, createdAt)`

### Status history

`StatusHistory` is **write-only from the API perspective**: records are created on each successful status transition but there is no public endpoint to read history. Data is used internally and in seed data.

### Local persistence

`docker-compose.yml` provides MongoDB with a named volume. Connection string is set via `MONGO_URI` in `backend/.env` (see `backend/.env.example`).

---

## Validation strategy

Validation is **layered**; the backend is the source of truth.

### 1. HTTP / route validation (`express-validator`)

Applied in route definitions before controllers. Examples:

| Resource | Rules |
|---|---|
| Ticket create | Title 5–200 chars, description required (max 5000), priority enum, `createdBy` MongoId, optional `assignedTo`, `status` rejected if present |
| Ticket update | Optional fields with same length/enum rules; `status` rejected (direct to status patch) |
| Status patch | `status` enum, `changedBy` MongoId |
| User | Name, email, role; update allows partial fields |
| Comment | Non-empty message (max 2000), `createdBy` MongoId |

Shared length limits for tickets come from `shared/ticketValidation.ts` in the ticket validator.

Failures return:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "title", "message": "..." }]
}
```

### 2. Service-layer validation

Services enforce rules that depend on database state:

- User/ticket existence (`assertUserExists`, ticket not found)
- Status transition validity (`isValidStatusTransition`)
- Invalid filter values (status, role, priority)
- Empty update payloads
- User delete blocked when referenced by tickets, comments, or status history
- Duplicate email (MongoDB `11000` → `ServiceError` via `handleDatabaseError`)

### 3. Mongoose schema validation

Schemas enforce required fields, enums, max lengths, and `ref` types. Cast and validation errors are converted to `ServiceError` in `handleDatabaseError`.

### 4. Frontend client validation

`validateTicketFields()` in `frontend/src/utils/validation.ts` mirrors shared title/description limits before submit. User and comment forms rely primarily on API errors mapped through `mapApiFieldErrors` / `getFieldErrorMessage`.

---

## Error handling strategy

### Consistent API error shape

All error responses use:

```json
{
  "success": false,
  "message": "Human-readable summary",
  "errors": [{ "field": "status", "message": "Cannot transition from Open to Closed" }]
}
```

`FieldValidationError` is defined in `backend/src/types/apiErrors.ts`. `normalizeFieldErrors()` converts legacy string entries to `{ field: "unknown", message }`.

### Backend error paths

| Source | Handler |
|---|---|
| `express-validator` | `handleValidationErrors` → `400` |
| `ServiceError` thrown in services | `handleServiceError` in controllers → matching status code |
| Unhandled errors in `errorHandler` middleware | `500`, logged to console |
| Unknown routes | `notFoundHandler` → `404` |
| MongoDB duplicate key | `handleDatabaseError` → `400` with field hint |
| Mongoose cast/validation | `handleDatabaseError` → `400` |

Controllers use try/catch and `handleServiceError`; they do not rely on `next(error)` for service failures.

### Frontend error handling

- `ApiError` thrown by `api/client.ts` on non-OK responses or network failure.
- `getErrorMessage(err, fallback)` for page-level messages.
- Field-level display via `mapApiFieldErrors` and `getFieldErrorMessage`.
- Loading, empty, and error UI on list/detail pages; retry buttons where implemented (`Tickets`, `Users`).

---

## Testing strategy

### Scope

Testing is **backend integration tests only**. There are no frontend unit tests or E2E tests.

### Stack

| Tool | Role |
|---|---|
| Jest | Test runner (`backend/jest.config.js`) |
| ts-jest | TypeScript compilation |
| supertest | HTTP requests against Express `app` |
| mongodb-memory-server | In-memory replica set for transactions |

### Setup (`backend/tests/setup.ts`)

- Starts `MongoMemoryReplSet` before all tests.
- Connects Mongoose to the in-memory URI.
- **afterEach:** clears all collections.
- **afterAll:** drops database and stops replica set.

### Test files

| File | Coverage |
|---|---|
| `ticket.test.ts` | Ticket CRUD, search/filter, status transitions (valid + invalid), status history, delete |
| `user.test.ts` | User CRUD, validation, duplicate email, 404 |
| `comment.test.ts` | Comment create/list, validation, 404 |
| `statusTransitions.test.ts` | Shared/backend transition map sync, transition helper behaviour |

### Helpers

`backend/tests/helpers/testData.ts` provides `app`, `request`, factory functions (`createTestUser`, `createTestTicket`), and status helpers (`patchTicketStatus`, `advanceTicketToInProgress`, etc.).

### What is not tested automatically

- React UI flows and rendering
- Persistence across backend restarts with Docker MongoDB
- Authentication (not implemented)

Run tests: `cd backend && npm test` (65 tests as of last run).

---

## Security and operations (as implemented)

| Measure | Implementation |
|---|---|
| Secrets | `MONGO_URI` and `PORT` in `backend/.env`; not committed |
| HTTP headers | `helmet()` |
| CORS | `cors()` enabled |
| Request logging | `morgan` (dev/combined by environment) |
| Auth | **Not implemented** — all endpoints are open |

---

## AI usage

Cursor was used for planning, implementation assistance, test generation, and documentation. Prompt history is in `ai-prompts/`. Generated code was reviewed before acceptance. See `candidate-info.md` for tool attribution.
