# API Contract

Documentation for the **Support Ticket Management System** REST API, derived from the implemented backend (`backend/src/`).

**Base URL:** `http://localhost:5000` (port configurable via `PORT` in `backend/.env`)

**API prefix:** `/api`

All JSON responses use `Content-Type: application/json` unless noted. There is **no authentication**; all endpoints are open.

---

## Conventions

### Success response — single resource

```json
{
  "success": true,
  "data": {}
}
```

### Success response — paginated list

Used by `GET /api/users`, `GET /api/tickets`, and `GET /api/tickets/:ticketId/comments`.

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 42,
    "totalPages": 3
  }
}
```

### Error response

All errors use the same shape. Every entry in `errors` is a **field object** (`{ field, message }`). String-only errors from internal code are normalized to `field: "unknown"`.

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "title",
      "message": "Title must be between 5 and 200 characters"
    }
  ]
}
```

### HTTP status codes

| Code | Usage |
|---|---|
| `200` | Successful `GET`, `PUT`, or `PATCH` |
| `201` | Successful `POST` (resource created) |
| `204` | Successful `DELETE` (empty body) |
| `400` | Validation failure, bad request, or business rule violation |
| `404` | Resource or route not found |
| `500` | Unhandled server error |

### Pagination query parameters

Parsed by `getPaginationParams()` (`backend/src/utils/paginationHelpers.ts`):

| Parameter | Type | Default | Max | Behaviour |
|---|---|---|---|---|
| `page` | integer | `1` | — | 1-based. Non-numeric or `< 1` → `1` |
| `limit` | integer | `20` | `100` | Non-numeric or `< 1` → `20`. Values above `100` are capped at `100` |

### Request body enum normalization

`express-validator` sanitizers convert uppercase request enums to stored MongoDB values **before** the controller runs:

| Request value | Stored value |
|---|---|
| `ADMIN`, `SUPPORT`, `USER` | `Admin`, `Support`, `User` |
| `LOW`, `MEDIUM`, `HIGH` | `Low`, `Medium`, `High` |
| `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `CANCELLED` | `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |

### Filter query parameters (stored values)

`search`, `status`, `priority`, and `role` filters use **stored** enum strings (e.g. `Open`, `In Progress`, `High`, `Admin`), not uppercase request-body enums.

### Populated references

On ticket and comment responses:

- `createdBy` → `{ _id, name, email, role }`
- `assignedTo` → `{ _id, name, email, role }` or `null`

### Search behaviour

Implemented in `buildSearchRegex()` (`backend/src/utils/searchHelpers.ts`):

- Input is trimmed and regex-special characters are escaped.
- Match is **case-insensitive** (`i` flag).
- For tickets: `search` matches **title OR description** (`$or`).
- For users: `search` matches **name OR email** (`$or`).
- When combined with filters (`status`, `priority`, `role`), search and filters are **AND**ed together.

---

## API flow

```mermaid
flowchart LR
    Client[Client]

    subgraph Health
        H1[GET /api/health]
    end

    subgraph Users
        U1[POST /api/users]
        U2[GET /api/users]
        U3[GET /api/users/:id]
        U4[PUT /api/users/:id]
        U5[DELETE /api/users/:id]
    end

    subgraph Tickets
        T1[POST /api/tickets]
        T2[GET /api/tickets]
        T3[GET /api/tickets/:id]
        T4[PUT /api/tickets/:id]
        T5[PATCH /api/tickets/:id/status]
        T6[DELETE /api/tickets/:id]
    end

    subgraph Comments
        C1[POST /api/tickets/:ticketId/comments]
        C2[GET /api/tickets/:ticketId/comments]
    end

    Client --> H1
    Client --> U1 & U2 & U3 & U4 & U5
    Client --> T1 & T2 & T3 & T4 & T5 & T6
    Client --> C1 & C2
```

**Route mounting** (`backend/src/app.ts`):

