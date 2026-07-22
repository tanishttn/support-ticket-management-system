# API Contract

## Overview

**Base URL:** `http://localhost:5000` (configurable via `PORT` environment variable)

All API responses use JSON unless noted otherwise.

### Success response formats

**Single resource:**

```json
{
  "success": true,
  "data": {}
}
```

**Paginated list** (`GET /api/users`, `GET /api/tickets`, `GET /api/tickets/:ticketId/comments`):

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

### Error response format

```json
{
  "success": false,
  "message": "Error description",
  "errors": ["Detailed error message"]
}
```

**Validation errors** (from `express-validator` middleware) use field-level detail:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "title",
      "message": "Title must be at least 5 characters"
    }
  ]
}
```

**Service/business logic errors** (from service layer) return string messages in `errors`:

```json
{
  "success": false,
  "message": "Invalid status transition",
  "errors": ["Cannot transition from Open to Closed"]
}
```

### HTTP status codes

| Code | Usage |
|---|---|
| `200` | Successful GET, PUT, or PATCH |
| `201` | Successful POST (resource created) |
| `204` | Successful DELETE (no response body) |
| `400` | Validation error, bad request, or business rule violation |
| `404` | Resource or route not found |
| `500` | Internal server error |

### Pagination

List endpoints accept optional query parameters:

| Parameter | Type | Default | Max | Description |
|---|---|---|---|---|
| `page` | integer | `1` | — | Page number (1-based). Invalid values fall back to `1`. |
| `limit` | integer | `20` | `100` | Items per page. Invalid values fall back to `20`. |

### Request enum normalization

Request bodies accept uppercase enum values; validators normalize them to stored model values before persistence:

| Request value | Stored value |
|---|---|
| `ADMIN`, `SUPPORT`, `USER` | `Admin`, `Support`, `User` |
| `LOW`, `MEDIUM`, `HIGH` | `Low`, `Medium`, `High` |
| `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `CANCELLED` | `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |

Filter query parameters for tickets and users use **stored** values (e.g. `Open`, `Admin`), not uppercase request enums.

---

## API Flow Diagram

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

    T1 -.->|createdBy| U3
    T4 -.->|assignedTo| U3
    T5 -.->|changedBy| U3
    C1 -.->|createdBy| U3
    C1 & C2 -.->|ticketId| T3
```

---

## Health

### GET /api/health

**Purpose:** Verify the API server is running.

**Parameters:** None

**Request body:** None

**Success response** — `200 OK`

```json
{
  "success": true,
  "data": {
    "message": "Server is running"
  }
}
```

**Error responses:** None defined.

**Validation rules:** None.

---

## User APIs

### POST /api/users

**Purpose:** Create a new user.

**Parameters:** None

**Request body:**

```json
{
  "name": "Alice Johnson",
  "email": "alice@example.com",
  "role": "USER"
}
```

**Success response** — `201 Created`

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

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Validation failed (missing/invalid fields) |
| `400` | Duplicate email |
| `500` | Internal server error |

**Validation rules:**

| Field | Rules |
|---|---|
| `name` | Required; trimmed; max 100 characters |
| `email` | Required; valid email format; normalized to lowercase |
| `role` | Required; one of `ADMIN`, `SUPPORT`, `USER` |

---

### GET /api/users

**Purpose:** Retrieve users with optional search, role filter, and pagination.

**Query parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `search` | string | No | Search name or email (case-insensitive, regex-escaped) |
| `role` | string | No | Filter by stored role: `Admin`, `Support`, or `User` |
| `page` | integer | No | Page number (default `1`) |
| `limit` | integer | No | Page size (default `20`, max `100`) |

**Request body:** None

**Example:** `GET /api/users?search=alice&role=Admin&page=1&limit=20`

**Success response** — `200 OK`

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

Results are sorted by `createdAt` descending.

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Invalid `role` filter value |
| `500` | Internal server error |

---

### GET /api/users/:id

**Purpose:** Retrieve a single user by ID.

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | User MongoDB ObjectId |

**Request body:** None

**Success response** — `200 OK`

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

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Invalid user id format |
| `404` | User not found |
| `500` | Internal server error |

**Validation rules:**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

---

### PUT /api/users/:id

**Purpose:** Update an existing user.

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | User MongoDB ObjectId |

**Request body** (at least one field required):

```json
{
  "name": "Alice J. Johnson",
  "email": "alice.j@example.com",
  "role": "SUPPORT"
}
```

**Success response** — `200 OK`

```json
{
  "success": true,
  "data": {
    "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
    "name": "Alice J. Johnson",
    "email": "alice.j@example.com",
    "role": "Support",
    "createdAt": "2026-07-20T10:00:00.000Z",
    "updatedAt": "2026-07-20T10:30:00.000Z"
  }
}
```

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Validation failed |
| `400` | No valid fields provided |
| `400` | Duplicate email |
| `404` | User not found |
| `500` | Internal server error |

