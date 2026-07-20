# API Contract

## POST /api/tickets

Purpose

Create a new support ticket.

### Request

```json
{
  "title": "Unable to login",
  "description": "Login page throws error",
  "priority": "High",
  "createdBy": "userId"
}
```

### Success Response

```json
{
  "success": true,
  "data": {}
}
```

### Validation

- title required
- description required
- priority required

---

## GET /api/tickets

Returns all tickets.

Supports

- search
- status

Example

GET /api/tickets?search=login&status=Open

---

## GET /api/tickets/:id

Returns ticket details.

---

## PATCH /api/tickets/:id

Updates

- title
- description
- priority
- assignedTo

---

## PATCH /api/tickets/:id/status

Changes ticket status.

Allowed transitions

Open → In Progress

Open → Cancelled

In Progress → Resolved

In Progress → Cancelled

Resolved → Closed

Invalid transitions return

400 Bad Request

---

## POST /api/tickets/:id/comments

Adds a comment.

### Request

```json
{
  "message": "Looking into the issue",
  "createdBy": "userId"
}
```

### Response

```json
{
  "success": true
}
```