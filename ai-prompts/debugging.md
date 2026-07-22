# Debugging — Support Ticket Management System

Sessions where I diagnosed and fixed errors — runtime, tooling, merge conflicts, and TypeScript issues.

---

## Prompt/Activity 1 — Initial Express / dev server errors

### Context
Immediately after Express setup.

### Prompt or Prompt Summary
```
Getting this error: @terminals/1.txt:63-80
```

### AI Response Summary
**To be completed from my actual Cursor history** for exact error message.

Likely related to TypeScript compile path, missing dependencies, or `npm run dev` script — assistant updated `app.ts`/`server.ts` to match TypeScript project structure (transcript shows conversion from `.js` prompt to `.ts` implementation).

### What I Accepted
- Fix root cause in project config, not workaround hacks

### What I Changed
Implemented TypeScript entry files per existing `tsconfig.json`.

### What I Rejected
N/A

### Why
Unblock local `npm run dev`.

### Validation
- Server starts with MongoDB connected

---

## Prompt/Activity 2 — Backend runtime errors (afternoon session)

### Context
During API implementation and first test runs.

### Prompt or Prompt Summary
```
Fix this error: @terminals/1.txt:577-586
Getting this error: @terminals/1.txt:671-700
Getting this error: @terminals/1.txt:701-856
```

### AI Response Summary
**To be completed from my actual Cursor history** for exact stack traces.

Transcript context: errors occurred around ticket service implementation, module resolution, and test execution before Jest TypeScript fix (Activity 3 in `testing.md`).

### What I Accepted
- Iterative fix until dev server and imports work

### What I Rejected
N/A

### Why
Unblock API development and first `npm test` attempt.

---

## Prompt/Activity 3 — Jest ESM / TypeScript import failure

### Context
Documented in `testing.md` Activity 2; included here as debugging.

### Prompt or Prompt Summary
```
SyntaxError: Cannot use import statement outside a module
[+ configure ts-jest, do not change application logic]
```

### AI Response Summary
Root cause: Jest not configured for TypeScript ESM imports. Fixed via `ts-jest`, `jest.config.js`, `tsconfig.test.json`.

### What I Accepted
- Test config change only; no app logic change

### What I Changed
Test files and Jest config (see `testing.md`)

### What I Rejected
Converting application to CommonJS

### Why
Standard fix for TS + Jest in this repo.

### Validation
- `npm test` executes without syntax error

---

## Prompt/Activity 4 — MongoDB connection refused in tests

### Context

### Prompt or Prompt Summary
```
MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:27017

Refactor test setup to use mongodb-memory-server [requirements...]
```

### AI Response Summary
Tests were using `process.env.MONGO_URI` pointing at local MongoDB. Fixed with in-memory server in `tests/setup.ts`.

### What I Accepted
- No dev database dependency for `npm test`

### What I Changed
`backend/tests/setup.ts`, added `mongodb-memory-server` dependency

### What I Rejected
Requiring Docker Mongo for every test run

### Why
Portable, isolated test runs.

### Validation
- See `testing.md` Activity 3

---

## Prompt/Activity 5 — MongoMemory replica set / transaction timeout

### Context

### Prompt or Prompt Summary
```
why this failed: @terminals/1.txt:977-1020
fix it
```

### AI Response Summary
**Root cause:** Incomplete replica set initialization when using plain `MongoMemoryServer` with `replSet: "rs0"`.

**Fix:** `MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: "wiredTiger" } })`.

### What I Accepted
- wiredTiger for transaction support in tests

### What I Changed
`backend/tests/setup.ts`

### What I Rejected
Disabling transactions in `updateTicketStatus` / `deleteTicket`

### Why
Production code uses transactions; tests must support them.

### Validation
- Transcript: assistant reported passing suites after fix
- `tasks.md` 9

---

## Prompt/Activity 6 — ticket.service merge / syntax issues

### Context

### Prompt or Prompt Summary
```
fix this: @ticket.service.js (1-242)
Fix conflicts
```

### AI Response Summary
Resolved issues in `ticket.service.ts` — likely git merge conflicts and/or status-machine logic conflicts between branches. Kept strict rules: status only via PATCH, transition validation in service.

