# Documentation — Support Ticket Management System

Documentation-only Cursor sessions (no application code changes unless noted).

---

## Prompt/Activity 1 — API contract (initial)

### Context
After first backend APIs were implemented.

### Prompt or Prompt Summary
```
Update api-contract.md.

Document all implemented APIs.

For every API include: endpoint, method, purpose, request body, parameters,
response example, error responses, validation rules.

Include Ticket, User, Comment APIs.

Add Mermaid API flow diagram.
```

### AI Response Summary
Created/updated `api-contract.md` with endpoint catalog, response envelopes, validation rules, and flow diagram. Base URL and error shapes documented.

### What I Accepted
- Contract as source of truth for API consumers
- Mermaid diagram for assessment clarity

### What I Changed
**To be completed from my actual Cursor history** for initial vs later port/base URL.

### What I Rejected
Inventing endpoints not implemented

### Why
Required for assessment and Postman/manual testing.

### Validation
- Superseded by Activity 2 full refresh

---

## Prompt/Activity 2 — API contract (full backend refresh)

### Context
After status machine, search, PATCH status, and error shape unification.

### Prompt or Prompt Summary
```
Review the complete backend implementation and update api-contract.md.

Document every implemented API.

For each endpoint include: HTTP method, path, purpose, request params,
query parameters, request body, success response, error responses, validation rules.

Use actual implementation only.
```

### AI Response Summary
Rewrote `api-contract.md` for all **14 endpoints** including:
- `PATCH /api/tickets/:id/status`
- Search/filter query params
- `{ field, message }[]` error format
- State machine rules and bypass prevention

### What I Accepted
- Document only what exists in code
- Field-level validation detail per route

### What I Changed
Corrected earlier gaps (status endpoint, combined filters, error shapes)

### What I Rejected
Documenting Stretch/auth endpoints

### Why
Evaluators and frontend must match real API behavior.

### Validation
- `api-contract.md` — 1166+ lines per project state
- Cross-check: `backend/src/routes/`

---

## Prompt/Activity 3 — UI flow documentation

### Context

### Prompt or Prompt Summary
Initial:
```
Update ui-flow.md. Document implemented frontend flow: list, create, details,
status update, API interactions. Add Mermaid user flow diagram.

```
Update ui-flow.md based on actual frontend.

Document flows: list, search, status filter, create, details, edit, reassign,
status change, comments, loading/error/empty states [12 flows].
```

### AI Response Summary
`ui-flow.md` documents user journeys with Mermaid diagrams, API calls per screen, loading/error/empty behavior, debounced search, inline edit, and comment flows.

### What I Accepted
- Flows match implemented routes (`/tickets`, `/tickets/create`, `/tickets/:id`)

### What I Changed
Expanded from early 5-flow doc to 12 flows after search/filter and edit UI

### What I Rejected
Documenting unbuilt dashboard/analytics

### Why
Assessment UI documentation must reflect real app.

### Validation
- `ui-flow.md` in repository

---

## Prompt/Activity 4 — data-model.md updates

### Context

### Prompt or Prompt Summary
1. Update from implemented Mongoose schemas + ER diagram
2. Refresh from actual MongoDB/Mongoose implementation: entities, fields, refs, indexes, validation layers

### AI Response Summary
`data-model.md` with Mermaid ER, per-entity sections, relationships table, validation summary, state machine reference, StatusHistory design notes.

### What I Accepted
- Schema docs mirror `backend/src/models/`

### What I Changed
update added service-layer vs schema-layer validation distinction

### What I Rejected
Inventing entities not in code

### Why
Single data reference for assessment.

### Validation
- `data-model.md` — 470 lines

---

## Prompt/Activity 5 — requirements-analysis.md refresh

### Context

### Prompt or Prompt Summary
```
Update requirements-analysis.md based on actual implemented project.

Include: project option, problem understanding, functional/non-functional requirements,
assumptions, PO questions, edge cases.

Use actual implementation. Do not invent features.
Mention authentication intentionally not implemented (Stretch).
Do not modify application code.
```

### AI Response Summary
Full requirements doc from implemented system: user/ticket/comment APIs, UI routes, state machine, search, 65 tests, auth out of scope, honest gaps (no status history UI, etc.).

### What I Accepted
- Requirements reflect delivery, not original wish list

### What I Changed
Corrected earlier assumptions (e.g. user management UI exists; auth omitted)

### What I Rejected
Claiming unverified UI test coverage

### Why
Assessment requirements doc must be truthful.

### Validation
- `requirements-analysis.md` in repository

---

## Prompt/Activity 6 — acceptance-criteria.md checklists

### Context

### Prompt or Prompt Summary
```
Update acceptance-criteria.md based on assignment and actual implementation.

