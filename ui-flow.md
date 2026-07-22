# UI Flow

## Overview

The frontend is a React + TypeScript single-page application using **React Router**. The root path (`/`) redirects to the ticket list. All data is loaded from the Express REST API via the shared API client in `frontend/src/api/`.

### Routes

| Route | Page | Component |
|---|---|---|
| `/` | Redirect | → `/tickets` |
| `/tickets` | Ticket list | `Tickets.tsx` |
| `/tickets/create` | Create ticket | `CreateTicket.tsx` |
| `/tickets/:id` | Ticket details | `TicketDetails.tsx` |
| `*` | Fallback | → `/tickets` |

---

## User Flow Diagram

```mermaid
flowchart TD
    Start([User opens app]) --> List["/tickets<br/>Ticket List"]
    List -->|Create Ticket| Create["/tickets/create<br/>Create Ticket"]
    List -->|Click ticket card| Details["/tickets/:id<br/>Ticket Details"]
    Create -->|Cancel| List
    Create -->|Submit form| CreateAPI["POST /api/tickets"]
    CreateAPI -->|Success| Create
    CreateAPI -->|Error| Create
    Details -->|Back| List
    Details --> LoadAPI["GET /api/tickets/:id<br/>GET /api/tickets/:id/comments<br/>GET /api/users"]
  LoadAPI --> Details
    Details -->|Update status| StatusAPI["PATCH /api/tickets/:id/status"]
    StatusAPI -->|Success| Details
    StatusAPI -->|Invalid transition| Details
    Details -->|Post comment| CommentAPI["POST /api/tickets/:id/comments"]
    CommentAPI -->|Success| Details
    CommentAPI -->|Error| Details
```

---

## Screen 1 — Ticket List

**Route:** `/tickets`  
**Component:** `frontend/src/pages/Tickets.tsx`  
**Hook:** `useTickets()`

### Displays

Each ticket card shows:

- Title (links to details)
- Description
- Priority
- Status
- Created date

### States

| State | UI behaviour |
|---|---|
| Loading | Shows "Loading tickets..." |
| Error | Shows API error message |
| Empty | Shows "No tickets found." with link to create |
| Success | Renders list of `TicketCard` components |

### Actions

- **Create Ticket** — navigates to `/tickets/create`
- **View ticket** — click title to open `/tickets/:id`

### API interaction

| Action | Method | Endpoint |
|---|---|---|
| Load tickets | `GET` | `/api/tickets` |

Called automatically on mount via `useTickets().fetchTickets()`.

---

## Screen 2 — Create Ticket

**Route:** `/tickets/create`  
**Component:** `frontend/src/pages/CreateTicket.tsx`  
**Form:** `frontend/src/components/TicketForm.tsx`

### Fields

| Field | Validation |
|---|---|
| Title | Required; 5–200 characters |
| Description | Required; max 5000 characters |
| Priority | Required; `LOW`, `MEDIUM`, or `HIGH` |

### Buttons

- **Create Ticket** — submits the form
- **Cancel** — navigates back to `/tickets`

### Flow

1. On mount, loads users via `GET /api/users` to resolve a default `createdBy` (first `User` role).
2. Client-side validation runs before submit.
3. On success, form resets and a success message is shown.
4. On failure, form-level and field-level error messages are displayed.

### API interactions

| Action | Method | Endpoint |
|---|---|---|
| Load users (creator) | `GET` | `/api/users` |
| Create ticket | `POST` | `/api/tickets` |

**Create request body:**

```json
{
  "title": "Unable to login",
  "description": "Error after password reset",
  "priority": "HIGH",
  "createdBy": "<userId>"
}
```

New tickets default to status **Open** on the backend.

---

## Screen 3 — Ticket Details

**Route:** `/tickets/:id`  
**Component:** `frontend/src/pages/TicketDetails.tsx`

### Displays

- Title
- Description
- Priority (badge)
- Status (`StatusBadge`)
- Comments (author, message, timestamp)

### Actions

- **Back** — navigates to `/tickets`
- **Update Status** — change ticket status via dropdown
- **Post Comment** — add a new comment

### Load flow

On mount, three parallel requests populate the page:

| Data | Method | Endpoint |
|---|---|---|
| Ticket | `GET` | `/api/tickets/:id` |
| Comments | `GET` | `/api/tickets/:ticketId/comments` |
| Users | `GET` | `/api/users` |

Users are used to resolve `changedBy` (status updates) and `createdBy` (comments).

