# API Contract

## Overview

Base URL: `http://localhost:5000`

All API responses use JSON. Unless noted otherwise, successful responses follow:

```json
{
  "success": true,
  "data": {}
}
```

Error responses follow:

```json
{
  "success": false,
  "message": "Error description",
  "errors": ["Detailed error message"]
}
```

Validation errors include field-level detail:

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

### HTTP Status Codes

| Code | Usage |
|---|---|
| `200` | Successful GET or PUT |
| `201` | Successful POST (resource created) |
| `204` | Successful DELETE (no response body) |
| `400` | Validation error or bad request |
| `404` | Resource not found |
| `500` | Internal server error |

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
        T5[DELETE /api/tickets/:id]
    end

    subgraph Comments
        C1[POST /api/tickets/:ticketId/comments]
        C2[GET /api/tickets/:ticketId/comments]
    end

    Client --> H1
    Client --> U1 & U2 & U3 & U4 & U5
    Client --> T1 & T2 & T3 & T4 & T5
    Client --> C1 & C2

    T1 -.->|createdBy| U3
    T4 -.->|assignedTo| U3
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
  "status": "success",
  "message": "Server is running"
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
| `role` | Required; one of `ADMIN`, `SUPPORT`, `USER` (stored as `Admin`, `Support`, `User`) |

---

### GET /api/users

**Purpose:** Retrieve all users, with optional filtering.

**Query parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `search` | string | No | Search by name or email (case-insensitive) |
| `role` | string | No | Filter by role: `Admin`, `Support`, `User` |

**Request body:** None

**Example:** `GET /api/users?search=alice&role=Admin`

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
  ]
}
```

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Invalid `role` filter value |
| `500` | Internal server error |

**Validation rules:**

| Parameter | Rules |
|---|---|
| `search` | Optional string |
| `role` | Optional; must be `Admin`, `Support`, or `User` if provided |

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
| `priority` | Required; one of `LOW`, `MEDIUM`, `HIGH` (stored as `Low`, `Medium`, `High`) |
| `status` | Optional; one of `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED` (defaults to `Open`) |
| `createdBy` | Required; valid MongoDB ObjectId; user must exist |
| `assignedTo` | Optional; valid MongoDB ObjectId; user must exist if provided |

---

### GET /api/tickets

**Purpose:** Retrieve all tickets with optional search and filtering.

**Query parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `search` | string | No | Search ticket title and description (case-insensitive) |
| `status` | string | No | Filter by status: `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |
| `priority` | string | No | Filter by priority: `Low`, `Medium`, `High` |

**Request body:** None

**Example:** `GET /api/tickets?search=login&status=Open&priority=High`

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
  ]
}
```

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Invalid `status` or `priority` filter value |
| `500` | Internal server error |

**Validation rules:**

| Parameter | Rules |
|---|---|
| `search` | Optional string |
| `status` | Optional; must be a valid ticket status if provided |
| `priority` | Optional; must be `Low`, `Medium`, or `High` if provided |

---

### GET /api/tickets/:id

**Purpose:** Retrieve a single ticket by ID.

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | Ticket MongoDB ObjectId |

**Request body:** None

**Success response** — `200 OK`

```json
{
  "success": true,
  "data": {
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
}
```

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

**Purpose:** Update an existing ticket's details.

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

**Success response** — `200 OK`

```json
{
  "success": true,
  "data": {
    "_id": "64f1a2b3c4d5e6f7a8b9c0d3",
    "title": "Updated login issue",
    "description": "Updated description with more detail",
    "priority": "Medium",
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
    "updatedAt": "2026-07-20T10:30:00.000Z"
  }
}
```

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
| `title` | Optional; max 200 characters |
| `description` | Optional; max 5000 characters |
| `priority` | Optional; `Low`, `Medium`, or `High` |
| `assignedTo` | Optional; valid MongoDB ObjectId or `null` to unassign; user must exist if set |

---

### DELETE /api/tickets/:id

**Purpose:** Delete a ticket and its related comments and status history.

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

**Purpose:** Retrieve all comments for a ticket.

**Path parameters:**

| Parameter | Type | Required | Description |
|---|---|---|---|
| `ticketId` | string | Yes | Ticket MongoDB ObjectId |

**Request body:** None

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
  ]
}
```

**Error responses:**

| Status | Condition |
|---|---|
| `400` | Invalid ticket id format |
| `404` | Ticket not found |
| `500` | Internal server error |

**Validation rules:**

| Parameter | Rules |
|---|---|
| `ticketId` | Required; valid MongoDB ObjectId; ticket must exist |

---

## Not Yet Implemented

The following endpoints are defined in requirements but not yet available:

| Method | Endpoint | Purpose |
|---|---|---|
| `PATCH` | `/api/tickets/:id/status` | Change ticket status via state machine |

---

## Notes

- No authentication middleware is applied; all endpoints are currently open.
- Request enum values (`LOW`, `ADMIN`, etc.) are normalized to stored model values (`Low`, `Admin`, etc.) by validators.
- `createdBy` and `assignedTo` are populated with `name`, `email`, and `role` on ticket responses.
- Ticket deletion cascades to related comments and status history records.
