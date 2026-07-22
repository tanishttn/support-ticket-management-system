# Technical Specification — Support Ticket Management System (Core)

Concise Core specification aligned with the **assignment requirements** and the **implemented** codebase. Stretch features (notably authentication) are excluded unless noted.

**Related docs:** `api-contract.md`, `data-model.md`, `ui-flow.md`, `acceptance-criteria.md`

---

## Problem statement

Internal teams need a lightweight system to **create, track, update, and resolve** support requests. Tickets move through a controlled lifecycle; collaborators add comments; staff search and filter open work.

The non-negotiable business rule: **ticket status cannot be changed arbitrarily**. Only predefined transitions are allowed, enforced by the **backend** so invalid changes fail even if the UI is bypassed.

Data must **persist in MongoDB** across application restarts.

**Authentication is out of scope for Core** (optional Stretch). The API is open; clients supply `createdBy`, `changedBy`, and comment author IDs. The UI selects default users from the seeded user list.

---

## Functional requirements (Core)

### Tickets

| Capability | Requirement |
|---|---|
| Create | Title, description, priority, `createdBy`; default status `Open` |
| List | All tickets; optional search and status filter; pagination on API |
| Read | Single ticket with creator and assignee populated |
| Update | Title, description, priority, assignee (including unassign); **not** status via PUT |
| Status change | Only via dedicated status endpoint; state machine enforced |
| Delete | Remove ticket and related comments/status history |
| Comments | Add and list comments per ticket |

### Users

| Capability | Requirement |
|---|---|
| Exist | Users required as creators, assignees, comment authors, status actors |
| Seed | Sample users loadable via `npm run seed` |
| API | Full user CRUD (implemented; Core minimum is seeded users + references) |

### Frontend (Core)

| Screen | Requirement |
|---|---|
| Ticket list | Cards with title, description, priority, status, date; loading/empty/error |
| Search | Keyword search on title/description (debounced) |
| Status filter | Dropdown filter by status |
| Create ticket | Form with validation; navigates to details on success |
| Ticket details | Full fields, creator, assignee, comments, inline edit, status change |
| Error display | Inline field and page errors (no auth gate) |

User management UI (`/users`) exists but is **not required** for Core acceptance.

---

## Entities

### User

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `name` | string | yes | max 100 |
| `email` | string | yes | unique, lowercase |
| `role` | enum | yes | `Admin`, `Support`, `User` |
| `createdAt`, `updatedAt` | Date | auto | |

### Ticket

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `title` | string | yes | 5–200 chars (min via API validator) |
| `description` | string | yes | max 5000 |
| `priority` | enum | yes | `Low`, `Medium`, `High` |
| `status` | enum | yes | default `Open` |
| `assignedTo` | ObjectId → User | no | `null` = unassigned |
| `createdBy` | ObjectId → User | yes | |
| `createdAt`, `updatedAt` | Date | auto | |

### Comment

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `ticketId` | ObjectId → Ticket | yes | |
| `message` | string | yes | max 2000 |
| `createdBy` | ObjectId → User | yes | |
| `createdAt` | Date | auto | no `updatedAt` |

### StatusHistory (audit)

| Field | Type | Required | Notes |
|---|---|---|---|
| `ticketId` | ObjectId → Ticket | yes | |
| `fromStatus` | enum | no | set on successful transition |
| `toStatus` | enum | yes | |
| `changedBy` | ObjectId → User | yes | |
| `createdAt` | Date | auto | write-only from API; no read endpoint |

**References:** Mongoose `ref` + `ObjectId`; referential checks in services, not DB foreign keys.

---

## API behavior

**Base:** `http://localhost:5000/api` · JSON · `{ success, data }` or `{ success, message, errors }`

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Liveness |
| `POST` | `/users` | Create user |
| `GET` | `/users` | List (+ `search`, `role`, pagination) |
| `GET` | `/users/:id` | Get user |
| `PUT` | `/users/:id` | Update user |
| `DELETE` | `/users/:id` | Delete if unreferenced |
| `POST` | `/tickets` | Create (`Open`; reject `status` in body) |
| `GET` | `/tickets` | List (+ `search`, `status`, `priority`, pagination) |
| `GET` | `/tickets/:id` | Get one (populated `createdBy`, `assignedTo`) |
| `PUT` | `/tickets/:id` | Update fields; reject `status` in body |
| `PATCH` | `/api/tickets/:id/status` | State machine transition + history |
| `DELETE` | `/api/tickets/:id` | Transactional cascade delete |
| `POST` | `/tickets/:ticketId/comments` | Create comment |
| `GET` | `/tickets/:ticketId/comments` | List comments (paginated) |

**Architecture:** `routes` → `express-validator` → `controllers` → `services` → `models`

**Request enums:** Bodies accept uppercase (`HIGH`, `IN_PROGRESS`); stored as `High`, `In Progress`, etc.

**Filter query params:** Use **stored** values (`Open`, `In Progress`, not `OPEN`).

