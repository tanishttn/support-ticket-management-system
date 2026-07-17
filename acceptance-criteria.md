# Acceptance Criteria


## Core Features

### Ticket Creation

- [ ] User can create a ticket from the UI.
- [ ] Ticket requires title and description.
- [ ] Created ticket is stored in MongoDB.
- [ ] Newly created ticket has default status "Open".


### Ticket Listing

- [ ] User can view all tickets.
- [ ] Tickets are loaded from the database.
- [ ] Loading and error states are displayed.


### Ticket Details

- [ ] User can open a ticket detail page.
- [ ] Ticket details show:
  - Title
  - Description
  - Priority
  - Status
  - Assignee
  - Creator
  - Comments


### Ticket Updates

- [ ] User can update:
  - Title
  - Description
  - Priority
  - Assignee

- [ ] Updated information persists after refresh.


## Status State Machine

### Valid Transitions

The following transitions must succeed:

- [ ] Open → In Progress
- [ ] In Progress → Resolved
- [ ] Resolved → Closed
- [ ] Open → Cancelled
- [ ] In Progress → Cancelled


### Invalid Transitions

The following must fail:

- [ ] Closed → Open
- [ ] Closed → Resolved
- [ ] Resolved → Open
- [ ] Cancelled → Open
- [ ] Cancelled → In Progress


### Backend Enforcement

- [ ] Backend rejects invalid transitions.
- [ ] Error response explains why transition failed.
- [ ] Frontend displays transition errors clearly.


## Comments

- [ ] User can add a comment.
- [ ] Empty comments are rejected.
- [ ] Comments appear on ticket details page.
- [ ] Comment data persists after restart.


## Search and Filtering

- [ ] User can search tickets using keywords.
- [ ] Search works against title and description.
- [ ] User can filter tickets by status.


## Validation

- [ ] Backend validates required fields.
- [ ] Invalid requests return meaningful errors.
- [ ] Frontend displays validation messages.


## Persistence

- [ ] Application data remains available after restart.
- [ ] MongoDB connection works using environment variables.


## Testing

- [ ] Integration tests cover valid state transitions.
- [ ] Integration tests cover invalid state transitions.
- [ ] All tests pass before submission.


## Documentation

- [ ] README contains setup instructions.
- [ ] Database setup is documented.
- [ ] API endpoints are documented.
- [ ] AI usage is documented.