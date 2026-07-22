# Requirements Analysis

## Selected Project Option

**Support Ticket Management System**

A full-stack web application for internal support teams to create, track, update, and resolve support requests. The implementation uses a React frontend, an Express + TypeScript REST API, and MongoDB for persistence.

---

## My Understanding of the Problem

Organizations need a lightweight system to manage support tickets from creation through resolution. Users raise issues, support staff work on them, collaborators add comments, and tickets move through a controlled lifecycle.

The central business rule is a **backend-enforced ticket status state machine**. Status cannot be set arbitrarily on create or update; only predefined transitions are allowed, and invalid moves must be rejected by the API regardless of frontend behavior.

The application must persist all data in MongoDB so tickets, users, and comments remain available after application restarts.

**Authentication was intentionally not implemented.** It is optional Stretch functionality in the assignment brief. Without auth, the UI selects default user identities for `createdBy`, `changedBy`, and comment authorship. All API endpoints are currently open.

---

## Functional Requirements

Requirements below reflect what is **actually implemented** in this repository.

### 1. User Management

Users represent people who create tickets, are assigned to tickets, post comments, and perform status changes.

#### User entity

| Field | Description |
|---|---|
| `_id` | Unique MongoDB identifier |
| `name` | Display name (required, max 100 characters) |
| `email` | Unique email address (required, validated) |
| `role` | One of `Admin`, `Support`, `User` |
| `createdAt` / `updatedAt` | Automatic timestamps |

#### Backend API (`/api/users`)

| Method | Endpoint | Behaviour |
|---|---|---|
| `POST` | `/api/users` | Create a user |
| `GET` | `/api/users` | List users with optional `search`, `role`, `page`, `limit` |
| `GET` | `/api/users/:id` | Get one user |
| `PUT` | `/api/users/:id` | Update name, email, and/or role |
| `DELETE` | `/api/users/:id` | Delete a user if not referenced elsewhere |

#### Frontend UI

| Route | Behaviour |
|---|---|
| `/users` | List users with loading, empty, and error states |
| `/users/create` | Create a new user |
| `/users/:id/edit` | Edit or delete an existing user |

#### Validation and rules

- Name, email, and role are required on create.
- Email must be valid and unique (duplicate returns `400`).
- Role must be `ADMIN`, `SUPPORT`, or `USER` in requests (stored as `Admin`, `Support`, `User`).
- A user cannot be deleted while referenced by tickets (`createdBy`, `assignedTo`), comments, or status history.

#### Seed data

`npm run seed` in `backend/` inserts sample users (Admin, Support agent, Alice, Bob). The script is idempotent and removes prior seed records before re-inserting.

---

### 2. Ticket Management

#### Ticket entity

| Field | Description |
|---|---|
| `_id` | Unique identifier |
| `title` | Short summary (required, 5–200 characters) |
| `description` | Detailed issue text (required, max 5000 characters) |
| `priority` | `Low`, `Medium`, or `High` |
| `status` | Current lifecycle status (defaults to `Open` on create) |
| `assignedTo` | Optional reference to a `User` |
| `createdBy` | Required reference to creating `User` |
| `createdAt` / `updatedAt` | Automatic timestamps |

#### Backend API (`/api/tickets`)

| Method | Endpoint | Behaviour |
|---|---|---|
| `POST` | `/api/tickets` | Create a ticket (status always `Open`; `status` in body is rejected) |
| `GET` | `/api/tickets` | List tickets with optional `search`, `status`, `priority`, `page`, `limit` |
| `GET` | `/api/tickets/:id` | Get one ticket with populated creator and assignee |
| `PUT` | `/api/tickets/:id` | Update `title`, `description`, `priority`, and/or `assignedTo` (not `status`) |
| `PATCH` | `/api/tickets/:id/status` | Change status via the state machine; requires `changedBy` |
| `DELETE` | `/api/tickets/:id` | Delete ticket and its comments and status history (transactional) |

#### Frontend UI

