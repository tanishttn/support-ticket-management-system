# Data Model

## Overview

The application uses MongoDB with Mongoose ODM. Three collections are used:

- Users
- Tickets
- Comments

Relationships are maintained using ObjectId references.

---

## User

Purpose:
Represents employees who create or are assigned support tickets.

Fields

| Field | Type | Required | Description |
|--------|------|----------|-------------|
| _id | ObjectId | Yes | Primary key |
| name | String | Yes | User name |
| email | String | Yes | Unique email |
| role | String | Yes | Admin / Support / User |

Indexes

- email (unique)

---

## Ticket

Purpose:
Represents a support issue raised by an employee.

Fields

| Field | Type | Required | Description |
|--------|------|----------|-------------|
| _id | ObjectId | Yes | Primary key |
| title | String | Yes | Ticket title |
| description | String | Yes | Ticket description |
| priority | String | Yes | Low / Medium / High |
| status | String | Yes | Open / In Progress / Resolved / Closed / Cancelled |
| assignedTo | ObjectId | No | Reference to User |
| createdBy | ObjectId | Yes | Reference to User |
| createdAt | Date | Yes | Auto generated |
| updatedAt | Date | Yes | Auto generated |

Indexes

- status
- priority
- title (text index)

---

## Comment

Purpose:
Stores discussion against a ticket.

Fields

| Field | Type | Required | Description |
|--------|------|----------|-------------|
| _id | ObjectId | Yes | Primary key |
| ticketId | ObjectId | Yes | Reference to Ticket |
| message | String | Yes | Comment text |
| createdBy | ObjectId | Yes | Reference to User |
| createdAt | Date | Yes | Auto generated |

Indexes

- ticketId

---

## Relationships

User (1) -------- (Many) Ticket (createdBy)

User (1) -------- (Many) Ticket (assignedTo)

Ticket (1) ------ (Many) Comment

User (1) -------- (Many) Comment

---

## Validation Rules

Ticket

- Title required
- Description required
- Priority must be one of:
  - Low
  - Medium
  - High
- Status must follow state machine

Comment

- Message required
- Ticket must exist

User

- Email unique
- Name required

---

## Design Decisions

- MongoDB was selected because the ticket and comment model maps naturally to document-based storage.
- References are used instead of embedding comments to keep ticket documents lightweight and scalable.
- Mongoose timestamps automatically maintain audit information.