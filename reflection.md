# Reflection

**Candidate:** Tanish  
**Project:** Support Ticket Management System (Core scope)  
**Primary AI tool:** Cursor

---

## What I Built

I built a full-stack **Support Ticket Management System** for internal support teams to create, track, update, comment on, search, and progress tickets through a controlled lifecycle. Authentication was intentionally left out of Core scope; the API is open and the UI selects seeded users for `createdBy`, `changedBy`, and comment authorship.

### Frontend

The frontend is a **React 19 + Vite** single-page application with React Router. Core ticket routes are `/tickets` (list), `/tickets/create` (create), and `/tickets/:id` (details). I also implemented a user-management UI at `/users` that goes beyond the Core minimum (seed-only users), but it does not block Core functionality.

Implemented UI capabilities include:

- **Ticket listing** with cards, loading/empty/error states, and a retry action on failure (`Tickets.tsx`, `TicketCard.tsx`, `useTickets.ts`)
- **Ticket creation** via a reusable form with client-side validation (`CreateTicket.tsx`, `TicketForm.tsx`, `useCreateTicket.ts`)
- **Ticket details** showing title, description, priority, status, creator, assignee, and timestamps (`TicketDetails.tsx`, `useTicketDetails.ts`)
- **Ticket updates** through an inline edit form for title, description, priority, and assignee (`TicketEditForm.tsx` wired into `TicketDetails.tsx`)
- **Ticket reassignment** and unassignment via the edit form (backed by `PUT /api/tickets/:id`)
- **Status changes** through a dedicated form that only offers allowed next statuses (`TicketStatusForm.tsx`, `utils/ticketStatus.ts`)
- **Comments** on the detail page (`TicketComments.tsx`, `CommentForm.tsx`, `CommentList.tsx`)
- **Keyword search** and **status filtering** on the list page with debounced search (`TicketFilters.tsx`)

The API layer uses a shared `fetch` client with typed errors (`frontend/src/api/client.ts`) and resource-specific modules for tickets, users, and comments.

### Backend API

The backend is **Express 5 + TypeScript** with a layered architecture: routes → validators → controllers → services → Mongoose models.

Implemented endpoints include:

- **Users:** full CRUD at `/api/users`
- **Tickets:** create, list (with search, status, priority filters, and pagination), get by id, update fields, patch status, delete
- **Comments:** nested `POST/GET /api/tickets/:ticketId/comments`
- **Health check:** `GET /api/health`

Business rules are enforced in the service layer, not only in the UI. Status cannot be set on create or changed via `PUT`; it must go through `PATCH /api/tickets/:id/status`.

### MongoDB persistence

Data persists in **MongoDB** via Mongoose models:

- **User** — `name`, unique `email`, `role` (`Admin`, `Support`, `User`)
- **Ticket** — `title`, `description`, `priority`, `status` (default `Open`), optional `assignedTo`, required `createdBy`
- **Comment** — `ticketId`, `message`, `createdBy`
- **StatusHistory** — audit records for successful status transitions (`fromStatus`, `toStatus`, `changedBy`)

Ticket delete and status update use **MongoDB transactions** so related comments, history, and ticket state stay consistent.

Local development uses **Docker Compose** (`docker-compose.yml`) for a persistent MongoDB volume. Connection is configured through `MONGO_URI` in `backend/.env`.

### Status state machine

The transition rules live in `shared/statusTransitions.ts` and are enforced in `ticket.service.ts`. The five required valid transitions are:

- Open → In Progress
- In Progress → Resolved
- Resolved → Closed
- Open → Cancelled
- In Progress → Cancelled

**Invalid transitions are rejected by the backend** with HTTP `400`, a clear message, and a field error on `status`. Failed transitions do not change the ticket status or append status history.

### Backend validation and error handling

Validation uses `express-validator` on routes plus shared limits in `shared/ticketValidation.ts`. API errors follow a consistent shape: `{ success: false, message, errors: [{ field, message }] }` via `ServiceError` and global middleware (`error.middleware.ts`, `notFound.middleware.ts`).

### Seed / sample data

`npm run seed` (`backend/src/utils/seed.ts`) idempotently inserts sample users, tickets (one per status), comments, and status history. Seed records use `@support-ticket-seed.local` emails and are cleaned up before re-insert.

### Integration tests

