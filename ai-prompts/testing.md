# Testing — Support Ticket Management System

Test tooling setup, integration suites, and coverage expansion activities.

---

## Prompt/Activity 1 — Initial API integration tests

### Context
After ticket, user, and comment APIs were implemented.

### Prompt or Prompt Summary
```
Setup API testing.

Create tests/
 ├── ticket.test.js
 ├── user.test.js
 └── comment.test.js

Ticket: create, fetch, update, delete
User: create, fetch users
Comment: create comment

Use Jest and Supertest.
Follow existing project configuration.
```

### AI Response Summary
Created three integration test files using Supertest against Express `app`. Happy-path coverage for core CRUD operations.

### What I Accepted
- Integration tests over unit mocks for API layer
- Supertest + Jest as stack

### What I Changed
- Files later converted to `.ts` (Activity 2)

### What I Rejected
N/A

### Why
Core requirement for meaningful integration tests.

### Validation
- `backend/tests/ticket.test.ts`, `user.test.ts`, `comment.test.ts`
- Git: `c6b2e38` chore: setup api and testing

---

## Prompt/Activity 2 — Jest + TypeScript configuration

### Context
Tests failed with ESM/import errors.

### Prompt or Prompt Summary
```
Review the backend testing setup.

Jest fails with:
SyntaxError: Cannot use import statement outside a module

Tasks:
1. Configure Jest for TypeScript using ts-jest
2. Create or update jest.config
3. Ensure tsconfig is compatible
4. Convert tests to TypeScript if necessary
5. Remove incorrect CommonJS require() usage
6. Ensure Supertest imports app correctly
7. Do not change application logic

After the changes, npm test should execute successfully.
```

### AI Response Summary
Configured `jest.config.js`, `tsconfig.test.json`, and TypeScript test files. Supertest imports `app` from compiled TypeScript source path.

### What I Accepted
- ts-jest for backend tests
- No application logic changes during test tooling fix

### What I Changed
**To be completed from my actual Cursor history** for exact config values.

### What I Rejected
Rewriting app code to CommonJS solely for Jest

### Why
Project is TypeScript-first; tests must match module system.

### Validation
- `ai-prompts/testing.md` prompt 1 (original)
- `npm test` runs without import syntax errors

---

## Prompt/Activity 3 — In-memory MongoDB for tests

### Context
Tests required local MongoDB on `127.0.0.1:27017`.

### Prompt or Prompt Summary
```
Refactor the test setup to use mongodb-memory-server.

Requirements:
1. Install and configure mongodb-memory-server
2. Update tests/setup.ts:
   - Start in-memory MongoDB before all tests
   - Connect Mongoose
   - Clear collections after each test
   - Stop and close after all tests
3. Do not connect to development database during tests
4. Explain all changes
```

### AI Response Summary
Added `mongodb-memory-server` and `backend/tests/setup.ts` with lifecycle hooks. Tests no longer depend on local MongoDB installation.

### What I Accepted
- Isolated test database per run
- Collection cleanup between tests

### What I Changed
Later upgraded to **MongoMemoryReplSet** for transaction support (Activity 4)

### What I Rejected
Using dev `MONGO_URI` in test runs

### Why
CI and sandbox environments may not have MongoDB running.

### Validation
- `backend/tests/setup.ts`
- `backend/package.json` devDependencies

---

## Prompt/Activity 4 — Replica set for transactions in tests

### Context
After status updates used MongoDB transactions.

### Prompt or Prompt Summary
```
why this failed: [terminal output]

fix it
```

### AI Response Summary
Failure cause: `MongoMemoryServer` with `replSet: "rs0"` did not fully initialize a replica set; Mongoose timed out waiting for primary.

**Fix:** switched to `MongoMemoryReplSet` with `wiredTiger` storage engine (required for multi-document transactions in tests).

### What I Accepted
- Replica set in test setup for transaction tests
- wiredTiger engine for transaction support

### What I Changed
**To be completed from my actual Cursor history** for initial vs final `setup.ts` diff.

### What I Rejected
Removing transactions from production code to avoid repl set in tests

### Why
Status update and delete paths use `session.withTransaction()`.

### Validation
- Transcript: assistant reported all suites passing after fix
- `tasks.md` 9 — MongoMemory sandbox notes

---

## Prompt/Activity 5 — Status state machine test expansion

### Context
Gap analysis showed insufficient transition coverage.

### Prompt or Prompt Summary
Representative prompts:
1. Add missing transition tests from gap analysis
2. `Create or improve integration tests for the ticket status state machine` — explicit valid/invalid matrix with DB unchanged assertions

### AI Response Summary
Expanded `ticket.test.ts`:
- All **5 valid** transitions + full Open→Closed chain
- **11 invalid** transitions with `expectRejectedTransition`
- Status history count assertions on success/failure
- Bypass tests: reject status on POST create and PUT update

Added `backend/tests/statusTransitions.test.ts` for map + `isValidStatusTransition()` contract.

Added helpers: `patchTicketStatus`, `getTicketStatusFromDb`, `getStatusHistoryCount`, `getLatestStatusHistory`.

### What I Accepted
- Test through real HTTP API (no mocking state machine)
- Deterministic helpers in `testData.ts`

### What I Changed
**To be completed from my actual Cursor history** for exact test count progression (10 → 26 → 46 → 65).

### What I Rejected
Frontend unit tests for status dropdown (not in Core scope)

### Why
Assignment requires valid and invalid transition verification.

### Validation
- `acceptance-criteria.md` — state-machine section mostly `[x]`
- Gaps noted: `Closed → Resolved`, `GET /api/tickets/:id` not dedicated tests

---

## Prompt/Activity 6 — Expand user and comment tests (H6)

### Context
Code review finding H6.

### Prompt or Prompt Summary
Part of approved fix batch:
```
H6 — Expand user/comment tests
```

### AI Response Summary
Expanded `user.test.ts` (~11 cases): get by id, update, delete, validation failures, duplicate email, etc.

Expanded `comment.test.ts` (~6 cases): list comments, empty message, missing `createdBy`, 404 for missing ticket.

### What I Accepted
- Mirror failure-case patterns from `ticket.test.ts`

### What I Changed
N/A beyond listed expansion

### What I Rejected
Frontend E2E tests

### Why
Thin coverage on half the domain was a review risk.

### Validation
- `acceptance-criteria.md` — validation and user management API sections
- **65 tests**, 4 suites (2026-07-22)

---

## Appendix — Original recorded prompt

From `ai-prompts/testing.md` (prompt 1): Jest TypeScript configuration prompt — see Activity 2.

---

## Summary

| Activity | Focus | Result |
|---|---|---|
| Initial API tests | CRUD happy paths | 3 test files |
| Jest + ts-jest | Tooling | `npm test` runs |
| mongodb-memory-server | Isolation | No local Mongo required |
| MongoMemoryReplSet | Transactions | Status/delete tests pass |
| State machine tests | Core requirement | 5 valid + 11 invalid transitions |
| H6 expansion | User/comment | Broader API coverage |

**Final:** `cd backend && npm test` → **65 passed**, 4 suites (`test-results.md`, `acceptance-criteria.md`)

**Not in scope:** Frontend automated tests (Vitest/E2E).
