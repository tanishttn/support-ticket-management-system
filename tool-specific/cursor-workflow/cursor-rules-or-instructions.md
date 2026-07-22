# Cursor Rules and Instructions

Rules and instructions used with **Cursor** when building the Support Ticket Management System (Core). Use alongside:

| File | Purpose |
|---|---|
| `project-context.md` | Domain, stack, architecture summary |
| `spec.md` | Concise Core technical specification |
| `tasks.md` | What was built and how it was verified |
| `ai-prompts/` | Recorded prompts from implementation sessions |

There is **no** `.cursor/rules` directory in this repository; rules live in this file and in prompts under `ai-prompts/`.

---

## How to use in Cursor

1. **`@` reference** `tool-specific/cursor-workflow/project-context.md` or `spec.md` at the start of a session.
2. **State scope** — e.g. “backend only”, “do not modify application code”, “fix only approved review items”.
3. **Prefer read-only analysis first** for unfamiliar areas (`ai-prompts/planning.md` pattern).
4. **One feature per prompt** when possible (`ai-prompts/implementation.md` incremental prompts).
5. **Re-validate** with `cd backend && npm test` and/or `cd frontend && npm run build` after logic changes.

---

## Workflow rules

### Inspect before modifying

- Read existing files in the target layer (routes, services, hooks, components) before editing.
- Match naming, imports, error handling, and folder layout already in use.
- For API behaviour, check `api-contract.md` and the implemented route/service — **do not invent endpoints or fields**.

### Do not modify unrelated files

- Keep diffs focused on the requested task.
- Avoid drive-by refactors, formatting sweeps, or dependency upgrades unless explicitly asked.
- Recorded prompt constraint: *“Do not modify unrelated features.”* (`ai-prompts/implementation.md`)

### Explain before implementing (when appropriate)

- For non-trivial or approved-fix batches: summarize **what** will change, **which files**, **risks**, and **how to test** before editing (as used in code-review fix sessions).
- For small, obvious fixes, implement directly.

### Prefer small incremental changes

- Land one vertical slice at a time (e.g. API skeleton → service logic → tests → UI).
- `ai-prompts/implementation.md` follows this: server → seed → layer files only → API client → ticket list.

### Validate AI-generated code

- Treat all generated code as **draft** until reviewed against specs and existing patterns.
- Manually verify behaviour matches `api-contract.md`, `data-model.md`, and `shared/statusTransitions.ts`.
- Candidate note: *“All generated code is manually reviewed before acceptance.”* (`candidate-info.md` / `design-notes.md`)

### Run tests after changes

- **Backend:** `cd backend && npm test` after service, validator, route, or transition logic changes.
- **Frontend:** `cd frontend && npm run build` after TypeScript/React changes.
- Test-only fixes must not change application logic unless the bug is in production code (`ai-prompts/testing.md`: *“Do not change application logic.”* when fixing Jest config only).

---

## Stack and architecture

### Required stack (as implemented)

| Layer | Use |
|---|---|
| Runtime | Node.js |
| Backend | Express 5, TypeScript |
| Database | MongoDB, Mongoose |
| Frontend | React 19, TypeScript, Vite, React Router |
| HTTP (frontend) | Native `fetch` via `frontend/src/api/client.ts` |

### Architecture (follow the codebase)

```
Routes → Validators (express-validator) → Controllers → Services → Models → MongoDB
```

- **Thin controllers** — parse request, call service, format response.
- **Business logic in services** — transitions, referential checks, transactions.
- **No separate repository layer** — services call Mongoose models directly.
- **No new global state library** on the frontend — custom hooks only (`useTickets`, `useTicketDetails`, etc.).

### Original instructions vs implementation