Backend integration tests use **Jest + Supertest** against the real Express app, with **MongoMemoryReplSet** in `backend/tests/setup.ts` so tests do not depend on a local MongoDB instance. The last recorded run in `test-results.md` shows **55 tests passed** across four suites: `ticket.test.ts`, `user.test.ts`, `comment.test.ts`, and `statusTransitions.test.ts`.

There are **no frontend or E2E automated tests** in this repository. UI behaviour was implemented and exercised manually during development but is not verified by an automated suite.

---

## How I Used AI Across the Lifecycle

I used **Cursor** as an engineering assistant across the full lifecycle, not as a code generator I accepted blindly. Recorded prompts and outcomes are archived in `ai-prompts/`; workflow context lives in `tool-specific/cursor-workflow/`.

### Requirement analysis

Early sessions were **read-only**: I asked Cursor to review planning documents, identify entities, and compare the backend against requirements before writing more code (`ai-prompts/planning.md`). This produced `requirements-analysis.md`, entity lists, and gap analyses that I checked against the assignment scope.

I also ran a dedicated **authentication scope review** to confirm login, JWT, and role-based API authorization were not implemented—and should not be—for Core (`ai-prompts/planning.md`, Activity 6).

### Planning

Cursor helped turn requirements into a **milestone plan** (`implementation-plan.md`: setup → database → APIs → state machine → frontend → testing/docs) and a task log (`tool-specific/cursor-workflow/tasks.md`). I used these to sequence work in vertical slices rather than building everything at once.

### Design

Design sessions focused on schemas, API contracts, and the state machine (`ai-prompts/design.md`). I asked for analysis first (“do not write code yet”) and then implemented models and shared transition rules that matched `data-model.md` and `api-contract.md`.

A deliberate design choice I kept: **StatusHistory** as a fourth collection for audit, even when early analysis only listed three core entities.

### Implementation

Implementation was **incremental** (`ai-prompts/implementation.md`):

1. Express + MongoDB foundation
2. Mongoose schemas and seed script
3. Backend API layer (tickets, users, nested comments)
4. Frontend API client and hooks
5. Ticket list, create, details, edit, status, and comments UI

I constrained prompts with rules like “do not modify unrelated features” and “one feature per prompt,” documented in `cursor-rules-or-instructions.md`.

### Testing

Cursor helped set up the test harness and expand coverage (`ai-prompts/testing.md`): initial Supertest suites, Jest + TypeScript configuration, `mongodb-memory-server`, upgrade to **MongoMemoryReplSet** for transaction tests, and expanded status transition matrices.

### Debugging

When builds or tests failed, I pasted terminal output into Cursor and asked for root-cause fixes (`ai-prompts/debugging.md`). Notable issues included Jest import errors, MongoDB connection refused in tests, and replica-set initialization for transactions.

### Code review

I ran **read-only** AI code reviews before accepting fix batches (`ai-prompts/code-review.md`, `code-review-notes.md`). Reviews compared the codebase to mandatory features, flagged missing middleware, thin transition tests, and duplication. I then approved a subset of fixes (e.g. transactional delete, unified errors, shared transition map, expanded user/comment tests) and explicitly rejected out-of-scope items like adding authentication during Core.

### Documentation

Cursor assisted with API contracts, UI flows, design notes, README setup instructions, and workflow artifacts (`ai-prompts/documentation.md`). I treated documentation as a deliverable tied to acceptance criteria, not an afterthought.

---

## What AI Helped With Most

Based on the actual workflow, Cursor was most useful in these areas:

1. **Breaking down requirements** — Turning a large assessment brief into entities, endpoints, milestones, and checklists I could implement one slice at a time.

2. **Structuring the backend** — Consistent routes/controllers/services/validators layout, `ServiceError` pattern, and nested comment routes without me designing every file from scratch.

3. **State machine design and tests** — Defining `shared/statusTransitions.ts`, enforcing transitions in the service layer, and generating integration tests for valid paths, invalid paths, bypass attempts (status on create/PUT), and status history assertions.

4. **Test infrastructure** — Diagnosing Jest + TypeScript failures and refactoring to in-memory MongoDB with a replica set so transaction-based code could be tested reliably.

5. **Gap analysis and code review** — Structured read-only reviews that surfaced real issues (unwired error middleware, missing transition tests, non-atomic status updates) with file-level references I could verify before changing code.

6. **Documentation at scale** — Drafting `api-contract.md`, `data-model.md`, and workflow docs from the implemented codebase, which saved time but still required me to correct stale or over-claimed statements.