- `/api/health` — inline handler
- `/api/users` — `user.routes.ts`
- `/api/tickets` — `ticket.routes.ts` (comments nested at `/:ticketId/comments`)

---

## Endpoint summary

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/users` | Create user |
| `GET` | `/api/users` | List users (search, role filter, pagination) |
| `GET` | `/api/users/:id` | Get user by ID |
| `PUT` | `/api/users/:id` | Update user |
| `DELETE` | `/api/users/:id` | Delete user |
| `POST` | `/api/tickets` | Create ticket |
| `GET` | `/api/tickets` | List tickets (search, status/priority filter, pagination) |
| `GET` | `/api/tickets/:id` | Get ticket by ID |
| `PUT` | `/api/tickets/:id` | Update ticket fields (not status) |
| `PATCH` | `/api/tickets/:id/status` | Change status via state machine |
| `DELETE` | `/api/tickets/:id` | Delete ticket and related data |
| `POST` | `/api/tickets/:ticketId/comments` | Create comment |
| `GET` | `/api/tickets/:ticketId/comments` | List comments for a ticket |

---

## Health

### `GET /api/health`

| | |
|---|---|
| **Purpose** | Verify the API server is running |
| **Path params** | None |
| **Query params** | None |
| **Request body** | None |

**Success — `200 OK`**

```json
{
  "success": true,
  "data": {
    "message": "Server is running"
  }
}
```

**Error responses:** None defined for this endpoint.

**Validation rules:** None.

---

## User APIs

### `POST /api/users`

| | |
|---|---|
| **Purpose** | Create a new user |
| **Path params** | None |
| **Query params** | None |

**Request body**

```json
{
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "role": "USER"
}
```

**Success — `201 Created`**

```json
{
  "success": true,
  "data": {
    "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
    "name": "Alice Johnson",
    "email": "alice@example.com",
    "role": "User",
    "createdAt": "2026-07-20T10:00:00.000Z",
    "updatedAt": "2026-07-20T10:00:00.000Z"
  }
}
```

**Validation rules** (`createUserValidation`)

| Field | Rules |
|---|---|
| `name` | Required; trimmed; max 100 characters |
| `email` | Required; valid email; normalized (lowercase) |
| `role` | Required; one of `ADMIN`, `SUPPORT`, `USER` (sanitized to stored role) |

**Error responses**

| Status | `message` (typical) | Condition |
|---|---|---|
| `400` | `Validation failed` | Missing or invalid fields (see `errors[].field`) |
| `400` | `Duplicate value` | Email already exists (`errors[].field`: `email`) |
| `500` | `Internal server error` | Unhandled exception |

**Example validation error — `400`**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Email must be valid" }
  ]
}
```

---

### `GET /api/users`

| | |
|---|---|
| **Purpose** | List users with optional search, role filter, and pagination |
| **Path params** | None |

**Query parameters**

| Parameter | Required | Description |
|---|---|---|
| `search` | No | Case-insensitive partial match on `name` or `email` (regex-escaped) |
| `role` | No | Exact match: `Admin`, `Support`, or `User` |
| `page` | No | Page number (default `1`) |
| `limit` | No | Page size (default `20`, max `100`) |

**Request body:** None

**Example:** `GET /api/users?search=alice&role=Admin&page=1&limit=20`

**Success — `200 OK`**

```json
{
  "success": true,
  "data": [
    {
      "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "role": "Admin",
      "createdAt": "2026-07-20T10:00:00.000Z",
      "updatedAt": "2026-07-20T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

Results sorted by `createdAt` descending.

**Validation rules:** None at HTTP layer. Invalid `role` filter rejected in service.

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Invalid role filter` | `role` not in `Admin`, `Support`, `User` |
| `500` | `Internal server error` | Unhandled exception |

**Example — `400`**

```json
{
  "success": false,
  "message": "Invalid role filter",
  "errors": [
    { "field": "role", "message": "Role must be one of: Admin, Support, User" }
  ]
}
```