| Route | Behaviour |
|---|---|
| `/tickets` | List tickets with search (title/description) and status filter |
| `/tickets/create` | Create a ticket (title, description, priority) |
| `/tickets/:id` | View ticket details, edit fields, change status, add comments, delete ticket |

#### Ticket creation

- Required: title, description, priority, `createdBy`.
- Optional: `assignedTo` (API only; create form does not expose assignee).
- New tickets always start as `Open`.
- `createdBy` must reference an existing user.

#### Ticket listing

The list page shows:

- Title (linked to details)
- Description excerpt
- Priority and status badge
- Creation timestamp

Loading, empty, error, and in-flight refetch states are handled. Search is debounced (300 ms). Status filter supports all five statuses plus “All statuses”.

The list does **not** currently display assignee on each card (assignee is shown on the detail page).

#### Ticket details

Displays:

- Title, description, priority, status
- Creator and assignee (or “Unassigned”)
- Created and updated timestamps
- Inline edit mode for title, description, priority, and assignee
- Status change form (only allowed next statuses)
- Comments section
- Delete action with confirmation

#### Ticket updates

- Editable via UI: title, description, priority, assignee (including unassign).
- Client-side validation mirrors backend limits (shared constants in `shared/ticketValidation.ts`).
- API field errors are mapped to form fields; generic errors show as page-level messages.
- `status` cannot be changed through `PUT`; use `PATCH /status`.

#### Identity selection without authentication

Because there is no login:

- **Create ticket:** `useCreateTicket` picks the first `User`-role user (or first available user) as `createdBy`.
- **Status change:** `useTicketDetails` picks the first `Support` user, else `Admin`, else ticket creator, else first user as `changedBy`.
- **Comments:** `useTicketComments` prefers the ticket creator as `createdBy`, else first `User`-role user.

---

### 3. Ticket Status State Machine

Statuses: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`.

Canonical transition rules live in `shared/statusTransitions.ts` and are used by both backend and frontend.

#### Allowed transitions

```
Open ──────────────► In Progress ──────► Resolved ──────► Closed
  │                      │
  └──────► Cancelled ◄───┘
```

| From | To |
|---|---|
| Open | In Progress, Cancelled |
| In Progress | Resolved, Cancelled |
| Resolved | Closed |
| Closed | *(none — terminal)* |
| Cancelled | *(none — terminal)* |

#### Enforcement

- Transition logic runs in `ticket.service.ts` (`updateTicketStatus`).
- Invalid transitions return `400` with a field error on `status`.
- Valid transitions run in a **MongoDB transaction** that updates the ticket and appends a `StatusHistory` record (`fromStatus`, `toStatus`, `changedBy`, `createdAt`).
- Frontend `TicketStatusForm` only offers allowed next statuses from the shared map.
- Status cannot be set on ticket create or `PUT`.

#### Invalid transitions (examples)

All transitions not listed above are rejected, including:

- Open → Resolved, Open → Closed
- In Progress → Open
- Resolved → Open, Resolved → In Progress, Resolved → Cancelled
- Closed → any status
- Cancelled → any status

---

### 4. Comments

Comments provide discussion on a ticket.

#### Comment entity

| Field | Description |
|---|---|
| `_id` | Unique identifier |
| `ticketId` | Parent ticket |
| `message` | Comment text (required, max 2000 characters) |
| `createdBy` | Authoring user |
| `createdAt` | Timestamp |

#### Backend API (`/api/tickets/:ticketId/comments`)

| Method | Endpoint | Behaviour |
|---|---|---|
| `POST` | `/api/tickets/:ticketId/comments` | Add a comment |
| `GET` | `/api/tickets/:ticketId/comments` | List comments for a ticket (paginated) |

#### Frontend

- Comment list on ticket details (author name, message, timestamp).
- Comment form with validation, submit loading, success message, and field-level errors.
- Empty or whitespace-only messages are rejected.

---

### 5. Search and Filtering

#### Tickets (implemented in UI)

- **Search:** case-insensitive match on `title` and `description` (backend uses escaped regex).
- **Status filter:** exact match on stored status value (e.g. `In Progress`).
- Combined search + status filter is supported.

#### Tickets (API only — not exposed in UI)

- **Priority filter:** `?priority=High` (and other stored values).
- **Pagination:** `page` (default 1) and `limit` (default 20, max 100).

#### Users (API only — not exposed in UI)

- Search by name or email.
- Filter by role.
- Pagination.

---

### 6. API Error Handling

Errors use a consistent JSON shape:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "title", "message": "Title is required" }
  ]
}
```