Cursor was less helpful when I needed **judgment calls on scope** (e.g. user-management UI vs Core minimum)—I had to make those decisions myself and document them.

---

## What AI Got Wrong or Where AI Output Needed Correction

I did not treat Cursor output as correct by default. These are issues I can verify from the repository and prompt history:

### Jest and TypeScript configuration

Early tests failed with `SyntaxError: Cannot use import statement outside a module`. Cursor’s fix path was correct in principle (ts-jest, `jest.config.js`, `tsconfig.test.json`), but it took an explicit debugging pass with the actual error output before `npm test` ran cleanly (`ai-prompts/testing.md`, `ai-prompts/debugging.md`).

### MongoDB in tests

Tests initially expected MongoDB at `127.0.0.1:27017` and failed with `ECONNREFUSED`. I refactored to `mongodb-memory-server` and later to **MongoMemoryReplSet** with WiredTiger when transaction-based status updates and deletes required a replica set (`backend/tests/setup.ts`).

### Transaction test setup

A first attempt at in-memory replica set configuration did not initialize correctly; I rejected the idea of **removing transactions from production code** just to simplify tests and instead fixed the test harness (`ai-prompts/testing.md`, Activity 4).

### TypeScript vs filename mismatches

Some early prompts referenced `server.js` / `app.js` while the project was TypeScript. I accepted the structure but implemented `.ts` entry points to match `tsconfig.json` (`ai-prompts/implementation.md`).

### Stale or overstated documentation

AI-assisted gap analyses sometimes lagged behind the code—for example, `code-review-notes.md` once described `TicketEditForm` as unwired and creator/assignee as missing, even after `TicketDetails.tsx` had been updated. I had to re-check the actual files before trusting review documents.

Similarly, some docs reference **65 tests** while `test-results.md` records **55 passed**. I treat the recorded Jest output as the source of truth until I re-run the suite.

### Recommendations I rejected

- **Authentication middleware** during Core implementation (explicitly out of scope)
- **Auto-seed on server start** (preferred explicit `npm run seed`)
- **Converting the app to CommonJS** to appease Jest
- **Removing MongoDB transactions** to avoid replica-set test setup
- **Stretch features** (notifications, auth) prioritized over Core UI gaps when reviews suggested them

### Optional entities

Early analysis correctly excluded tags, categories, and attachments. I kept scope tight rather than accepting feature creep from generic AI suggestions.

---

## How I Validated AI Output

I validated AI-generated suggestions through a mix of automated checks, spec comparison, and manual review:

1. **Read the diff** — I inspected generated code for scope creep, insecure patterns, and consistency with existing conventions before keeping changes.

2. **Compared against requirements** — I checked implementations against `requirements-analysis.md`, `api-contract.md`, `acceptance-criteria.md`, and `tool-specific/cursor-workflow/acceptance-criteria.md`.

3. **Ran integration tests** — `cd backend && npm test` was the main gate after backend changes. The suite covers ticket CRUD, search/filter, user validation, comments, and status transitions (valid and invalid).

4. **Verified state machine behaviour** — Integration tests assert HTTP `400` on invalid transitions, unchanged DB status, and unchanged status history count (`expectRejectedTransition` in `ticket.test.ts`). Unit tests in `statusTransitions.test.ts` keep the shared and backend transition maps in sync.

5. **Ran the dev server** — `npm run dev` for backend and frontend to confirm MongoDB connection, API responses, and UI flows.

6. **Used Postman** — `backend/docs/Support-Ticket-API.postman_collection.json` for manual API smoke tests (`candidate-info.md`).

7. **Tested with real MongoDB** — Docker Compose + `npm run seed` for persistent local data; README documents restart persistence checks via `curl`.

8. **Manual frontend verification** — I exercised create, list, detail, edit, status change, comments, and filters in the browser. This is not captured by automated tests in the repo.

9. **Read-only code review before fixes** — I ran AI reviews with “do not change code,” mapped findings to priority (H/M/L), then implemented only approved items and re-ran tests.

10. **Rejected unverified claims** — If AI documentation said something was “complete” without test or file evidence, I marked it “not verified” in acceptance checklists rather than checking the box.

---

## What I Would Improve Next

### AI workflow and prompts