---

### `GET /api/users/:id`

| | |
|---|---|
| **Purpose** | Retrieve a single user by ID |

**Path parameters**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

**Query params / body:** None

**Success — `200 OK`**

```json
{
  "success": true,
  "data": {
    "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
    "name": "Alice Johnson",
    "email": "alice@example.com",
    "role": "Admin",
    "createdAt": "2026-07-20T10:00:00.000Z",
    "updatedAt": "2026-07-20T10:00:00.000Z"
  }
}
```

**Validation rules** (`userIdParamValidation`)

| Parameter | Rules |
|---|---|
| `id` | Valid MongoDB ObjectId |

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Validation failed` | Invalid `id` format |
| `404` | `User not found` | No user with that `id` |
| `500` | `Internal server error` | Unhandled exception |

**Example — `404`**

```json
{
  "success": false,
  "message": "User not found",
  "errors": [
    { "field": "id", "message": "No user found with the provided id" }
  ]
}
```

---

### `PUT /api/users/:id`

| | |
|---|---|
| **Purpose** | Update an existing user (partial update) |

**Path parameters**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

**Request body** — at least one field required:

```json
{
  "name": "Alice J. Johnson",
  "email": "alice.j@example.com",
  "role": "SUPPORT"
}
```

**Success — `200 OK`**

Returns the updated user document (same shape as `GET /api/users/:id`).

**Validation rules**

| Layer | Rules |
|---|---|
| `updateUserValidation` | `id` valid ObjectId; optional `name` (non-empty, max 100), `email` (valid), `role` (`ADMIN`/`SUPPORT`/`USER`) |
| Controller | At least one of `name`, `email`, `role` must be present in body |
| Service | At least one field in update payload; `runValidators: true` on save |

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Validation failed` | Invalid fields or empty body |
| `400` | `No valid fields provided for update` | Service received empty update (defensive) |
| `400` | `Duplicate value` | Email conflict |
| `404` | `User not found` | User does not exist |
| `500` | `Internal server error` | Unhandled exception |

**Example — empty body `400`**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "unknown", "message": "Provide at least one of: name, email, role" }
  ]
}
```

---

### `DELETE /api/users/:id`

| | |
|---|---|
| **Purpose** | Delete a user if not referenced elsewhere |

**Path parameters**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

**Request body:** None

**Success — `204 No Content`** (empty body)

**Validation rules** (`userIdParamValidation`)

| Parameter | Rules |
|---|---|
| `id` | Valid MongoDB ObjectId |

**Business rules** (`user.service.ts`)

Deletion is blocked if the user is referenced as:

- `Ticket.createdBy`
- `Ticket.assignedTo`
- `Comment.createdBy`
- `StatusHistory.changedBy`

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Validation failed` | Invalid `id` format |
| `400` | `User cannot be deleted` | User has references |
| `404` | `User not found` | User does not exist |
| `500` | `Internal server error` | Unhandled exception |

**Example — referenced user `400`**

```json
{
  "success": false,
  "message": "User cannot be deleted",
  "errors": [
    {
      "field": "unknown",
      "message": "User is referenced by tickets, comments, or status history"
    }
  ]
}
```

---

## Ticket APIs

### `POST /api/tickets`

| | |
|---|---|
| **Purpose** | Create a support ticket (status always `Open`) |
| **Path params** | None |
| **Query params** | None |

**Request body**

```json
{
  "title": "Unable to login",
  "description": "Login page throws error after password reset",
  "priority": "HIGH",
  "createdBy": "64f1a2b3c4d5e6f7a8b9c0d1",
  "assignedTo": "64f1a2b3c4d5e6f7a8b9c0d2"
}
```

| Field | Required | Notes |
|---|---|---|
| `title` | Yes | 5–200 characters |
| `description` | Yes | Max 5000 characters |
| `priority` | Yes | `LOW`, `MEDIUM`, or `HIGH` |
| `createdBy` | Yes | Valid user ObjectId; user must exist |
| `assignedTo` | No | Valid user ObjectId; user must exist if provided. Omitted → `null` |
| `status` | No | **Must not be set.** Any non-empty value is rejected |