**Validation rules:**

| Field | Rules |
|---|---|
| `id` | Required path param; valid MongoDB ObjectId |
| `name` | Optional; cannot be empty; max 100 characters |
| `email` | Optional; valid email format |
| `role` | Optional; one of `ADMIN`, `SUPPORT`, `USER` |

---

### DELETE /api/users/:id

**Purpose:** Delete a user.

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | User MongoDB ObjectId |

**Request body:** None

**Success response** — `204 No Content` (empty body)

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Invalid user id format |
| `400` | User is referenced by tickets, comments, or status history |
| `404` | User not found |
| `500` | Internal server error |

**Validation rules:**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

---

## Ticket APIs

### POST /api/tickets

**Purpose:** Create a new support ticket.

**Parameters:** None

**Request body:**

```json
{
  "title": "Unable to login",
  "description": "Login page throws error after password reset",
  "priority": "HIGH",
  "createdBy": "64f1a2b3c4d5e6f7a8b9c0d1",
  "assignedTo": "64f1a2b3c4d5e6f7a8b9c0d2"
}
```

**Success response** — `201 Created`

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

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Validation failed |
| `404` | `createdBy` or `assignedTo` user not found |
| `500` | Internal server error |

**Validation rules:**

| Field | Rules |
|---|---|
| `title` | Required; trimmed; min 5 characters; max 200 characters |
| `description` | Required; trimmed; max 5000 characters |
| `priority` | Required; one of `LOW`, `MEDIUM`, `HIGH` |
| `status` | Optional; one of `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED` (defaults to `Open` if omitted) |
| `createdBy` | Required; valid MongoDB ObjectId; user must exist |
| `assignedTo` | Optional; valid MongoDB ObjectId or `null`; user must exist if provided |

`createdBy` and `assignedTo` are populated with `name`, `email`, and `role` in the response.

---

### GET /api/tickets

**Purpose:** Retrieve tickets with optional search, filtering, and pagination.

**Query parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `search` | string | No | Search title and description (case-insensitive, regex-escaped) |
| `status` | string | No | Filter by status: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |
| `priority` | string | No | Filter by priority: `Low`, `Medium`, `High` |
| `page` | integer | No | Page number (default `1`) |
| `limit` | integer | No | Page size (default `20`, max `100`) |

**Request body:** None

**Example:** `GET /api/tickets?search=login&status=Open&priority=High&page=1&limit=20`

**Success response** — `200 OK`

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

Results are sorted by `createdAt` descending.

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Invalid `status` or `priority` filter value |
| `500` | Internal server error |

---

### GET /api/tickets/:id

**Purpose:** Retrieve a single ticket by ID.

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | Ticket MongoDB ObjectId |

**Request body:** None

**Success response** — `200 OK`

Same ticket object shape as in the list response, with `createdBy` and `assignedTo` populated.

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Invalid ticket id format |
| `404` | Ticket not found |
| `500` | Internal server error |

**Validation rules:**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

---

### PUT /api/tickets/:id

**Purpose:** Update an existing ticket's details. Does **not** change status — use `PATCH /api/tickets/:id/status` for that.

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | Ticket MongoDB ObjectId |

**Request body** (at least one field required):

```json
{
  "title": "Updated login issue",
  "description": "Updated description with more detail",
  "priority": "MEDIUM",
  "assignedTo": "64f1a2b3c4d5e6f7a8b9c0d2"
}
```

Pass `"assignedTo": null` to unassign.

**Success response** — `200 OK`

Returns the updated ticket with populated `createdBy` and `assignedTo`.

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Validation failed |
| `400` | No valid fields provided |
| `404` | Ticket or assignee user not found |
| `500` | Internal server error |

**Validation rules:**

| Field | Rules |
|---|---|
| `id` | Required path param; valid MongoDB ObjectId |
| `title` | Optional; cannot be empty; min 5 characters; max 200 characters |
| `description` | Optional; cannot be empty; max 5000 characters |
| `priority` | Optional; one of `LOW`, `MEDIUM`, `HIGH` |
| `assignedTo` | Optional; valid MongoDB ObjectId or `null` to unassign; user must exist if set |

---

### PATCH /api/tickets/:id/status

**Purpose:** Change a ticket's status via the enforced state machine. Creates a `StatusHistory` record atomically with the ticket update (MongoDB transaction).

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | Ticket MongoDB ObjectId |

**Request body:**

```json
{
  "status": "IN_PROGRESS",
  "changedBy": "64f1a2b3c4d5e6f7a8b9c0d2"
}
```

**Success response** — `200 OK`