- **Define acceptance criteria earlier** in the Cursor workflow folder and keep them updated as the single verification source—reduces drift between `code-review-notes.md` and the actual code.
- **Commit documentation with the code** it describes; uncommitted `ai-prompts/` updates are easy to lose at submission time.
- **Paste smaller, focused context** (@-reference `project-context.md` / `spec.md`) instead of relying on the model to infer architecture from scattered files.
- **Ask for read-only analysis first** more consistently before implementation prompts—this pattern worked well for planning and reviews.

### Testing depth

- Add **frontend or E2E tests** (e.g. Playwright) for Core UI flows currently marked “requires manual verification.”
- Add missing API tests: dedicated `GET /api/tickets/:id`, and explicit integration cases for `Closed → Resolved` and `Cancelled → In Progress` (enforced in code but not named in integration tests today).
- Re-run `npm test` and refresh `test-results.md` so test counts are consistent across docs.

### Code review and quality

- Run periodic **diff-based review** after large AI batches, not only milestone reviews.
- Remove dead dependencies flagged in review (e.g. unused `zod` in `backend/package.json`) when time allows.
- Consider **committing lockfiles** for reproducible installs (currently gitignored).

### Documentation and process

- Keep gap-analysis docs synchronized with implementation or generate them from acceptance criteria automatically.
- Complete lifecycle artifacts (`reflection.md`, `pr-description.md`) earlier in the process.

### Stretch / future possibilities (not implemented)

These are realistic next steps but **not part of Core** as submitted:

- **Authentication and role-based authorization** (JWT, protected routes)
- **CI pipeline** (GitHub Actions running `npm test` on push)
- **OpenAPI/Swagger** in addition to `api-contract.md`
- **Additional unit tests** for pure helpers outside integration coverage
- **E2E test suite** for regression safety

Note: **Docker Compose for local MongoDB** and **API pagination** on list endpoints are already implemented; **authentication** and **CI** are not.

---

## Reusable Workflow

This is the AI-assisted workflow I would reuse on future projects:

1. **Understand requirements** — Read the brief; capture scope boundaries (what is in/out, e.g. no auth for Core).

2. **Create acceptance criteria** — Write testable checkboxes before coding; separate “implemented” from “verified.”

3. **Create architecture/design** — Entities, API contract, state rules, folder structure—validate read-only with AI first.

4. **Create implementation tasks** — Milestones and a task log (`tasks.md`) mapping work to files and evidence.

5. **Provide project context to AI** — `@` reference a persistent context doc (stack, conventions, non-negotiable rules).

6. **Implement in small increments** — One vertical slice per prompt (API → test → UI); forbid unrelated edits.

7. **Validate generated code** — Read diffs; run linters/tests; compare to acceptance criteria.

8. **Write tests** — Prefer integration tests for APIs; isolate test DB from development data.

9. **Debug failures with AI assistance** — Paste exact terminal errors; require “do not change application logic” when fixing test config only.

10. **Perform AI-assisted code review** — Read-only review against criteria; prioritize fixes; reject out-of-scope suggestions.

11. **Manually review changes** — I remain responsible for merges, security, and scope decisions.

12. **Document decisions and lessons learned** — Prompt history, acceptance status, reflection, and honest gaps for submission evidence.

---

## Responsible AI Usage

AI tools are powerful assistants but not trustworthy authorities. I followed these practices:

### Do not share unnecessarily

I did not paste into Cursor:

- **Secrets** — API keys, tokens, passwords, private keys, or production `MONGO_URI` credentials
- **Production credentials** — live database connection strings with real usernames/passwords
- **Personal or customer data** — real user records, PII, or proprietary customer content
- **Sensitive company information** — unreleased business data or internal security details

Configuration uses **placeholders** in `backend/.env.example` and documentation (`<password>`, `<username>`). Actual `.env` files are gitignored.

### Review and validate everything

- AI-generated code can be **syntactically fine but wrong** for the domain (e.g. allowing invalid status transitions if enforcement is only in the UI).
- AI reviews can be **stale or overconfident**—always verify against files and tests.
- AI documentation can **over-claim** completion; I used checkboxes tied to test names or manual verification labels.
- **Security-sensitive features** (auth, authorization, input sanitization beyond validation) deserve explicit human review before any deployment.

For this assessment, Cursor accelerated implementation and review, but **I owned scope, correctness, and submission quality**. The integration test suite and acceptance criteria exist precisely so AI output is checked against behaviour the assignment requires—not assumed.