**Success — `201 Created`**

```json
{
  "success": true,
  "data": {
    "_id": "64f1a2b3c4d5e6f7a8b9c0d3",
    "title": "Unable to login",
    "description": "Login page throws error after password reset",
    "priority": "High",
    "status": "Open",
    "assignedTo": {
      "_id": "64f1a2b3c4d5e6f7a8b9c0d2",
      "name": "Support Agent",
      "email": "support@example.com",
      "role": "Support"
    },
    "createdBy": {
      "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "role": "User"
    },
    "createdAt": "2026-07-20T10:00:00.000Z",
    "updatedAt": "2026-07-20T10:00:00.000Z"
  }
}
```

Status defaults to `Open` via Mongoose schema (`Ticket` model); it is not accepted in the request body.

**Validation rules** (`createTicketValidation` + service)

| Field | Rules |
|---|---|
| `title` | Required; trimmed; length 5–200 (`shared/ticketValidation.ts`) |
| `description` | Required; trimmed; max 5000 |
| `priority` | Required; `LOW` / `MEDIUM` / `HIGH` |
| `status` | Rejected if provided (non-null, non-empty) |
| `createdBy` | Required; valid ObjectId; user must exist |
| `assignedTo` | Optional; valid ObjectId if provided; user must exist |

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Validation failed` | Invalid or missing fields |
| `400` | `Validation failed` | `status` present in body |
| `404` | `createdBy not found` / `assignedTo not found` | Referenced user missing |
| `500` | `Internal server error` | Unhandled exception |

**Example — status in create body `400`**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "status",
      "message": "Status cannot be set directly when creating a ticket"
    }
  ]
}
```

---

### `GET /api/tickets`

| | |
|---|---|
| **Purpose** | List tickets with optional search, status/priority filters, and pagination |
| **Path params** | None |

**Query parameters**

| Parameter | Required | Description |
|---|---|---|
| `search` | No | Case-insensitive match on **title or description** (regex-escaped) |
| `status` | No | Exact status filter: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |
| `priority` | No | Exact priority filter: `Low`, `Medium`, `High` |
| `page` | No | Page number (default `1`) |
| `limit` | No | Page size (default `20`, max `100`) |

**Request body:** None

**Examples**

```
GET /api/tickets
GET /api/tickets?search=login
GET /api/tickets?status=In%20Progress
GET /api/tickets?search=password%20reset&status=Open&priority=High&page=1&limit=20
```

**Filter combination:** `search`, `status`, and `priority` are combined with logical **AND**. Search uses `$or` on title/description; filters apply to the same query document.

**Success — `200 OK`**

```json
{
  "success": true,
  "data": [
    {
      "_id": "64f1a2b3c4d5e6f7a8b9c0d3",
      "title": "Unable to login",
      "description": "Login page throws error after password reset",
      "priority": "High",
      "status": "Open",
      "assignedTo": null,
      "createdBy": {
        "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
        "name": "Alice Johnson",
        "email": "alice@example.com",
        "role": "User"
      },
      "createdAt": "2026-07-20T10:00:00.000Z",
      "updatedAt": "2026-07-20T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

Results sorted by `createdAt` descending.

**Validation rules:** None at HTTP layer. Invalid filter values rejected in `buildTicketQuery()`.

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Invalid status filter` | Unknown `status` value |
| `400` | `Invalid priority filter` | Unknown `priority` value |
| `500` | `Internal server error` | Unhandled exception |

**Example — invalid status filter `400`**

```json
{
  "success": false,
  "message": "Invalid status filter",
  "errors": [
    {
      "field": "status",
      "message": "Status must be one of: Open, In Progress, Resolved, Closed, Cancelled"
    }
  ]
}
```

---

