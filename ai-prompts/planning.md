# Planning — Support Ticket Management System

Read-only planning and analysis activities before or between implementation phases.

---

## Prompt/Activity 1 — Initial project planning and requirements analysis

### Context
Early assessment phase, Repository and planning documents were created before backend implementation.

Repository outputs from this phase:
- `implementation-plan.md` — six milestones (setup → database → APIs → state machine → frontend → testing/docs)
- `requirements-analysis.md` (later updated to match final implementation)
- `candidate-info.md` — project option, stack, Cursor attribution

### What I Accepted
- Support Ticket Management System as selected option
- Milestone order in `implementation-plan.md`
- Stack: React + Vite, Express + TypeScript, MongoDB

### Why
Establish scope and sequencing before coding.

### Validation
- Git: `49b120b`, `4c694f7`, merge PR `#1` (`d7a9ff2`)
- Files: `implementation-plan.md`, `requirements-analysis.md`

---

## Prompt/Activity 2 — Database entity identification (read-only)

### Context
After early schema work began, I requested a requirements-driven entity review.

### Prompt or Prompt Summary
```
Review requirements-analysis.md and design-notes.md.

Based on the project requirements, identify all database entities needed.

For each entity provide:
- Entity name, Purpose, Fields, Data types, Relationships, Validation rules

Do not write code yet. Just analyze.
```

### AI Response Summary
Identified **three core entities**: User, Ticket, Comment — with fields, relationships, validation rules, and status state machine rules.

Noted **StatusHistory** was not required by those two docs at that time (audit via service logic + ticket `status` only).

### What I Accepted
- Three core entities and service-layer status enforcement
- ObjectId references for relationships

### What I Changed
- Kept **StatusHistory** as a fourth collection in implementation (see `design.md` Activity 2)

### What I Rejected
- Optional entities (tags, categories, attachments) correctly excluded

### Why
Ground data model in requirements before expanding APIs.

### Validation
- Models: `backend/src/models/*.ts` (four collections)

---

## Prompt/Activity 3 — Backend gap analysis before API work

### Context
Models, seed, Express bootstrap existed; only health check API implemented.

### Prompt or Prompt Summary
```
Analyze the current backend implementation.

Review: src/models, src/config, src/app.js, src/server.js,
requirements-analysis.md, data-model.md, design-notes.md

Do not modify any files.

Provide:
1. Existing backend architecture
2. Available MongoDB models
3. Missing API layers
4. Recommended API implementation order

Wait for approval before creating files.
```

### AI Response Summary
- **Exists:** TypeScript Express 5 + Mongoose models, seed, health endpoint
- **Missing:** routes, controllers, services, validators, wired middleware, tests
- **Recommended order:** foundation → ticket CRUD → comments → status machine → search → tests
- Noted source files are `.ts` not `.js`; mentioned Zod/repository from `design-notes.md` but not implemented

### What I Accepted
- Phased API build; approval gate before file creation
- Status machine as highest business risk

### What I Changed
- Used `express-validator` and services→models (no repository layer)
- Implemented full User CRUD API (AI had flagged as optional)

### What I Rejected
- Starting APIs without gap analysis

### Why
Needed a safe build order for a state-machine-driven Core app.

### Validation
- `tasks.md` 3 Backend

---

## Prompt/Activity 4 — Frontend architecture analysis (greenfield)

### Context
Backend APIs largely complete; no `frontend/` directory yet.

### Prompt or Prompt Summary
```
Analyze the frontend application.

Do not modify code.

Understand: framework, folder structure, routing, state management,
API pattern, components, styling, missing features.

Provide:
1. Current frontend architecture
2. Recommended implementation plan
3. Files to create/update
```

### AI Response Summary
Reported **no frontend exists**; planned React 19 + Vite + TypeScript + React Router. Recommended incremental build: scaffold → API client → ticket list → forms → details → status UI (blocked until backend status endpoint ready).

### What I Accepted
- Custom hooks; no new global state library
- API client before UI components
- Ticket list as first UI feature

### What I Changed
- Native `fetch` instead of Axios; routes like `/tickets/create` vs `/tickets/new`

### What I Rejected
- Building status UI before `PATCH /api/tickets/:id/status` existed

### Why
Align UI work with implemented backend and `ui-flow.md`.

### Validation
- `frontend/` scaffolded in subsequent implementation session

---

## Prompt/Activity 5 — Frontend API integration planning

### Context
Prompt text preserved from an earlier draft of this file. Intended for planning frontend integration after backend APIs existed.

### Prompt or Prompt Summary
```
Analyze the existing frontend project.

Do not modify any files yet.

[Report framework, routing, styling, state, folder structure, components,
API utilities, forms, env vars]

Then recommend the cleanest architecture for integrating the backend APIs.

Backend APIs available: [Users, Tickets, Comments endpoints listed]

Do not modify any files.
```


No matching Cursor response found in transcript `2c80de7d`. Prompt text exists in repository; may be a template or a session not captured in the reviewed transcript.


Observed implementation outcome (not verified as direct response to this prompt):
- `frontend/src/api/client.ts`, `ticketApi.ts`, `userApi.ts`, `commentApi.ts`
- Custom hooks under `frontend/src/hooks/`

### Why
Define a consistent API integration pattern before building pages.

### Validation
- Prior prompt text in `ai-prompts/planning.md`
- Implementation: `frontend/src/api/`, hooks

---

## Prompt/Activity 6 — Authentication scope review

### Context
Confirm auth is out of Core scope.

### Prompt or Prompt Summary
```
Review the current backend implementation.

Check whether authentication and authorization are implemented.

Look for: Login, Registration, Password hashing, JWT/session, auth middleware,
role-based authorization, protected routes.

Do not modify any files.

Report: what exists, what is missing, recommended plan.
```

### AI Response Summary
**No auth implemented.** User model has no password; all routes open; roles are data only. Recommended future JWT/middleware plan for Stretch/production.

### What I Accepted
- Auth intentionally omitted for Core assessment
- Document decision in requirements and acceptance criteria

### What I Changed
- Updated `requirements-analysis.md` to state auth is optional Stretch

### What I Rejected
- Implementing login/JWT for Core submission

### Why
Assignment lists authentication as optional Stretch.

### Validation
- `requirements-analysis.md`, `acceptance-criteria.md`