Also fixed **`ticket.test.ts` missing `})`** syntax error during later review-fix session.

### What I Accepted
- Preserve state machine behavior when resolving conflicts

### What I Changed
`ticket.service.ts`, `ticket.validator.ts`, `ticket.test.ts`

### What I Rejected
Relaxing status transition rules to resolve conflicts quickly

### Why
State machine is non-negotiable Core requirement.

### Validation
- `tasks.md` 9 — merge conflicts resolved; tests pass
- 65 tests after fix

---

## Prompt/Activity 7 — Users API not reachable / route registration

### Context

### Prompt or Prompt Summary
```
this api not working: http://localhost:5000/api/users
when called from postman and from browser

@terminals/1.txt:73-83
```

### AI Response Summary
**To be completed from my actual Cursor history** for exact root cause.

Likely causes investigated in session: user routes not mounted in `app.ts`, server not running, wrong port, or compile/import errors from mixed `.js`/`.ts` files.

### What I Accepted
- All resource routes must be registered under `/api`

### What I Changed
Route mounting / backend cleanup (see `implementation.md` Activity 4)

### What I Rejected
N/A

### Why
User list required for assignee dropdowns and seed workflow.

### Validation
- Postman collection later verified all endpoints

---

## Prompt/Activity 8 — Backend `.d.ts` / duplicate file cleanup

### Context

### Prompt or Prompt Summary
```
@backend/src/routes/user.routes.d.ts why we have these files
can we just have .ts file

fix all these files in backend folder
```

### AI Response Summary
Removed erroneous `.d.ts` and duplicate `.js` artifacts; standardized on TypeScript sources.

### What I Accepted
- Clean `src/` tree

### What I Changed
Multiple files under `backend/src/`

### What I Rejected
Keeping generated declaration stubs as source of truth

### Why
Prevent import confusion and stale compiled stubs.

### Validation
- `npm run build`, `npm run dev`

---

## Prompt/Activity 9 — Frontend TypeScript / React fixes (review pass)

### Context
during approved review fixes.

### Prompt or Prompt Summary
No standalone “debug” prompt — fixes discovered during `npm run build` / implementation of M7+M14.

### AI Response Summary
| Issue | Fix |
|---|---|
| `useTicketComments.ts` missing React imports | Added `useState`, `useCallback`, `useEffect` |
| `TicketEditForm.tsx` assignee field errors | `mergeFieldErrors<keyof TicketEditFormValues>` |
| `ticket.test.ts` syntax | Added missing closing `})` |

### What I Accepted
- Fix compile errors before claiming review fixes complete

### What I Changed
Listed files only

### What I Rejected
N/A

### Why
`npm run build` and `npm test` must pass after changes.

### Validation
- `tasks.md` 9 Debugging table
- 65 backend tests; frontend build passes

---

## Prompt/Activity 10 — MongoMemory sandbox permissions

### Context
During automated test runs in constrained environments.

### AI Response Summary
`MongoMemoryReplSet` may fail in sandbox without sufficient permissions. Running `npm test` with full permissions resolves replica set startup.

### What I Accepted
- Document environment requirement for local/CI runs

### What I Changed
N/A (operational note)

### What I Rejected
Removing replica set to simplify sandbox runs

### Why
Transactions require replica set.

### Validation
- `tasks.md` 9 — “Tests require replica set; run with full permissions locally”

---

## Summary

| Category | Examples | Resolution |
|---|---|---|
| Tooling | Jest ESM, ts-jest | Test config |
| Database | ECONNREFUSED, repl set timeout | mongodb-memory-server → MongoMemoryReplSet |
| Merge / syntax | ticket.service, ticket.test | Manual conflict resolution |
| Structure | `.d.ts` duplicates | TypeScript-only `src/` |
| Frontend TS | Missing imports, generic errors | Small targeted fixes |
| API wiring | `/api/users` not working | Routes + backend cleanup |

**Known non-blocking:** Mongoose `findOneAndUpdate` deprecation warnings in test output (`tasks.md` 9 — Partial).