### `GET /api/tickets/:id`

| | |
|---|---|
| **Purpose** | Retrieve a single ticket by ID |

**Path parameters**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

**Query params / body:** None

**Success — `200 OK`**

Same ticket object as list items, with `createdBy` and `assignedTo` populated.

**Validation rules** (`ticketIdParamValidation` + service)

| Parameter | Rules |
|---|---|
| `id` | Valid MongoDB ObjectId |

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Validation failed` | Invalid `id` format |
| `400` | `Invalid ticket id` | Service `assertValidObjectId` failure |
| `404` | `Ticket not found` | No ticket with that `id` |
| `500` | `Internal server error` | Unhandled exception |

---

### `PUT /api/tickets/:id`

| | |
|---|---|
| **Purpose** | Update ticket **title**, **description**, **priority**, and/or **assignee**. Does **not** change status. |

**Path parameters**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

**Request body** — at least one field required:

```json
{
  "title": "Updated login issue",
  "description": "Updated description with more detail",
  "priority": "MEDIUM",
  "assignedTo": "64f1a2b3c4d5e6f7a8b9c0d2"
}
```

#### Reassignment behaviour

| `assignedTo` value | Effect |
|---|---|
| Valid user ObjectId | Assign ticket to that user (user must exist → else `404`) |
| `null` | Unassign ticket (`assignedTo` set to `null`) |
| `""` (empty string) | Unassign ticket (treated same as `null` in service) |
| Omitted | Assignee unchanged |

**Success — `200 OK`**

Returns updated ticket with populated `createdBy` and `assignedTo`.

**Validation rules**

| Layer | Rules |
|---|---|
| `updateTicketValidation` | `id` valid ObjectId; optional `title` (5–200), `description` (max 5000), `priority` (`LOW`/`MEDIUM`/`HIGH`), `assignedTo` (ObjectId or null) |
| `updateTicketValidation` | `status` in body rejected — must use `PATCH .../status` |
| Controller | At least one of `title`, `description`, `priority`, `assignedTo` must be present |
| Service | Only `title`, `description`, `priority`, `assignedTo` applied; `runValidators: true` |

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Validation failed` | Invalid fields, empty title/description, or `status` in body |
| `400` | `Validation failed` | No update fields in body (controller) |
| `404` | `Ticket not found` | Ticket does not exist |
| `404` | `assignedTo not found` | Assignee user does not exist |
| `500` | `Internal server error` | Unhandled exception |

**Example — status via PUT rejected `400`**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "status",
      "message": "Use PATCH /api/tickets/:id/status to update ticket status"
    }
  ]
}
```

**Example — unassign**

```json
PUT /api/tickets/:id
{ "assignedTo": null }
```

---

### `PATCH /api/tickets/:id/status`

| | |
|---|---|
| **Purpose** | Change ticket status via the enforced state machine and record audit history |

**Path parameters**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

**Request body**

```json
{
  "status": "IN_PROGRESS",
  "changedBy": "64f1a2b3c4d5e6f7a8b9c0d2"
}
```

| Field | Required | Rules |
|---|---|---|
| `status` | Yes | `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, or `CANCELLED` (sanitized to stored value) |
| `changedBy` | Yes | Valid user ObjectId; user must exist |

**Success — `200 OK`**

Returns updated ticket (populated `createdBy`, `assignedTo`). `updatedAt` reflects the save.

```json
{
  "success": true,
  "data": {
    "_id": "64f1a2b3c4d5e6f7a8b9c0d3",
    "title": "Unable to login",
    "description": "Login page throws error after password reset",
    "priority": "High",
    "status": "In Progress",
    "assignedTo": null,
    "createdBy": { "_id": "...", "name": "...", "email": "...", "role": "User" },
    "createdAt": "2026-07-20T10:00:00.000Z",
    "updatedAt": "2026-07-20T10:30:00.000Z"
  }
}
```

#### State machine (`shared/statusTransitions.ts`)

