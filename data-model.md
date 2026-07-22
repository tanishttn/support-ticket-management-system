# Data Model

MongoDB persistence for the Support Ticket Management System, implemented with **Mongoose** ODM.

**Schema source:** `backend/src/models/`  
**Enum source:** `backend/src/constants/enums.ts` (ticket statuses re-exported from `shared/statusTransitions.ts`)  
**Shared length constants:** `shared/ticketValidation.ts` (used by API validators; partially mirrored in schemas)

---

## Overview

Four collections are defined. Mongoose derives collection names by lowercasing and pluralizing the model name:

| Model | Collection | File | Purpose |
|---|---|---|---|
| `User` | `users` | `User.ts` | People who create tickets, are assigned, comment, and change status |
| `Ticket` | `tickets` | `Ticket.ts` | Support issues and lifecycle state |
| `Comment` | `comments` | `Comment.ts` | Discussion on a ticket |
| `StatusHistory` | `statushistories` | `StatusHistory.ts` | Audit trail for status transitions |

Relationships use `Schema.Types.ObjectId` with `ref` for population. MongoDB does **not** enforce referential integrity at the database level — existence of referenced users and tickets is checked in the **service layer** (`assertUserExists`, `assertTicketExists`).

Status **values** are constrained by schema enums. Status **transitions** are enforced in `ticket.service.ts` using `isValidStatusTransition()` from `shared/statusTransitions.ts`.

---

## Entity relationship diagram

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
        ObjectId assignedTo FK "nullable, ref User"
        ObjectId createdBy FK "ref User"
        date createdAt
        date updatedAt
    }

    Comment {
        ObjectId _id PK
        ObjectId ticketId FK "ref Ticket"
        string message
        ObjectId createdBy FK "ref User"
        date createdAt
    }

    StatusHistory {
        ObjectId _id PK
        ObjectId ticketId FK "ref Ticket"
        string fromStatus "optional"
        string toStatus
        ObjectId changedBy FK "ref User"
        date createdAt
    }