**Pagination:** `page` (default 1), `limit` (default 20, max 100).

**Identity:** No auth middleware; `createdBy`, `changedBy`, comment `createdBy` required in request bodies where applicable.

---

## State machine

**Source:** `shared/statusTransitions.ts` (backend + frontend)

| From | To |
|---|---|
| Open | In Progress, Cancelled |
| In Progress | Resolved, Cancelled |
| Resolved | Closed |
| Closed | — |
| Cancelled | — |

**Rules:**

- Status set only via `PATCH /tickets/:id/status` with `{ status, changedBy }`.
- Invalid transition → `400`, `message: "Invalid status transition"`, `errors[].field: "status"`.
- Valid transition runs in a **MongoDB transaction**: update ticket + insert `StatusHistory`.
- Failed transition leaves status and history unchanged.
- Frontend dropdown shows only `getAllowedNextStatuses(current)`.

---

## Validation

### Shared constants (`shared/ticketValidation.ts`)

| Rule | Value |
|---|---|
| Title min / max | 5 / 200 |
| Description max | 5000 |
| Comment message max | 2000 |

### Layers

1. **HTTP** — `express-validator` on routes (required fields, lengths, enums, ObjectIds).
2. **Mongoose** — schema required/enum/maxlength/unique email on save.
3. **Service** — user/ticket existence, transition validity, empty PUT body, invalid filters, user delete references.

### Ticket-specific

- Create/PUT: `status` field rejected (custom validator messages).
- PUT assignee: valid user id or `null` / `""` to unassign.
- List: invalid `status` or `priority` filter → `400`.

### Frontend (UX)

- `validateTicketFields()` before ticket submit; API errors via `mapApiFieldErrors()`.
- Empty comment rejected client-side before POST.

Backend validation is **authoritative**.

---

## Error handling

**Shape (all errors):**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "title", "message": "..." }]
}
```

| Source | Typical status |
|---|---|
| `express-validator` | `400` — `Validation failed` |
| `ServiceError` | `400` / `404` — business rules |
| Duplicate email | `400` — `Duplicate value` |
| Not found | `404` |
| Unhandled | `500` — `Internal server error` |
| Unknown route | `404` — `Route not found` |

Frontend: `ApiError` + `getErrorMessage()`; field errors on forms; list/detail retry buttons where implemented.

---

## Search and filter

### Tickets (`GET /api/tickets`)

| Param | Behaviour |
|---|---|
| `search` | Case-insensitive substring on **title OR description**; regex input escaped |
| `status` | Exact match: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |
| `priority` | Exact match: `Low`, `Medium`, `High` (API only; UI does not expose priority filter) |
| Combined | Search and filters are ANDed |

### Users (`GET /api/users`)

| Param | Behaviour |
|---|---|
| `search` | Name or email (case-insensitive, escaped regex) |
| `role` | `Admin`, `Support`, `User` |

### UI

- Ticket list: search input + status dropdown; **300 ms debounce** before refetch.
- Refetch keeps list visible with “Updating results...” indicator.

---

## Persistence

| Item | Detail |
|---|---|
| Database | MongoDB via `MONGO_URI` |
| ODM | Mongoose 9 |
| Local setup | Docker Compose (`docker-compose.yml`) or external URI |
| Seed | `npm run seed` — idempotent sample data |
| Timestamps | `User`/`Ticket`: `createdAt` + `updatedAt`; `Comment`/`StatusHistory`: `createdAt` only |
| Ticket delete | Transaction: delete comments, status history, then ticket |
| User delete | Blocked if referenced by tickets, comments, or status history |
| Restart | Data survives backend restart when MongoDB remains running |

---

## Testing requirements

| Requirement | Implementation |
|---|---|
| Integration tests | Jest + Supertest + `MongoMemoryReplSet` (`backend/tests/`) |
| Valid transitions | Table-driven cases in `ticket.test.ts` |
| Invalid transitions | Rejected with unchanged DB status/history |
| Ticket CRUD + search/filter | `ticket.test.ts` |
| Comments | `comment.test.ts` |
| Users | `user.test.ts` |
| Shared transition sync | `statusTransitions.test.ts` |
| Run | `cd backend && npm test` (65 tests as of last verified run) |

**Not required for Core:** frontend unit/E2E tests, manual restart persistence in CI.

**Verification checklist:** `acceptance-criteria.md` (API items largely verified; UI items implemented but not auto-tested).

---

## Out of scope (Core)

| Feature | Status |
|---|---|
| Authentication / authorization | Stretch — not implemented |
| Status history read API / UI | Not implemented |
| Email notifications | Not implemented |
| Priority filter in UI | Not implemented |
| Pagination controls in UI | Not implemented |
| Comment edit/delete | Not implemented |

---

## Stack summary

| Layer | Choice |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router |
| Backend | Express 5, TypeScript, Mongoose |
| Shared | `shared/statusTransitions.ts`, `shared/ticketValidation.ts` |
| Tests | Jest, ts-jest, Supertest, mongodb-memory-server |