| Current status | Allowed next statuses |
|---|---|
| `Open` | `In Progress`, `Cancelled` |
| `In Progress` | `Resolved`, `Cancelled` |
| `Resolved` | `Closed` |
| `Closed` | *(none — terminal)* |
| `Cancelled` | *(none — terminal)* |

Any transition not listed above is rejected. Assignment is **not** required before moving to `In Progress`.

#### Transaction behaviour

`updateTicketStatus()` runs inside a **MongoDB transaction** (`session.withTransaction`):

1. Load ticket by `id`.
2. Validate transition with `isValidStatusTransition(current, requested)`.
3. Update `ticket.status` and save.
4. Insert `StatusHistory` document: `{ ticketId, fromStatus, toStatus, changedBy, createdAt }`.
5. Return populated ticket.

On invalid transition or missing ticket, the transaction rolls back — status and history remain unchanged.

> **Note:** `StatusHistory` is persisted but **not exposed** by any read API endpoint.

**Validation rules** (`updateTicketStatusValidation` + service)

| Field | Rules |
|---|---|
| `id` | Valid MongoDB ObjectId |
| `status` | Required; allowed uppercase enum values |
| `changedBy` | Required; valid ObjectId; user must exist |

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Validation failed` | Invalid `id`, missing/invalid `status` or `changedBy` |
| `400` | `Invalid status transition` | Transition not allowed (see state machine) |
| `404` | `Ticket not found` | Ticket does not exist |
| `404` | `changedBy not found` | User does not exist |
| `500` | `Internal server error` | Unhandled exception |

**Example — invalid transition `400`**

```json
{
  "success": false,
  "message": "Invalid status transition",
  "errors": [
    {
      "field": "status",
      "message": "Cannot transition from Open to Closed"
    }
  ]
}
```

On failure, the ticket status in the database is unchanged and no new `StatusHistory` row is added.

---

### `DELETE /api/tickets/:id`

| | |
|---|---|
| **Purpose** | Delete a ticket and all related comments and status history |

**Path parameters**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

**Request body:** None

**Success — `204 No Content`** (empty body)

**Transaction behaviour**

`deleteTicket()` runs in a MongoDB transaction:

1. Verify ticket exists.
2. `Comment.deleteMany({ ticketId })`
3. `StatusHistory.deleteMany({ ticketId })`
4. `Ticket.findByIdAndDelete(id)`

**Validation rules** (`ticketIdParamValidation`)

| Parameter | Rules |
|---|---|
| `id` | Valid MongoDB ObjectId |

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Validation failed` / `Invalid ticket id` | Invalid `id` format |
| `404` | `Ticket not found` | Ticket does not exist |
| `500` | `Internal server error` | Unhandled exception |

---

## Comment APIs

Comments are nested under tickets. Router: `ticket.routes.ts` mounts `comment.routes.ts` at `/:ticketId/comments` with `mergeParams: true`.

### `POST /api/tickets/:ticketId/comments`

| | |
|---|---|
| **Purpose** | Add a comment to a ticket |

**Path parameters**

| Parameter | Rules |
|---|---|
| `ticketId` | Required; valid MongoDB ObjectId; ticket must exist |

**Query params:** None

**Request body**

```json
{
  "message": "Looking into the issue",
  "createdBy": "64f1a2b3c4d5e6f7a8b9c0d1"
}
```

| Field | Required | Rules |
|---|---|---|
| `message` | Yes | Trimmed; non-empty; max 2000 characters |
| `createdBy` | Yes | Valid user ObjectId; user must exist |

**Success — `201 Created`**

```json
{
  "success": true,
  "data": {
    "_id": "64f1a2b3c4d5e6f7a8b9c0d4",
    "ticketId": "64f1a2b3c4d5e6f7a8b9c0d3",
    "message": "Looking into the issue",
    "createdBy": {
      "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "role": "User"
    },
    "createdAt": "2026-07-20T11:00:00.000Z"
  }
}
```