Validation middleware, service-layer business rules, and `404` responses all return field-level `{ field, message }` objects where applicable.

---

### 7. Health and Operations

| Endpoint | Purpose |
|---|---|
| `GET /api/health` | Returns API health status |

| Script / asset | Purpose |
|---|---|
| `docker compose up -d mongodb` | Local MongoDB with persistent volume |
| `npm run seed` | Load sample users, tickets, comments, and status history |
| `npm test` (backend) | Integration tests against in-memory MongoDB replica set |

---

## Non-Functional Requirements

### Persistence

- MongoDB is the system of record via Mongoose ODM.
- Connection configured through `MONGO_URI` environment variable.
- Data survives backend restarts when MongoDB remains running (Docker volume or external instance).

### Reliability and data integrity

- Status updates and ticket deletes use **MongoDB transactions** to keep ticket state and related records consistent.
- Ticket delete removes associated comments and status history in the same transaction.
- User delete is blocked when references exist.

### Validation

- Backend validates all write operations (`express-validator` + service-layer checks).
- Frontend performs client-side validation for ticket forms using shared length constants.
- Invalid requests return `400` with structured field errors.

### Testability

- **65 backend integration tests** across ticket, user, comment, and status-transition suites.
- Tests cover valid/invalid status transitions, CRUD flows, search/filter, validation failures, and transactional behaviour.
- Tests run without a local MongoDB instance (`MongoMemoryReplSet`).

### Maintainability

- Shared business rules in `shared/statusTransitions.ts` and `shared/ticketValidation.ts`.
- Layered backend: routes → validators → controllers → services → models.
- API contract documented in `api-contract.md`; schema in `data-model.md`.

### Usability

- Loading, empty, error, and success feedback on primary UI flows.
- Retry actions on failed list loads.
- Debounced search to reduce unnecessary API calls.
- Accessible form states (`aria-invalid`, `role="alert"`).

### Security (current scope)

- No authentication or authorization middleware.
- CORS enabled for local development.
- Input validation and MongoDB ObjectId checks on route parameters.
- Search input escaped before regex use.

### Performance (pragmatic)

- Paginated list endpoints (default page size 20).
- Indexed fields on tickets (`status`, `priority`, `assignedTo`, `createdBy`) and related collections.

---

## Assumptions

1. **Single-tenant internal tool** — all users are trusted; no multi-tenant isolation is required.
2. **No authentication for Core scope** — identity fields (`createdBy`, `changedBy`) are supplied by the client; the UI picks reasonable defaults.
3. **English-only UI** — no internationalization.
4. **Small to medium data volume** — pagination defaults are sufficient; no advanced indexing strategy beyond schema indexes.
5. **MongoDB availability** — the API requires a running MongoDB instance (local Docker, local install, or Atlas).
6. **Manual user management is acceptable** — users can be seeded and managed through the UI without SSO or directory integration.
7. **Status history is an audit trail** — records are written on every valid transition but are not exposed through a dedicated API endpoint or UI timeline.
8. **Roles are informational** — `Admin`, `Support`, and `User` affect UI defaults for actor selection but do not gate API access.

---

## Clarifications / Questions for a Product Owner