### States

| State | UI behaviour |
|---|---|
| Loading | Shows "Loading ticket..." |
| Error / not found | Shows error message with link back to list |
| Success | Renders ticket info, status form, and comments |

---

## Status Update

**Location:** Ticket Details page  
**Component logic:** `TicketDetails.tsx`

### Allowed transitions

The UI only offers valid next statuses. The backend enforces the same rules.

| Current status | Allowed next statuses |
|---|---|
| Open | In Progress, Cancelled |
| In Progress | Resolved, Cancelled |
| Resolved | Closed |
| Closed | — (terminal) |
| Cancelled | — (terminal) |

### Flow

1. User selects a new status from the dropdown.
2. Frontend calls `PATCH /api/tickets/:id/status`.
3. On success, ticket status updates in place.
4. On failure (e.g. invalid transition), error message is shown below the dropdown.

### API interaction

| Action | Method | Endpoint |
|---|---|---|
| Update status | `PATCH` | `/api/tickets/:id/status` |

**Request body:**

```json
{
  "status": "IN_PROGRESS",
  "changedBy": "<userId>"
}
```

Status values are sent as API enums (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `CANCELLED`) and stored as display values (`Open`, `In Progress`, etc.).

---

## Comments

**Location:** Ticket Details page

### Flow

1. User enters a comment in the textarea.
2. Empty comments are rejected client-side.
3. On submit, `POST /api/tickets/:ticketId/comments` is called.
4. On success, the new comment is appended to the list and the form clears.
5. On failure, an error message is shown below the textarea.

### API interaction

| Action | Method | Endpoint |
|---|---|---|
| Load comments | `GET` | `/api/tickets/:ticketId/comments` |
| Add comment | `POST` | `/api/tickets/:ticketId/comments` |

**Create request body:**

```json
{
  "message": "Looking into the issue",
  "createdBy": "<userId>"
}
```

---

## API Client Architecture

All frontend API calls go through `frontend/src/api/`:

```mermaid
flowchart LR
    subgraph Pages
        TicketsPage[Tickets.tsx]
        CreatePage[CreateTicket.tsx]
        DetailsPage[TicketDetails.tsx]
    end

    subgraph Hooks
        useTickets[useTickets.ts]
    end

    subgraph API
        client[client.ts]
        ticketApi[ticketApi.ts]
        commentApi[commentApi.ts]
        userApi[userApi.ts]
    end

    subgraph Backend
        API["Express REST API<br/>localhost:5000"]
    end

    TicketsPage --> useTickets
    CreatePage --> useTickets
    DetailsPage --> ticketApi
    DetailsPage --> commentApi
    DetailsPage --> userApi
    useTickets --> ticketApi
    ticketApi --> client
    commentApi --> client
    userApi --> client
    client --> API
```

### Modules

| Module | Functions used by UI |
|---|---|
| `client.ts` | Base URL, `request()`, `ApiError` handling |
| `ticketApi.ts` | `getTickets`, `getTicketById`, `createTicket`, `updateTicketStatus` |
| `commentApi.ts` | `getComments`, `createComment` |
| `userApi.ts` | `getUsers` |
| `useTickets.ts` | Wraps ticket list/create/update/delete with loading and error state |

### Response format

All API responses follow the backend contract:

```json
{ "success": true, "data": {} }
```

```json
{ "success": false, "message": "Error description", "errors": [] }
```

---

## Error Handling

| Error type | UI behaviour |
|---|---|
| Client validation | Field-level messages under the input; form-level summary |
| API validation | Field messages mapped from `errors[]`; form-level `message` |
| Network / server error | Form-level or page-level error message |
| Ticket not found | Error state on details page with link back to list |
| Invalid status transition | Error shown below status dropdown |

Errors are displayed inline on the page (not toast notifications).

---

## Status State Machine

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> InProgress: Update status
    Open --> Cancelled: Update status
    InProgress --> Resolved: Update status
    InProgress --> Cancelled: Update status
    Resolved --> Closed: Update status
    Closed --> [*]
    Cancelled --> [*]
```

Invalid transitions are rejected by the backend. The frontend displays the error response to the user.

---

## Not Yet Implemented

The following were in the original design but are not part of the current UI:

- Dashboard (ticket counts)
- Search and status filter on the ticket list
- Dedicated edit-ticket page (title, description, priority, assignee)
- Toast notifications
- Dedicated 404 page (unknown routes redirect to `/tickets`)