The **original** short rules (see [Appendix](#appendix-original-cursor-instructions)) mentioned **Zod** and **repository/service architecture**. The **implemented** project uses:

- **`express-validator`** in `backend/src/validators/`
- **Controller → Service → Model** (no repository)

When rules conflict, **follow the implemented code**.

### Other engineering standards (from original instructions)

- Follow **SOLID** principles where practical without over-abstracting.
- Use **async/await** (no callback-style async in new code).
- Return **consistent API responses**: `{ success, data }` or `{ success, message, errors }`.
- Prefer **reusable components** and shared utils (`frontend/src/utils/validation.ts`, `shared/`).
- Follow existing **ESLint/Prettier** setup in `backend/package.json`.
- Generate or update **Jest integration tests** for new backend behaviour.

---

## Domain rules

### Status state machine

- **Single source of truth:** `shared/statusTransitions.ts`.
- **Backend must enforce** all transitions in `ticket.service.ts` → `updateTicketStatus()` using `isValidStatusTransition()`.
- Status changes **only** via `PATCH /api/tickets/:id/status` — never via POST/PUT body.
- Valid transitions run in a **MongoDB transaction** with a `StatusHistory` record.
- Frontend may mirror allowed next statuses (`getNextStatuses`) for UX; **backend rejection is authoritative** if the UI is wrong or bypassed.

### Validation

- **Backend validation is authoritative** — never rely on frontend-only checks for security or data integrity.
- Use **`express-validator`** on routes; end chains with `handleValidationErrors`.
- Share ticket length limits via **`shared/ticketValidation.ts`** (backend validators + frontend `validateTicketFields`).
- Service layer: assert user/ticket existence, filter enums, empty update guards.
- Errors: **`{ field, message }[]`** via `backend/src/types/apiErrors.ts` — do not introduce string-only error arrays.

### Do not invent APIs

- Endpoints and shapes must match **`api-contract.md`**.
- Do not add fields, routes, or response wrappers not reflected in the contract and implementation.
- Enum request bodies use uppercase (`HIGH`, `IN_PROGRESS`); stored/display values use title case (`High`, `In Progress`).

### Authentication

- **Authentication is out of scope for Core** (optional Stretch).
- Do not add login, JWT, or role-based API guards unless explicitly requested.
- Client supplies `createdBy`, `changedBy`, and comment `createdBy` ObjectIds.

---

## Security

- **Never hardcode secrets** — use `MONGO_URI`, `PORT`, `VITE_API_BASE_URL` from environment files.
- **Never commit** `backend/.env` or credentials.
- Do not log secrets or paste them into docs, tests, or chat.
- Use `helmet`, `cors`, and validated inputs; escape search regex (`searchHelpers.ts`).

---

## Testing

- Add or update **integration tests** in `backend/tests/` for new API or state-machine behaviour.
- Use existing helpers in `backend/tests/helpers/testData.ts`.
- Cover **valid and invalid** status transitions for any transition rule change.
- Tests use **MongoMemoryReplSet** (`backend/tests/setup.ts`) — no local MongoDB required for CI.
- Frontend E2E is **not** required for Core; do not block backend work on Playwright/Cypress unless asked.

---

## Documentation

- When behaviour changes, update the relevant doc: `api-contract.md`, `data-model.md`, `ui-flow.md`, or `acceptance-criteria.md`.
- Do not create new markdown files unless the user asks.
- Record significant prompts in `ai-prompts/` when doing assessment documentation work.

---

## Prompt patterns from `ai-prompts/`

Recurring instructions used across recorded Cursor sessions:

| Pattern | Source | Instruction |
|---|---|---|
| Analysis only | `planning.md` | *“Do not modify code.”* / *“Do not modify any files.”* |
| Scaffold only | `implementation.md` prompt 3 | Create layer files; *“Do not implement business logic yet.”* |
| API client only | `implementation.md` prompt 4 | *“Do not create UI components yet.”* |
| Feature-scoped UI | `implementation.md` prompt 5 | Use existing components; no new state library; no unrelated changes |
| Seed script | `implementation.md` prompt 2 | *“Do not run automatically on server start.”* |
| Test tooling | `testing.md` | Fix Jest/TS config; *“Do not change application logic.”* |
| Approved fixes only | Code review sessions | Implement only explicitly approved items (e.g. H2–H6, M7+M14) |

---

## Assignment constraints (Core)

- Implement ticket CRUD, search/filter, comments, and **backend-enforced** status lifecycle.
- Persist data in MongoDB; document setup in `README.md` / `database/setup-notes.md`.
- Meaningful validation errors; integration tests for transitions.
- **Do not prioritize Stretch work** (auth, notifications, dashboard) before Core gaps — see `code-review-notes.md` § Unnecessary Stretch Work to Avoid.

---

## Quick checklist (before finishing a Cursor task)

- [ ] Read relevant existing code and docs
- [ ] Changed only files required for the task
- [ ] No invented APIs or transition rules
- [ ] Backend validates; errors use `{ field, message }`
- [ ] Status changes only via PATCH + shared transition map
- [ ] No secrets in code or commits
- [ ] `npm test` (backend) and/or `npm run build` (frontend) if logic changed
- [ ] Updated docs if contract or behaviour changed

---

## Appendix: Original Cursor instructions

Verbatim content from the first version of this file (preserved for assessment traceability). **Superseded where noted above** by the implemented stack.

```
Use:

Node.js
Express
MongoDB
Mongoose
React
TypeScript

Follow SOLID principles.

Never generate code without validation.

Use async/await.

Use repository/service architecture.

Return consistent API responses.

Use Zod for request validation.

Generate Jest tests.

Follow ESLint.

Prefer reusable components.

Never hardcode secrets.
```

**Superseded items:**

| Original | Implemented instead |
|---|---|
| Zod | `express-validator` |
| Repository layer | Services → Mongoose models directly |
| “Repository/service architecture” | Routes → Controllers → **Services** → Models |

All other original items remain valid guidance.
