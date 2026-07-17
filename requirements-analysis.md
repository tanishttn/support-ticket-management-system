# Requirement Analysis

## Selected Project Option

Support Ticket Management System


# My Understanding

The objective is to build a support ticket management application for users to create, manage, track, and resolve support requests.

The system should provide a complete ticket lifecycle management workflow where users can:

- Create new support tickets.
- View and search existing tickets.
- Update ticket information.
- Assign tickets to users.
- Add comments for collaboration.
- Move tickets through a controlled status workflow.

The key business requirement is the implementation of a backend-enforced ticket status state machine. Ticket statuses cannot be changed arbitrarily; only predefined transitions are allowed.

The backend must act as the source of truth for business rules, ensuring invalid status changes are rejected regardless of frontend behavior.

The application should persist all data in MongoDB and maintain data availability after application restarts.


# Functional Requirements

## 1. User Management

### Requirement

Users are required for ticket creation, assignment, and commenting.

For the core implementation:

- Users will be seeded into the database.
- No user management UI is required.

### User Entity

Each user contains:

| Field | Description |
|---|---|
| id | Unique identifier |
| name | User display name |
| email | User email |
| role | User role |


### Expected Behaviour

- Users can be selected as ticket creators.
- Users can be assigned to tickets.
- Users can create comments.


---

# 2. Ticket Management

## Ticket Creation

Users should be able to create a support ticket.

A ticket should contain:

| Field | Description |
|---|---|
| title | Ticket title |
| description | Detailed issue description |
| priority | Ticket priority |
| status | Current ticket status |
| assignedTo | User responsible for handling ticket |
| createdBy | User who created the ticket |
| createdAt | Creation timestamp |
| updatedAt | Last update timestamp |


### Validation Rules

The backend must validate:

- Title is required.
- Description is required.
- Priority is required.
- Creator must exist.

Invalid ticket creation requests must be rejected.


---

## Ticket Listing

Users should be able to view all tickets.

The ticket list should display:

- Ticket title.
- Priority.
- Current status.
- Assigned user.
- Creation date.


The frontend should provide:

- Loading state.
- Empty state.
- Error state.


---

## Ticket Details

Users should be able to open a ticket detail page.

The detail page should display:

- Complete ticket information.
- Current status.
- Assigned user.
- Creator.
- Comments.
- Ticket timestamps.


---

## Ticket Updates

Users should be able to update:

- Title.
- Description.
- Priority.
- Assignee.


The backend should:

- Validate updated values.
- Persist changes.
- Update the updatedAt timestamp.


---

# 3. Ticket Status State Machine

The ticket lifecycle must follow predefined rules.

The available statuses are:
Open
In Progress
Resolved
Closed
Cancelled


## Allowed Transitions

The following transitions are valid:
Open
|
v
In Progress
|
v
Resolved
|
v
Closed



Cancellation flow:
Open ---------> Cancelled

In Progress ---> Cancelled



## Invalid Transitions

The backend must reject:
Closed -> Open

Closed -> In Progress

Closed -> Resolved

Resolved -> Open

Resolved -> In Progress

Cancelled -> Open

Cancelled -> In Progress


## State Machine Requirements

The status transition logic must:

- Exist in backend business logic.
- Be independent from frontend.
- Reject invalid transitions.
- Return meaningful error responses.
- Have integration test coverage.