Comments have `createdAt` only (no `updatedAt`).

**Validation rules** (`createCommentValidation` + service)

| Field | Rules |
|---|---|
| `ticketId` | Valid ObjectId (path); ticket must exist |
| `message` | Required; trimmed; max 2000 |
| `createdBy` | Required; valid ObjectId; user must exist |

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Validation failed` | Invalid `ticketId`, empty `message`, missing `createdBy` |
| `404` | `Ticket not found` | `ticketId` does not exist (`errors[].field`: `ticketId`) |
| `404` | `createdBy not found` | Author user does not exist |
| `500` | `Internal server error` | Unhandled exception |

**Example — empty message `400`**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "message", "message": "Message is required" }
  ]
}
```

---

### `GET /api/tickets/:ticketId/comments`

| | |
|---|---|
| **Purpose** | List comments for a ticket (paginated) |

**Path parameters**

| Parameter | Rules |
|---|---|
| `ticketId` | Required; valid MongoDB ObjectId; ticket must exist |

**Query parameters**

| Parameter | Required | Description |
|---|---|---|
| `page` | No | Page number (default `1`) |
| `limit` | No | Page size (default `20`, max `100`) |

**Request body:** None

**Example:** `GET /api/tickets/64f1a2b3c4d5e6f7a8b9c0d3/comments?page=1&limit=20`

**Success — `200 OK`**

```json
{
  "success": true,
  "data": [
    {
      "_id": "64f1a2b3c4d5e6f7a8b9c0d4",
      "ticketId": "64f1a2b3c4d5e6f7a8b9c0d3",
      "message": "Looking into the issue",
      "createdBy": {
        "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
        "name": "Alice Johnson",
        "email": "alice@example.com",
        "role": "User"
      },
      "createdAt": "2026-07-20T11:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

Results sorted by `createdAt` **ascending** (oldest first). `createdBy` is populated.

**Validation rules** (`ticketIdParamValidation` + `assertTicketExists`)

| Parameter | Rules |
|---|---|
| `ticketId` | Valid ObjectId; ticket must exist |

**Error responses**

| Status | `message` | Condition |
|---|---|---|
| `400` | `Validation failed` | Invalid `ticketId` format |
| `404` | `Ticket not found` | Ticket does not exist |
| `500` | `Internal server error` | Unhandled exception |

---

## Unmatched routes

Handled by `notFoundHandler` (`backend/src/middlewares/notFound.middleware.ts`).

**Response — `404 Not Found`**

```json
{
  "success": false,
  "message": "Route not found",
  "errors": [
    {
      "field": "unknown",
      "message": "Cannot GET /api/unknown"
    }
  ]
}
```

---

## Global error handling

| Source | Handler | Result |
|---|---|---|
| `express-validator` | `handleValidationErrors` | `400`, `message: "Validation failed"` |
| Controller / service | `handleServiceError` → `sendError` | Status from `ServiceError` |
| Unhandled exception | `errorHandler` middleware | `500`, `message: "Internal server error"`, `errors: []` |
| MongoDB duplicate key (`11000`) | `handleDatabaseError` | `400`, `message: "Duplicate value"` |
| Mongoose validation / cast errors | `handleDatabaseError` | `400` with field errors |

Controllers catch service errors and return JSON; they do not call `next(error)` for expected `ServiceError` failures.

---

## Implementation notes

- **No authentication** — `createdBy`, `changedBy`, and comment `createdBy` are client-supplied ObjectIds.
- **Status changes** — only via `PATCH /api/tickets/:id/status`; enforced by validator on create/PUT and by `isValidStatusTransition()` in the service.
- **Search** — regex input is escaped to avoid ReDoS from user search strings.
- **Ticket delete** — transactional cascade to comments and status history.
- **User delete** — blocked when referenced; no cascade.
- **Postman** — collection at `backend/docs/Support-Ticket-API.postman_collection.json`.
