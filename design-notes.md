# Design Notes

## Architecture Overview

The application follows a layered architecture.

React UI

↓

Express REST API

↓

Controller Layer

↓

Service Layer

↓

Repository Layer

↓

MongoDB

---

## Frontend Design

Technology

- React
- TypeScript
- React Router
- Axios

Main Pages

- Dashboard
- Ticket List
- Ticket Details
- Create Ticket
- Edit Ticket

Reusable Components

- Ticket Card
- Status Badge
- Priority Badge
- Comment List
- Search Bar

---

## Backend Design

Layers

Controllers

Responsible for

- Receiving requests
- Returning responses

Services

Responsible for

- Business logic
- Status transition validation

Repositories

Responsible for

- MongoDB operations

Models

Responsible for

- Database schema

---

## Validation Strategy

Frontend

- Required field validation
- Friendly error messages

Backend

- Zod validation
- Mongoose validation

Backend validation is treated as the source of truth.

---

## Error Handling

Global Express middleware

Handles

- Validation errors
- Not Found
- Internal Server Errors
- MongoDB errors

Consistent API response

{
  success: false,
  message: "",
  errors: []
}

---

## Logging

Morgan for request logging.

---

## Database

MongoDB

Collections

- Users
- Tickets
- Comments

---

## Security

- Environment variables
- Helmet
- CORS
- No secrets committed

---

## Testing Strategy

Integration Tests

- Create Ticket
- Update Ticket
- Search Ticket
- Add Comment
- Status Transition

Unit Tests

- Service methods
- Status transition validator

---

## AI Usage

Cursor is used for

- Planning
- Code generation
- Refactoring
- Test generation
- Documentation

All generated code is manually reviewed before acceptance.