1. **Authentication** — When should user login be added? Should all actions (`createdBy`, `changedBy`, comments) be tied to the authenticated session instead of client-supplied IDs?
2. **Authorization** — Should roles restrict who can change status, assign tickets, or delete records?
3. **Assignment policy** — Must a ticket have an assignee before moving to `In Progress`, or is unassigned → `In Progress` acceptable (currently allowed)?
4. **Status history visibility** — Should users see a status change timeline on the ticket detail page?
5. **Ticket list content** — Should the list show assignee and/or creator, not just title, priority, status, and date?
6. **Priority filter** — The API supports priority filtering; should the UI expose it?
7. **Pagination** — Should the UI include page controls, or is loading the first page (up to 20 items) sufficient?
8. **Ticket creation** — Should users pick creator and optional assignee at creation time instead of automatic defaults?
9. **User deletion** — Is hard delete correct, or should users be deactivated while preserving referential integrity?
10. **Comment editing** — Are comments append-only forever, or should edit/delete be supported?
11. **Notifications** — Are email or in-app alerts needed when tickets are assigned or status changes?
12. **Concurrent edits** — How should conflicting simultaneous updates to the same ticket be handled?

---

## Edge Cases

### Status state machine

| Scenario | Expected behaviour (implemented) |
|---|---|
| Direct `status` on `POST /api/tickets` | Rejected with `400` |
| `status` in `PUT /api/tickets/:id` | Rejected; must use `PATCH /status` |
| Skip lifecycle (e.g. Open → Closed) | Rejected |
| Reverse transition (e.g. Resolved → In Progress) | Rejected |
| Change status on Closed or Cancelled ticket | No options in UI; API rejects invalid transition |
| Invalid `ticketId` or `changedBy` | `400` or `404` as appropriate |

### Tickets

| Scenario | Expected behaviour (implemented) |
|---|---|
| Title shorter than 5 characters | Rejected (client and server) |
| Title longer than 200 characters | Rejected |
| Description longer than 5000 characters | Rejected |
| `createdBy` or `assignedTo` references missing user | `404` |
| `PUT` with empty body | Rejected (`400`) |
| `assignedTo: null` on update | Unassigns ticket |
| Delete ticket | Removes ticket, its comments, and status history atomically |
| Search with regex special characters | Treated as literal text (escaped) |
| Invalid status filter value | `400` with field error on `status` |
| No users in database | Create-ticket UI shows error; cannot submit |

### Users

| Scenario | Expected behaviour (implemented) |
|---|---|
| Duplicate email on create | `400` (`Duplicate value`) |
| Invalid email format | `400` with field error |
| Invalid role | `400` with field error |
| Delete user referenced by tickets/comments/history | `400` — cannot delete |
| `PUT` with empty body | Rejected (`400`) |

### Comments

| Scenario | Expected behaviour (implemented) |
|---|---|
| Empty or whitespace-only message | Rejected |
| Message longer than 2000 characters | Rejected |
| Comment on non-existent ticket | `404` |
| Missing `createdBy` | `400` |
| Invalid `ticketId` format | `400` |

### Frontend / identity (no auth)

| Scenario | Expected behaviour (implemented) |
|---|---|
| No seeded users | Ticket creation and comments fail gracefully with error messages |
| Support user absent | Status change falls back to Admin, then creator, then first user |
| User refreshes during edit | Form resets from latest fetched ticket data |

### Infrastructure

| Scenario | Expected behaviour (implemented) |
|---|---|
| MongoDB unavailable | API fails to start or returns `500` on requests |
| Backend restart | Persisted data remains in MongoDB |
| Unknown frontend route | Redirects to `/tickets` |

---

## Out of Scope (Implemented vs Not)

| Area | Status |
|---|---|
| User login / sessions / JWT | **Not implemented** (optional Stretch) |
| Role-based API authorization | **Not implemented** |
| Status history UI / read API | **Not implemented** (written on change only) |
| Priority filter in UI | **Not implemented** (API supports it) |
| Pagination controls in UI | **Not implemented** (API supports it) |
| User search/filter in UI | **Not implemented** (API supports it) |
| Assignee on ticket create form | **Not implemented** (API supports optional `assignedTo`) |
| Comment edit/delete | **Not implemented** |
| Email notifications | **Not implemented** |
