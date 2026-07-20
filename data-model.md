# Data Model

## Overview

The application uses **MongoDB** with the **Mongoose ODM**. Four collections are defined:

| Collection | Model | Purpose |
|---|---|---|
| `users` | User | Employees who create, assign, and comment on tickets |
| `tickets` | Ticket | Support issues and their lifecycle state |
| `comments` | Comment | Discussion threads on tickets |
| `statushistories` | StatusHistory | Audit trail of ticket status transitions |

Relationships are maintained using `ObjectId` references. Business rules such as status transition validation are enforced in the **service layer**; schemas enforce data shape, enums, and field constraints.

**Schema location:** `backend/src/models/`

---

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Ticket : "creates (createdBy)"
    User ||--o{ Ticket : "assigned (assignedTo)"
    User ||--o{ Comment : "authors (createdBy)"
    User ||--o{ StatusHistory : "changes (changedBy)"
    Ticket ||--o{ Comment : "has (ticketId)"
    Ticket ||--o{ StatusHistory : "tracks (ticketId)"

    User {
        ObjectId _id PK
        string name
        string email UK
        string role
        date createdAt
        date updatedAt
    }

    Ticket {
        ObjectId _id PK
        string title
        string description
        string priority
        string status
        ObjectId assignedTo FK
        ObjectId createdBy FK
        date createdAt
        date updatedAt
    }

    Comment {
        ObjectId _id PK
        ObjectId ticketId FK
        string message
        ObjectId createdBy FK
        date createdAt
    }

    StatusHistory {
        ObjectId _id PK
        ObjectId ticketId FK
        string fromStatus
        string toStatus
        ObjectId changedBy FK
        date createdAt
    }
```

---

## Collection Diagram

```mermaid
flowchart TB
    subgraph Users
        U[User]
    end

    subgraph Tickets
        T[Ticket]
    end

    subgraph Comments
        C[Comment]
    end

    subgraph StatusHistory
        SH[StatusHistory]
    end

    U -->|"createdBy"| T
    U -->|"assignedTo"| T
    U -->|"createdBy"| C
    U -->|"changedBy"| SH
    T -->|"ticketId"| C
    T -->|"ticketId"| SH
```

---

## Shared Enums

Defined in `backend/src/constants/enums.ts` and enforced at the schema level.

| Enum | Allowed Values |
|---|---|
| `UserRole` | `Admin`, `Support`, `User` |
| `TicketPriority` | `Low`, `Medium`, `High` |
| `TicketStatus` | `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |

---

## User

### Purpose

Represents employees who create tickets, are assigned to tickets, and post comments. Users are seeded into the database; no user management UI is required for the core implementation.

### Fields

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Yes | Auto | Primary key |
| `name` | String | Yes | — | User display name |
| `email` | String | Yes | — | Unique email address (stored lowercase) |
| `role` | String | Yes | — | One of: `Admin`, `Support`, `User` |
| `createdAt` | Date | Yes | Auto | Record creation timestamp |
| `updatedAt` | Date | Yes | Auto | Last update timestamp |

### Indexes

| Index | Type | Purpose |
|---|---|---|
| `email` | Unique | Fast lookup and duplicate prevention |

### Validation Rules

| Field | Rule |
|---|---|
| `name` | Required; trimmed; max 100 characters |
| `email` | Required; unique; trimmed; lowercased; must match `/^\S+@\S+\.\S+$/` |
| `role` | Required; must be one of `Admin`, `Support`, `User` |

---

## Ticket

### Purpose

Represents a support issue raised by an employee. Tracks priority, current status, assignment, and audit timestamps through its lifecycle.

### Fields

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Yes | Auto | Primary key |
| `title` | String | Yes | — | Short summary of the issue |
| `description` | String | Yes | — | Detailed issue description |
| `priority` | String | Yes | — | One of: `Low`, `Medium`, `High` |
| `status` | String | Yes | `Open` | Current lifecycle state |
| `assignedTo` | ObjectId | No | `null` | Reference to assigned `User` |
| `createdBy` | ObjectId | Yes | — | Reference to creating `User` |
| `createdAt` | Date | Yes | Auto | Creation timestamp |
| `updatedAt` | Date | Yes | Auto | Last modification timestamp |

### Indexes

| Index | Type | Purpose |
|---|---|---|
| `status` | Standard | Filter tickets by status |
| `priority` | Standard | Filter tickets by priority |
| `title` | Text | Full-text search on ticket titles |
| `createdBy` | Standard | Lookup tickets by creator |
| `assignedTo` | Standard | Lookup tickets by assignee |

### Validation Rules

| Field | Rule |
|---|---|
| `title` | Required; trimmed; max 200 characters |
| `description` | Required; trimmed; max 5000 characters |
| `priority` | Required; must be one of `Low`, `Medium`, `High` |
| `status` | Required; must be one of `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled`; defaults to `Open` |
| `createdBy` | Required; must reference an existing `User` |
| `assignedTo` | Optional; must reference an existing `User` when set |

### Status State Machine

Status values are validated at the schema level. **Transition rules** are enforced in the service layer.

| From | Allowed To |
|---|---|
| `Open` | `In Progress`, `Cancelled` |
| `In Progress` | `Resolved`, `Cancelled` |
| `Resolved` | `Closed` |
| `Closed` | — (terminal) |
| `Cancelled` | — (terminal) |

---

## Comment

### Purpose

Stores discussion and collaboration against a ticket. Comments are stored in a separate collection (not embedded) to keep ticket documents lightweight.

### Fields

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Yes | Auto | Primary key |
| `ticketId` | ObjectId | Yes | — | Reference to parent `Ticket` |
| `message` | String | Yes | — | Comment body text |
| `createdBy` | ObjectId | Yes | — | Reference to authoring `User` |
| `createdAt` | Date | Yes | Auto | When the comment was posted |

> Comments are immutable in scope — only `createdAt` is tracked; `updatedAt` is disabled.

### Indexes

| Index | Type | Purpose |
|---|---|---|
| `ticketId` | Standard | Fetch all comments for a ticket |
| `createdBy` | Standard | Lookup comments by author |

### Validation Rules

| Field | Rule |
|---|---|
| `ticketId` | Required; must reference an existing `Ticket` |
| `message` | Required; trimmed; max 2000 characters |
| `createdBy` | Required; must reference an existing `User` |

---

## StatusHistory

### Purpose

Provides an immutable audit trail of ticket status changes. Each record captures who changed a ticket's status, the previous and new values, and when the change occurred.

### Fields

| Field | Type | Required | Default | Description |
|---|---|---|---|---|
| `_id` | ObjectId | Yes | Auto | Primary key |
| `ticketId` | ObjectId | Yes | — | Reference to affected `Ticket` |
| `fromStatus` | String | No | — | Previous status; optional for initial entries |
| `toStatus` | String | Yes | — | New status after the transition |
| `changedBy` | ObjectId | Yes | — | Reference to `User` who made the change |
| `createdAt` | Date | Yes | Auto | When the transition was recorded |

> Status history records are append-only — only `createdAt` is tracked; `updatedAt` is disabled.

### Indexes

| Index | Type | Purpose |
|---|---|---|
| `ticketId` | Standard | Fetch history for a ticket |
| `ticketId + createdAt` | Compound (desc) | Ordered history timeline per ticket |
| `changedBy` | Standard | Lookup changes by user |

### Validation Rules

| Field | Rule |
|---|---|
| `ticketId` | Required; must reference an existing `Ticket` |
| `fromStatus` | Optional; when set, must be a valid `TicketStatus` value |
| `toStatus` | Required; must be a valid `TicketStatus` value |
| `changedBy` | Required; must reference an existing `User` |

---

## Relationships

```mermaid
erDiagram
    User ||--o{ Ticket : createdBy
    User ||--o{ Ticket : assignedTo
    User ||--o{ Comment : createdBy
    User ||--o{ StatusHistory : changedBy
    Ticket ||--o{ Comment : ticketId
    Ticket ||--o{ StatusHistory : ticketId
```

| Relationship | Cardinality | Foreign Key | Description |
|---|---|---|---|
| User → Ticket (creator) | One-to-Many | `Ticket.createdBy` | A user can create many tickets |
| User → Ticket (assignee) | One-to-Many | `Ticket.assignedTo` | A user can be assigned many tickets |
| User → Comment | One-to-Many | `Comment.createdBy` | A user can author many comments |
| User → StatusHistory | One-to-Many | `StatusHistory.changedBy` | A user can perform many status changes |
| Ticket → Comment | One-to-Many | `Comment.ticketId` | A ticket can have many comments |
| Ticket → StatusHistory | One-to-Many | `StatusHistory.ticketId` | A ticket can have many status history records |

---

## Validation Summary

### Schema-Level (Mongoose)

Enforced automatically on create and update:

- Required fields
- String trimming
- Maximum lengths
- Email format and uniqueness
- Enum constraints for `role`, `priority`, and `status`

### Service-Level (Business Logic)

Enforced in the service layer, not in schemas alone:

- Ticket creator must exist at creation time
- Ticket assignee must exist when assigned
- Comment ticket must exist
- Status transitions must follow the state machine
- Invalid transition requests are rejected with meaningful errors

---

## Design Decisions

- **MongoDB** was selected because tickets and comments map naturally to document-based storage.
- **References** are used instead of embedding comments or status history to keep ticket documents lightweight and scalable.
- **Mongoose timestamps** automatically maintain `createdAt` and `updatedAt` on User and Ticket; Comment and StatusHistory use `createdAt` only since they are append-only.
- **StatusHistory** is a separate collection rather than an embedded array, enabling efficient querying and ordered audit timelines without growing ticket document size.
- **Status transition rules** live in the service layer; schemas validate allowed status values but not valid transitions between them.
- **Seed data** is identifiable by the `@support-ticket-seed.local` email domain and can be safely cleaned up via `npm run seed`.
