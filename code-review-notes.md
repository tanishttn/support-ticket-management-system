# Core Acceptance Criteria Gap Analysis

Assessment of the repository against the assignment’s **Core** scope (no auth). Status key: **PASS** / **PARTIAL** / **MISSING**.

---

## Executive Summary


| Category                      | PASS | PARTIAL | MISSING |
| ----------------------------- | ---- | ------- | ------- |
| Infrastructure (11 items)     | 8    | 2       | 1       |
| Mandatory features (14 items) | 8    | 6       | 0       |


**Overall:** The backend, state machine, search/filter, comments, and transition tests are in strong shape. The largest Core gaps are **ticket field editing in the UI** (#4–7), **incomplete ticket details** (#3), and **README setup instructions**. User-management UI is implemented but **not required** and should not be prioritized.

**Highest-priority next task:** Wire `TicketEditForm` into `TicketDetails.tsx` so title, description, priority, and reassignment work end-to-end via the UI.

---



## Infrastructure Requirements



### Frontend application — **PASS**


|                 |                                                                           |
| --------------- | ------------------------------------------------------------------------- |
| **Files**       | `frontend/` (React 19, Vite, React Router)                                |
| **Current**     | Routes for tickets (list, create, details), API layer, hooks, components. |
| **Missing**     | Nothing for Core scope.                                                   |
| **Next action** | None.                                                                     |


---



### Backend API — **PASS**


|                 |                                                                                                                      |
| --------------- | -------------------------------------------------------------------------------------------------------------------- |
| **Files**       | `backend/src/app.ts`, `routes/`, `controllers/`, `services/`                                                         |
| **Current**     | Express 5 + TypeScript. CRUD for tickets/users, nested comments, `PATCH /tickets/:id/status`, search/filter on list. |
| **Missing**     | Nothing for Core scope.                                                                                              |
| **Next action** | None.                                                                                                                |


---



### Database persistence — **PASS**


|                 |                                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| **Files**       | `backend/src/config/db.ts`, `backend/src/models/`                                                     |
| **Current**     | MongoDB via Mongoose. `User`, `Ticket`, `Comment`, `StatusHistory` models with timestamps on tickets. |
| **Missing**     | Nothing.                                                                                              |
| **Next action** | Document `MONGO_URI` in README.                                                                       |


---



### Database setup / migration scripts — **PARTIAL**


|                     |                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Files**           | `backend/src/config/db.ts`, `backend/src/models/`, `backend/.env.example`                                                 |
| **Current**         | Schemas define structure; Mongoose creates collections on first use. `MONGO_URI` required in `.env`.                      |
| **Missing**         | No documented setup flow. No explicit init/migration script (common for Mongoose, but assignment calls this out).         |
| **Next action**     | Add README section: install MongoDB / Atlas, copy `.env.example`, verify connection. Optional: `npm run db:check` script. |
| **Suggested tests** | None required; manual smoke test after restart.                                                                           |


---



### Seed / sample data — **PASS**


|                     |                                                                           |
| ------------------- | ------------------------------------------------------------------------- |
| **Files**           | `backend/src/utils/seed.ts`, `backend/package.json` (`npm run seed`)      |
| **Current**         | Idempotent seed: users, tickets (all statuses), comments, status history. |
| **Missing**         | Not referenced in README.                                                 |
| **Next action**     | Document `cd backend && npm run seed` in README.                          |
| **Suggested tests** | Optional script smoke test; not blocking.                                 |


---



### Input validation — **PASS** (backend) / **PARTIAL** (frontend)


|                     |                                                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Files**           | `backend/src/validators/`, `backend/src/models/`, `frontend/src/components/TicketForm.tsx`, `CommentForm.tsx`                                    |
| **Current**         | Backend: `express-validator` + Mongoose enums. Rejects direct `status` on create/PUT. Frontend: client validation on create ticket and comments. |
| **Missing**         | No client validation path for ticket **edit** (form exists but unwired).                                                                         |
| **Next action**     | Wire `TicketEditForm` with same validation/error pattern as `TicketForm`.                                                                        |
| **Suggested tests** | Integration tests for PUT `description` and `assignedTo` (currently only title/priority tested).                                                 |


---



### Error handling — **PASS**


|                 |                                                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Files**       | `backend/src/middlewares/error.middleware.ts`, `backend/src/utils/serviceError.ts`, `frontend/src/api/client.ts`           |
| **Current**     | Consistent `{ success, message, errors }` API responses. Global 404/500 middleware. Frontend `ApiError` with status codes. |
| **Missing**     | Nothing critical.                                                                                                          |
| **Next action** | None.                                                                                                                      |


---



### Keyword search — **PASS**


|                 |                                                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Files**       | `frontend/src/components/TicketFilters.tsx`, `backend/src/utils/searchHelpers.ts`, `backend/tests/ticket.test.ts` |
| **Current**     | Debounced search on list UI. Backend regex search on title + description. Integration test present.               |
| **Missing**     | None.                                                                                                             |
| **Next action** | None.                                                                                                             |


---



### Filter by status — **PASS**


|                 |                                                                                                                       |
| --------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Files**       | `frontend/src/components/TicketFilters.tsx`, `backend/src/services/ticket.service.ts`, `backend/tests/ticket.test.ts` |
| **Current**     | Status dropdown on list. `GET /api/tickets?status=...`. Combined with search. Tested.                                 |
| **Missing**     | None.                                                                                                                 |
| **Next action** | None.                                                                                                                 |


---



### Meaningful integration tests — **PARTIAL**


|                     |                                                                                                                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Files**           | `backend/tests/ticket.test.ts`, `statusTransitions.test.ts`, `comment.test.ts`, `user.test.ts`                                                                                                      |
| **Current**         | **46 tests passing.** Strong coverage: all 5 valid transitions, 11 invalid transitions, DB unchanged on rejection, status history, search/filter, bypass prevention. Unit tests for transition map. |
| **Missing**         | Thin coverage for comments (create only), users (create/list only), ticket PUT (title/priority only — not description/reassign). No frontend tests.                                                 |
| **Next action**     | Add PUT tests for `description` and `assignedTo` when wiring edit UI. Optional: comment validation rejection test.                                                                                  |
| **Suggested tests** | `PUT` updates description; `PUT` assigns/unassigns user; `POST` comment with empty message → 400.                                                                                                   |


---



### README setup instructions — **MISSING**


|                     |                                                                                                 |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| **Files**           | `README.md`                                                                                     |
| **Current**         | One-line description only.                                                                      |
| **Missing**         | Prerequisites, env setup, install/run commands (backend + frontend), seed, test, API docs link. |
| **Next action**     | Expand README (highest documentation priority). Link `api-contract.md`, Postman collections.    |
| **Suggested tests** | N/A — follow README on clean machine to verify.                                                 |


---



## Mandatory Features (1–14)



### 1. Create a ticket via UI — **PASS**


|                 |                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Files**       | `frontend/src/pages/CreateTicket.tsx`, `TicketForm.tsx`, `useCreateTicket.ts`                                       |
| **Current**     | Form at `/tickets/create`. Submits to API. Defaults `createdBy` from seeded users. Navigates to details on success. |
| **Missing**     | Requires at least one user in DB (seed first).                                                                      |
| **Next action** | Document seed requirement in README.                                                                                |


---



### 2. List tickets — **PASS**


|                 |                                                                     |
| --------------- | ------------------------------------------------------------------- |
| **Files**       | `frontend/src/pages/Tickets.tsx`, `useTickets.ts`, `TicketCard.tsx` |
| **Current**     | Loads from `GET /api/tickets`. Loading, error, empty states.        |
| **Missing**     | None.                                                               |
| **Next action** | None.                                                               |


---



### 3. View ticket details — **PARTIAL**


|                     |                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| **Files**           | `frontend/src/pages/TicketDetails.tsx`, `useTicketDetails.ts`                                     |
| **Current**         | Shows title, description, priority, status, timestamps, status form, comments.                    |
| **Missing**         | **Assignee** (`assignedTo`) and **creator** (`createdBy`) not displayed, though API returns them. |
| **Next action**     | Add creator and assignee to the detail grid.                                                      |
| **Suggested tests** | Manual UI check; API already populates both fields.                                               |


---



### 4. Update title — **PARTIAL**


|                     |                                                                                                                                  |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Files**           | `backend/src/services/ticket.service.ts`, `frontend/src/components/TicketEditForm.tsx` (unused), `frontend/src/api/ticketApi.ts` |
| **Current**         | Backend `PUT /api/tickets/:id` supports `title`. `TicketEditForm` built but **not imported or rendered** anywhere.               |
| **Missing**         | No UI to edit and save title. `useTicketDetails` has no `updateTicket`.                                                          |
| **Next action**     | Wire edit form into ticket details with save/cancel.                                                                             |
| **Suggested tests** | Extend `PUT` integration test (already partial).                                                                                 |


---



### 5. Update description — **PARTIAL**


|                     |                                                                               |
| ------------------- | ----------------------------------------------------------------------------- |
| **Files**           | Same as #4                                                                    |
| **Current**         | Backend supports `description` on PUT. Form field exists in `TicketEditForm`. |
| **Missing**         | No UI flow.                                                                   |
| **Next action**     | Same as #4.                                                                   |
| **Suggested tests** | `PUT` with new description; assert persistence.                               |


---



### 6. Update priority — **PARTIAL**


|                     |                                                                                           |
| ------------------- | ----------------------------------------------------------------------------------------- |
| **Files**           | Same as #4                                                                                |
| **Current**         | Backend supports `priority` on PUT. Form has priority dropdown. PUT test covers priority. |
| **Missing**         | No UI flow.                                                                               |
| **Next action**     | Same as #4.                                                                               |
| **Suggested tests** | Already partially covered via API test.                                                   |


---



### 7. Reassign ticket — **PARTIAL**


|                     |                                                                                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| **Files**           | `backend/src/services/ticket.service.ts` (`assignedTo`), `TicketEditForm.tsx`                        |
| **Current**         | Backend supports assign/unassign (`assignedTo` / `null`). Form has assignee dropdown from users API. |
| **Missing**         | No UI flow. Current assignee not shown on details page.                                              |
| **Next action**     | Wire edit form; show assignee on details.                                                            |
| **Suggested tests** | `PUT` with valid `assignedTo`; `PUT` with `null` to unassign; invalid user id → 404.                 |


---



### 8. Change ticket status (state machine) — **PASS**


|                     |                                                                                                                                                                       |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Files**           | `backend/src/constants/statusTransitions.ts`, `ticket.service.ts`, `frontend/src/utils/ticketStatus.ts`, `TicketStatusForm.tsx`                                       |
| **Current**         | All 5 required transitions enforced on backend. Frontend shows only valid next statuses. Invalid API attempts show error. Direct status bypass blocked on create/PUT. |
| **Missing**         | None for Core.                                                                                                                                                        |
| **Next action**     | None.                                                                                                                                                                 |
| **Suggested tests** | Already comprehensive (see #18–19 below).                                                                                                                             |


---



### 9. Add comments — **PASS**


|                 |                                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------------- |
| **Files**       | `TicketComments.tsx`, `CommentForm.tsx`, `useTicketComments.ts`, `backend/src/services/comment.service.ts` |
| **Current**     | Comment list + form on ticket details. Empty comments rejected. Persists to MongoDB.                       |
| **Missing**     | None for Core.                                                                                             |
| **Next action** | Optional: integration test for empty comment rejection.                                                    |


---



### 10. Keyword search — **PASS**

(Same as infrastructure — covered above.)

---



### 11. Filter by status — **PASS**

(Same as infrastructure — covered above.)

---



### 12. Persist data after restart — **PASS**


|                 |                                                                               |
| --------------- | ----------------------------------------------------------------------------- |
| **Files**       | MongoDB + Mongoose models                                                     |
| **Current**     | All entities stored in MongoDB. Survives app restart when MongoDB is running. |
| **Missing**     | Not documented in README.                                                     |
| **Next action** | Document in README.                                                           |


---



### 13. Backend validation — **PASS**


|                 |                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------- |
| **Files**       | `backend/src/validators/`, models, services                                                     |
| **Current**     | Route validation, schema enums, business rules (transitions, user existence, no direct status). |
| **Missing**     | None material.                                                                                  |
| **Next action** | None.                                                                                           |


---



### 14. Meaningful frontend error states — **PARTIAL**


|                     |                                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Files**           | `frontend/src/api/client.ts`, pages/components                                                                      |
| **Current**         | Loading/error/retry on list, details, create, comments, status update, delete. Field-level errors on create ticket. |
| **Missing**         | No error UX for ticket edit (#4–7). Status errors show message only (not `errors` array detail).                    |
| **Next action**     | Add edit error handling when wiring `TicketEditForm` (mirror `TicketForm.mapApiFieldErrors`).                       |
| **Suggested tests** | Manual: submit invalid edit, verify inline errors.                                                                  |


---



## Mandatory Tests (State Machine)



### Valid transitions succeed — **PASS**


|                 |                                                                                          |
| --------------- | ---------------------------------------------------------------------------------------- |
| **Files**       | `backend/tests/ticket.test.ts`, `statusTransitions.test.ts`                              |
| **Current**     | Individual tests for all 5 transitions; full Open→Closed chain; status history recorded. |
| **Missing**     | None.                                                                                    |
| **Next action** | None.                                                                                    |


---



### Invalid transitions rejected — **PASS**


|                 |                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| **Files**       | `backend/tests/ticket.test.ts`                                                                          |
| **Current**     | 11 invalid cases; asserts 400, message, error detail, unchanged DB status, unchanged history count.     |
| **Missing**     | Assignment examples `Closed → Open` and `Resolved → Open` not named explicitly (similar cases covered). |
| **Next action** | Optional: add those two explicit tests for criteria parity.                                             |


---



## Conflicts With Assignment


| Item                               | Issue                                                                                                                                                 | Severity                                                                                       |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **User management UI**             | Assignment: *"Users are seeded only. No user-management UI required."* App has full `/users` CRUD UI (`Users.tsx`, `CreateUser.tsx`, `EditUser.tsx`). | Low — does not break Core, but evaluators may expect no user UI. Not wrong, just out of scope. |
| **Delete ticket UI**               | Not a Core requirement; exposed on ticket details.                                                                                                    | Low — harmless extra.                                                                          |
| **StatusHistory entity**           | Not in Core entity list; used for audit on transitions.                                                                                               | None — supports state machine, fine to keep.                                                   |
| `zod` **dependency**               | Listed in `package.json` but unused.                                                                                                                  | Low — dead dependency.                                                                         |
| **Duplicated state machine**       | `statusTransitions.ts` (backend) and `ticketStatus.ts` (frontend) can drift.                                                                          | Medium — backend is source of truth; acceptable if kept in sync.                               |
| **Ticket creation requires users** | `useCreateTicket` fails without seeded users.                                                                                                         | Expected — aligns with "users are seeded"; must document in README.                            |


No implementation **violates** assignment rules. Main tension is **scope creep** (user UI) vs. **missing Core UI** (ticket edit).

---



## Unnecessary Stretch Work to Avoid

Do **not** prioritize these before Core gaps are closed:

1. **User management UI** — already built; do not extend further.
2. **Authentication / authorization** — explicitly out of scope.
3. **Frontend unit/E2E test framework** — backend integration tests satisfy Core; add only if time permits.
4. **Formal migration framework** — Mongoose schemas are sufficient; document setup instead.
5. **Shared monorepo package for state machine** — nice-to-have; manual sync is fine for assignment.
6. **Pagination polish** — backend has it; not a Core gap.
7. **Postman collection expansion** — `api-contract.md` and existing collections are enough.
8. **Removing delete ticket** — low risk to leave as-is.

---



## Highest-Priority Next Task

**Wire ticket editing into the UI** (`TicketEditForm` → `TicketDetails.tsx`):

1. Add edit mode (or always-visible form) on ticket details.
2. Call `updateTicket()` from `ticketApi.ts` via `useTicketDetails` (or new hook).
3. Display **creator** and **assignee** on the detail page.
4. Handle API validation errors like `TicketForm` does.
5. Add PUT integration tests for `description` and `assignedTo`.

**Second priority:** Expand `README.md` with full setup instructions (unblocks evaluators).

**Third priority:** Optional explicit tests for `Closed → Open` and `Resolved → Open`.

---



## Quick Reference Matrix


| #   | Requirement              | Status  |
| --- | ------------------------ | ------- |
| —   | Frontend app             | PASS    |
| —   | Backend API              | PASS    |
| —   | DB persistence           | PASS    |
| —   | DB setup/migration       | PARTIAL |
| —   | Seed data                | PASS    |
| —   | Input validation         | PARTIAL |
| —   | Error handling           | PASS    |
| —   | Integration tests        | PARTIAL |
| —   | README                   | MISSING |
| 1   | Create ticket (UI)       | PASS    |
| 2   | List tickets             | PASS    |
| 3   | View details             | PARTIAL |
| 4   | Update title             | PARTIAL |
| 5   | Update description       | PARTIAL |
| 6   | Update priority          | PARTIAL |
| 7   | Reassign ticket          | PARTIAL |
| 8   | Status state machine     | PASS    |
| 9   | Add comments             | PASS    |
| 10  | Keyword search           | PASS    |
| 11  | Filter by status         | PASS    |
| 12  | Persist after restart    | PASS    |
| 13  | Backend validation       | PASS    |
| 14  | Frontend error states    | PARTIAL |
| —   | Valid transition tests   | PASS    |
| —   | Invalid transition tests | PASS    |


**Estimated Core completion:** ~75–80%. Closing the ticket-edit UI gap and README would bring the project to full Core acceptance.