Include checklists: Core functionality, validation, error handling, persistence,
search/filter, state machine, integration testing, documentation.

Mark only verified items complete.
```

### AI Response Summary
Checklists with `[x]` only when backed by test name or explicit evidence. UI items mostly unchecked (no E2E). Backend API and validation heavily verified (65 tests).

### What I Accepted
- Conservative verification legend
- Separate API vs UI verification

### What I Changed
N/A (documentation only)

### What I Rejected
Marking UI flows `[x]` without automated tests

### Why
Honest assessment posture.

### Validation
- `acceptance-criteria.md` — “65 tests passed” noted

---

## Prompt/Activity 7 — design-notes.md refresh

### Context

### Prompt or Prompt Summary
```
Update design-notes.md based on actual implementation.

Document: architecture, frontend/backend/database design, validation, errors, testing.

Do not invent architecture.
```

### AI Response Summary
See `design.md` Activity 6 — architecture, validation strategy, testing with MongoMemoryReplSet.

### What I Accepted
Document actual patterns (express-validator, no repository)

### What I Changed
N/A

### What I Rejected
Documenting Zod/repository as implemented

### Why
Design doc must match code.

### Validation
- `design-notes.md` — 460 lines

---

## Prompt/Activity 8 — Cursor workflow documentation

### Context

### Prompt or Prompt Summary
Create:
- `tool-specific/cursor-workflow/project-context.md`
- `tool-specific/cursor-workflow/spec.md`
- `tool-specific/cursor-workflow/tasks.md`
- `tool-specific/cursor-workflow/cursor-rules-or-instructions.md`

### AI Response Summary
Persistent agent context, concise Core spec, implementation task log with evidence, and Cursor rules (workflow, domain rules, appendix with original instructions).

### What I Accepted
- Workflow docs for assessment AI-use section
- Tasks grouped into 11 categories with validation evidence

### What I Changed
**To be completed from my actual Cursor history** for any manual edits after generation.

### What I Rejected
Creating `.cursor/rules` directory (documented choice: rules in markdown files)

### Why
Assignment tool-specific documentation requirement.

### Validation
- `tool-specific/cursor-workflow/*` files in repository

---

## Prompt/Activity 9 — Gap analysis artifact (code-review-notes)

### Context

### Prompt or Prompt Summary
```
Create a Core Acceptance Criteria Gap Analysis [20 requirements, PASS/PARTIAL/MISSING]
Do not implement anything yet.
```

### AI Response Summary
Produced analysis later captured in **`code-review-notes.md`** — infrastructure + mandatory features matrix, conflicts with assignment, priority next tasks.

### What I Accepted
- Use as roadmap for remaining Core work

### What I Changed
N/A (analysis doc; implementation followed separately)

### What I Rejected
Treating gap analysis as final acceptance sign-off

### Why
Bridge between review and implementation priorities.

### Validation
- `code-review-notes.md` in repository
- See also `code-review.md` Activity 4

---

## Prompt/Activity 10 — AI prompt history (this archive)

### Context

### Prompt or Prompt Summary
```
Document AI prompt history for software engineering assignment.

Create structured entries in ai-prompts/planning.md, design.md, implementation.md,
testing.md, debugging.md, code-review.md, documentation.md

Do not modify source code. Mark unverified items clearly.
```

### AI Response Summary
Reconstructed prompt logs from Cursor transcript and repository evidence into `ai-prompts/*.md` files.

### What I Accepted
- Truthful reconstruction; “To be completed from my actual Cursor history” where needed

### What I Changed
Expanded terse original `implementation.md` / `testing.md` prompt lists into full activity logs

### What I Rejected
Inventing prompts or actions without transcript/git support

### Why
Assignment documentation of AI-assisted development.

### Validation
- `ai-prompts/` directory contents


**Also referenced:** `README.md`, `database/setup-notes.md`, `test-results.md`, `candidate-info.md` (setup/docs from implementation + review fixes — see `implementation.md` Activity 9).