```

---

## How references work

### Tickets → Users

Each ticket stores two optional/required references to the `users` collection:

| Field | `ref` | Required | Default | Meaning |
|---|---|---|---|---|
| `createdBy` | `"User"` | Yes | — | User who opened the ticket |
| `assignedTo` | `"User"` | No | `null` | User responsible for the ticket; `null` when unassigned |

In Mongoose:

```typescript
createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
assignedTo: { type: Schema.Types.ObjectId, ref: "User", default: null }
```

API responses populate these fields with `{ _id, name, email, role }` via:

```typescript
{ path: "createdBy", select: "name email role" }
{ path: "assignedTo", select: "name email role" }
```

(`ticket.service.ts` — `POPULATE_FIELDS`)

The schema does not verify that the ObjectId exists. On create/update, `ticket.service.ts` calls `assertUserExists(createdBy)` and, when `assignedTo` is set, `assertUserExists(assignedTo)`.

### Comments → Tickets and Users

Each comment belongs to exactly one ticket and one author:

| Field | `ref` | Required | Meaning |
|---|---|---|---|
| `ticketId` | `"Ticket"` | Yes | Parent ticket |
| `createdBy` | `"User"` | Yes | User who wrote the comment |

In Mongoose:

```typescript
ticketId: { type: Schema.Types.ObjectId, ref: "Ticket", required: true }
createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true }
```

`comment.service.ts` verifies the ticket exists (`assertTicketExists`) and the author exists (`assertUserExists`) before `Comment.create()`. List/create responses populate `createdBy` with `name`, `email`, and `role`.

Deleting a ticket removes its comments in `deleteTicket()` (transactional `Comment.deleteMany({ ticketId })`) — there is no Mongoose `onDelete` hook on the schema.

### StatusHistory → Tickets and Users

Written only by `updateTicketStatus()` inside a transaction:

| Field | `ref` | Required | Meaning |
|---|---|---|---|
| `ticketId` | `"Ticket"` | Yes | Ticket whose status changed |
| `changedBy` | `"User"` | Yes | User who performed the change |
| `fromStatus` | — | No | Previous status (string enum, not a ref) |
| `toStatus` | — | Yes | New status (string enum) |

Status history is not exposed by a read API; it is used for audit and delete guards (`user.service.ts` blocks user delete when referenced in `StatusHistory`).

---

## Shared enums and types

From `backend/src/constants/enums.ts`:

| TypeScript type | Const | Stored values |
|---|---|---|
| `UserRole` | `USER_ROLES` | `Admin`, `Support`, `User` |
| `TicketPriority` | `TICKET_PRIORITIES` | `Low`, `Medium`, `High` |
| `TicketStatus` | `TICKET_STATUSES` | `Open`, `In Progress`, `Resolved`, `Closed`, `Cancelled` |

`TICKET_STATUSES` is imported from `shared/statusTransitions.ts` so backend enums stay aligned with the state machine.

API request bodies accept uppercase variants (`USER`, `HIGH`, `IN_PROGRESS`, etc.); `express-validator` sanitizers convert them to stored values before documents are saved. Schemas only accept **stored** values.

---

## User

**Model:** `User`  
**Interface:** `IUser` (`backend/src/models/User.ts`)  
**Document type:** `UserDocument` = `HydratedDocument<IUser>`

### Purpose

Represents a person in the support system. Referenced by tickets (creator, assignee), comments (author), and status history (actor).

### Fields

| Field | Mongoose type | TS type | Required | Default | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | — | Auto | Auto-generated | Primary key |
| `name` | String | `string` | Yes | — | Trimmed |
| `email` | String | `string` | Yes | — | Unique, lowercased, trimmed |
| `role` | String | `UserRole` | Yes | — | Enum |
| `createdAt` | Date | — | Auto | `timestamps: true` | |
| `updatedAt` | Date | — | Auto | `timestamps: true` | |

### Schema validation

| Field | Rules in `User.ts` |
|---|---|
| `name` | `required`; `trim: true`; `maxlength: 100` |
| `email` | `required`; `unique: true`; `lowercase: true`; `trim: true`; `match: /^\S+@\S+\.\S+$/` |
| `role` | `required`; `enum: USER_ROLES` |

### API validation (additional)

`backend/src/validators/user.validator.ts` — name max 100, email format via `isEmail()`, role `ADMIN`/`SUPPORT`/`USER` with sanitizer to stored role.

### Indexes

| Index | Definition | Purpose |
|---|---|---|
| `email` (unique) | `unique: true` on schema field | Duplicate prevention; fast lookup by email |

No explicit `userSchema.index()` calls beyond the unique email index.

### Relationships

| Direction | Field on other model | Cardinality |
|---|---|---|
| User → Ticket | `Ticket.createdBy`, `Ticket.assignedTo` | One user, many tickets |
| User → Comment | `Comment.createdBy` | One user, many comments |
| User → StatusHistory | `StatusHistory.changedBy` | One user, many history rows |

---

## Ticket

**Model:** `Ticket`  
**Interface:** `ITicket` (`backend/src/models/Ticket.ts`)  
**Document type:** `TicketDocument` = `HydratedDocument<ITicket>`

### Purpose

A support request with priority, lifecycle status, optional assignee, and required creator.

### Fields

| Field | Mongoose type | TS type | Required | Default | `ref` |
|---|---|---|---|---|---|
| `_id` | ObjectId | — | Auto | Auto-generated | — |
| `title` | String | `string` | Yes | — | — |
| `description` | String | `string` | Yes | — | — |
| `priority` | String | `TicketPriority` | Yes | — | — |
| `status` | String | `TicketStatus` | Yes | `"Open"` | — |
| `assignedTo` | ObjectId | `Types.ObjectId` (optional) | No | `null` | `"User"` |
| `createdBy` | ObjectId | `Types.ObjectId` | Yes | — | `"User"` |
| `createdAt` | Date | — | Auto | `timestamps: true` | — |
| `updatedAt` | Date | — | Auto | `timestamps: true` | — |

### Schema validation

| Field | Rules in `Ticket.ts` |
|---|---|
| `title` | `required`; `trim: true`; `maxlength: 200` |
| `description` | `required`; `trim: true`; `maxlength: 5000` |
| `priority` | `required`; `enum: TICKET_PRIORITIES` |
| `status` | `required`; `enum: TICKET_STATUSES`; `default: "Open"` |
| `assignedTo` | Optional ObjectId; `ref: "User"`; `default: null` |
| `createdBy` | `required`; `ref: "User"` |

**Note:** Minimum title length (**5 characters**) is **not** defined on the Mongoose schema. It is enforced by `express-validator` using `TICKET_TITLE_MIN_LENGTH` from `shared/ticketValidation.ts`.

### API validation (additional)

| Rule | Where |
|---|---|
| Title min 5, max 200 | `ticket.validator.ts` + shared constants |
| Description max 5000 | `ticket.validator.ts` + shared constants |
| `status` rejected on create/PUT | Validator custom rules; status only via `PATCH .../status` |
| `createdBy` / `assignedTo` must exist | `ticket.service.ts` |

### Indexes

Defined in `Ticket.ts`:

```typescript
ticketSchema.index({ status: 1 });
ticketSchema.index({ priority: 1 });
ticketSchema.index({ title: "text" });
ticketSchema.index({ createdBy: 1 });
ticketSchema.index({ assignedTo: 1 });
```

| Index | Type | Used for |
|---|---|---|
| `{ status: 1 }` | Single field | Status filter on list API |
| `{ priority: 1 }` | Single field | Priority filter on list API |
| `{ title: "text" }` | Text | Text index on title (list search uses regex on title/description in service, not `$text`) |
| `{ createdBy: 1 }` | Single field | Lookup by creator |
| `{ assignedTo: 1 }` | Single field | Lookup by assignee |

### Status state machine (service layer)

Schema allows any valid `TicketStatus` value on save. **Transitions** are validated in `updateTicketStatus()`:

| From | Allowed to |
|---|---|
| `Open` | `In Progress`, `Cancelled` |
| `In Progress` | `Resolved`, `Cancelled` |
| `Resolved` | `Closed` |
| `Closed` | *(none)* |
| `Cancelled` | *(none)* |

Source: `shared/statusTransitions.ts` → `ALLOWED_STATUS_TRANSITIONS`.

### Relationships

| Direction | Field | Cardinality |
|---|---|---|
| Ticket → User | `createdBy` (required) | Many tickets → one creator |
| Ticket → User | `assignedTo` (optional) | Many tickets → one assignee (or none) |
| Ticket → Comment | `Comment.ticketId` | One ticket → many comments |
| Ticket → StatusHistory | `StatusHistory.ticketId` | One ticket → many history rows |

---

## Comment

**Model:** `Comment`  
**Interface:** `IComment` (`backend/src/models/Comment.ts`)  
**Document type:** `CommentDocument` = `HydratedDocument<IComment>`

### Purpose

A message attached to a single ticket. Stored in its own collection (not embedded in `Ticket`) to avoid growing ticket documents.

### Fields

| Field | Mongoose type | TS type | Required | Default | `ref` |
|---|---|---|---|---|---|
| `_id` | ObjectId | — | Auto | Auto-generated | — |
| `ticketId` | ObjectId | `Types.ObjectId` | Yes | — | `"Ticket"` |
| `message` | String | `string` | Yes | — | — |
| `createdBy` | ObjectId | `Types.ObjectId` | Yes | — | `"User"` |
| `createdAt` | Date | — | Auto | `timestamps: { createdAt: true }` | — |

There is **no** `updatedAt` — comments are append-only at the schema level (`updatedAt: false`).

### Schema validation

| Field | Rules in `Comment.ts` |
|---|---|
| `ticketId` | `required`; `ref: "Ticket"` |
| `message` | `required`; `trim: true`; `maxlength: 2000` |
| `createdBy` | `required`; `ref: "User"` |

### API validation (additional)

`comment.validator.ts` — non-empty trimmed message, max 2000, valid ObjectIds. Service verifies ticket and user exist before insert.

### Indexes

```typescript
commentSchema.index({ ticketId: 1 });
commentSchema.index({ createdBy: 1 });
```

| Index | Purpose |
|---|---|
| `{ ticketId: 1 }` | List comments for a ticket (`GET .../comments`) |
| `{ createdBy: 1 }` | Lookup by author; user delete reference check |

### Referencing tickets

`ticketId` stores the `_id` of the parent `Ticket`. Queries use `{ ticketId }` — for example `Comment.find({ ticketId }).sort({ createdAt: 1 })` in `getCommentsByTicketId()`.

When a ticket is deleted, all comments with that `ticketId` are removed in the same transaction as the ticket delete (`ticket.service.ts`).

---

## StatusHistory

**Model:** `StatusHistory`  
**Interface:** `IStatusHistory` (`backend/src/models/StatusHistory.ts`)  
**Document type:** `StatusHistoryDocument` = `HydratedDocument<IStatusHistory>`

### Purpose

Immutable audit log for each successful status change via `PATCH /api/tickets/:id/status`. Not readable through a public API endpoint.

### Fields

| Field | Mongoose type | TS type | Required | Default | `ref` |
|---|---|---|---|---|---|
| `_id` | ObjectId | — | Auto | Auto-generated | — |
| `ticketId` | ObjectId | `Types.ObjectId` | Yes | — | `"Ticket"` |
| `fromStatus` | String | `TicketStatus` (optional) | No | — | — |
| `toStatus` | String | `TicketStatus` | Yes | — | — |
| `changedBy` | ObjectId | `Types.ObjectId` | Yes | — | `"User"` |
| `createdAt` | Date | — | Auto | `timestamps: { createdAt: true }` | — |

No `updatedAt` (append-only).

### Schema validation

| Field | Rules in `StatusHistory.ts` |
|---|---|
| `ticketId` | `required`; `ref: "Ticket"` |
| `fromStatus` | Optional; `enum: TICKET_STATUSES` (no `required`) |
| `toStatus` | `required`; `enum: TICKET_STATUSES` |
| `changedBy` | `required`; `ref: "User"` |

On each successful transition, the service sets `fromStatus` to the ticket’s previous status (always present in practice for transitions from `updateTicketStatus()`).

### Indexes

```typescript
statusHistorySchema.index({ ticketId: 1 });
statusHistorySchema.index({ ticketId: 1, createdAt: -1 });
statusHistorySchema.index({ changedBy: 1 });
```

| Index | Purpose |
|---|---|
| `{ ticketId: 1 }` | History per ticket |
| `{ ticketId: 1, createdAt: -1 }` | Ordered timeline (newest first) |
| `{ changedBy: 1 }` | User delete reference check |

---

## Validation layers

### 1. Mongoose schema (automatic on save)

Applies on `create`, `save`, and `findByIdAndUpdate` with `runValidators: true`:

- Required fields
- `trim` on strings
- `maxlength` on strings
- `enum` on `role`, `priority`, `status`, `fromStatus`, `toStatus`
- Unique `email`
- Email regex on `User.email`

Does **not** enforce:

- Title minimum length (5)
- Referential integrity (`createdBy`, `ticketId`, etc.)
- Status transition rules

### 2. HTTP validators (`express-validator`)

Run before controllers. See `backend/src/validators/`. Align with shared ticket length constants where applicable.

### 3. Service layer

| Check | Location |
|---|---|
| User exists | `assertUserExists()` in `userHelpers.ts` |
| Ticket exists | `assertTicketExists()` in `comment.service.ts`; ticket lookups in `ticket.service.ts` |
| Valid status transition | `isValidStatusTransition()` in `updateTicketStatus()` |
| User delete blocked if referenced | `assertUserHasNoReferences()` in `user.service.ts` |
| Duplicate email | MongoDB `11000` → `handleDatabaseError()` |

---

## Timestamps summary

| Model | `createdAt` | `updatedAt` |
|---|---|---|
| `User` | Yes (auto) | Yes (auto) |
| `Ticket` | Yes (auto) | Yes (auto) |
| `Comment` | Yes (auto) | No |
| `StatusHistory` | Yes (auto) | No |

---

## Cascade and lifecycle behaviour

| Operation | Behaviour | Implementation |
|---|---|---|
| Delete ticket | Removes related `comments` and `statushistories`, then ticket | Transaction in `deleteTicket()` |
| Delete user | Fails if referenced anywhere | `assertUserHasNoReferences()` |
| Status change | Appends `StatusHistory` row | Transaction in `updateTicketStatus()` |

These are **application-level** rules, not MongoDB foreign keys or Mongoose middleware.

---

## Design notes

- **References over embedding** — comments and status history live in separate collections so ticket documents stay small and lists can paginate comments independently.
- **Population at read time** — `createdBy` and `assignedTo` are stored as ObjectIds and expanded in API responses via `.populate()`.
- **Shared status definitions** — `TICKET_STATUSES` and transition map live in `shared/statusTransitions.ts` for backend/frontend parity.
- **Seed data** — `backend/src/utils/seed.ts` inserts users with `@support-ticket-seed.local` emails; seed cleanup uses `createdBy` on tickets to find related records.