Returns the updated ticket with populated `createdBy` and `assignedTo`.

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
    "createdBy": {
      "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
      "name": "Alice Johnson",
      "email": "alice@example.com",
      "role": "User"
    },
    "createdAt": "2026-07-20T10:00:00.000Z",
    "updatedAt": "2026-07-20T10:30:00.000Z"
  }
}
```

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Validation failed |
| `400` | Invalid status transition |
| `404` | Ticket or `changedBy` user not found |
| `500` | Internal server error |

**Validation rules:**

| Field | Rules |
|---|---|
| `id` | Required path param; valid MongoDB ObjectId |
| `status` | Required; one of `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `CANCELLED` |
| `changedBy` | Required; valid MongoDB ObjectId; user must exist |

**Allowed status transitions:**

| Current status | Allowed next statuses |
|---|---|
| `Open` | `In Progress`, `Cancelled` |
| `In Progress` | `Resolved`, `Cancelled` |
| `Resolved` | `Closed` |
| `Closed` | *(none — terminal)* |
| `Cancelled` | *(none — terminal)* |

Invalid transitions return `400` with message `Invalid status transition`.

> **Note:** Status history records are persisted internally but are not exposed via a public API endpoint.

---

### DELETE /api/tickets/:id

**Purpose:** Delete a ticket and cascade-delete its related comments and status history.

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | Ticket MongoDB ObjectId |

**Request body:** None

**Success response** — `204 No Content` (empty body)

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Invalid ticket id format |
| `404` | Ticket not found |
| `500` | Internal server error |

**Validation rules:**

| Parameter | Rules |
|---|---|
| `id` | Required; valid MongoDB ObjectId |

---

## Comment APIs

Comments are nested under tickets at `/api/tickets/:ticketId/comments`.

### POST /api/tickets/:ticketId/comments

**Purpose:** Add a comment to a ticket.

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `ticketId` | string | Yes | Ticket MongoDB ObjectId |

**Request body:**

```json
{
  "message": "Looking into the issue",
  "createdBy": "64f1a2b3c4d5e6f7a8b9c0d1"
}
```

**Success response** — `201 Created`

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

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Validation failed |
| `404` | Ticket or `createdBy` user not found |
| `500` | Internal server error |

**Validation rules:**

| Field | Rules |
|---|---|
| `ticketId` | Required path param; valid MongoDB ObjectId; ticket must exist |
| `message` | Required; trimmed; max 2000 characters |
| `createdBy` | Required; valid MongoDB ObjectId; user must exist |

---

### GET /api/tickets/:ticketId/comments

**Purpose:** Retrieve comments for a ticket with pagination.

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `ticketId` | string | Yes | Ticket MongoDB ObjectId |

**Query parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `page` | integer | No | Page number (default `1`) |
| `limit` | integer | No | Page size (default `20`, max `100`) |

**Request body:** None

**Example:** `GET /api/tickets/64f1a2b3c4d5e6f7a8b9c0d3/comments?page=1&limit=20`

**Success response** — `200 OK`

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

Results are sorted by `createdAt` ascending (oldest first).

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Invalid ticket id format |
| `404` | Ticket not found |
| `500` | Internal server error |

---

## Unmatched routes

Any request to an undefined route returns:

**Response** — `404 Not Found`

```json
{
  "success": false,
  "message": "Route not found",
  "errors": ["Cannot GET /api/unknown"]
}
```

---

## Endpoint summary

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `POST` | `/api/users` | Create user |
| `GET` | `/api/users` | List users (paginated) |
| `GET` | `/api/users/:id` | Get user by ID |
| `PUT` | `/api/users/:id` | Update user |
| `DELETE` | `/api/users/:id` | Delete user |
| `POST` | `/api/tickets` | Create ticket |
| `GET` | `/api/tickets` | List tickets (paginated) |
| `GET` | `/api/tickets/:id` | Get ticket by ID |
| `PUT` | `/api/tickets/:id` | Update ticket details |
| `PATCH` | `/api/tickets/:id/status` | Update ticket status (state machine) |
| `DELETE` | `/api/tickets/:id` | Delete ticket (cascades comments + status history) |
| `POST` | `/api/tickets/:ticketId/comments` | Create comment |
| `GET` | `/api/tickets/:ticketId/comments` | List comments (paginated) |

---

## Notes

- No authentication middleware is applied; all endpoints are currently open.
- `createdBy`, `assignedTo`, and comment `createdBy` are populated with `name`, `email`, and `role` on responses.
- Ticket deletion cascades to related comments and status history records.
- User deletion is blocked when the user is referenced by tickets, comments, or status history.
- Search filters escape special regex characters to prevent ReDoS/injection via search input.
- Global error middleware handles unhandled exceptions; controllers also catch service errors and return the same error response shape.
