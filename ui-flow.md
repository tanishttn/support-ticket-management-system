# UI Flow

User flows for the **Support Ticket Management System** frontend, based on the implemented React application (`frontend/src/`).

**Stack:** React 19, TypeScript, React Router 7, Vite. Data is loaded via `fetch` through `frontend/src/api/client.ts`. There is no global state library — each page uses custom hooks with `useState` / `useEffect`.

---

## Routes

| Route | Page | Component |
|---|---|---|
| `/` | Redirect | → `/tickets` |
| `/tickets` | Ticket list | `Tickets.tsx` |
| `/tickets/create` | Create ticket | `CreateTicket.tsx` + `TicketForm.tsx` |
| `/tickets/:id` | Ticket details | `TicketDetails.tsx` |
| `/users`, `/users/create`, `/users/:id/edit` | User management | Out of scope for flows below |
| `*` | Unknown paths | Redirect → `/tickets` |

Global shell: header with logo (“Support Tickets”) and nav links to **Tickets** and **Users** (`App.tsx`).

---

## Flow overview

```mermaid
flowchart TD
    Start([User opens app]) --> List["/tickets — Ticket List"]
    List -->|Create Ticket| Create["/tickets/create"]
    List -->|Click card / title| Details["/tickets/:id — Details"]
    Create -->|Cancel| List
    Create -->|Submit success| Details
    Details -->|Back| List
    Details -->|Edit Ticket| EditInline[Inline TicketEditForm]
    EditInline -->|Save / Cancel| Details
    Details -->|Update Status| StatusForm[TicketStatusForm]
    StatusForm --> Details
    Details -->|Post Comment| CommentForm[CommentForm]
    CommentForm --> Details
    List -->|Search / filter| List
```

---

## 1. Ticket list

**Route:** `/tickets`  
**Page:** `Tickets.tsx`  
**Hook:** `useTickets()`

### Behaviour

1. On mount (and whenever filter params change), `useTickets` calls `GET /api/tickets` with current `search` and `status` query params.
2. Results render as a vertical list of `TicketCard` components.
3. Page header shows title “Tickets”, subtitle, and a **Create Ticket** button linking to `/tickets/create`.

### Each card shows

| Element | Source |
|---|---|
| Title (link to `/tickets/:id`) | `ticket.title` |
| Status badge | `StatusBadge` |
| Full description text | `ticket.description` |
| Priority (styled span) | `ticket.priority` |
| Created date | `formatDate(ticket.createdAt)` |
| “View details” link | `/tickets/:id` |

Assignee and creator are **not** shown on list cards.

### User actions

- Click title or “View details” → ticket details page.
- Click **Create Ticket** → create page.

---

## 2. Search

**Location:** Ticket list — `TicketFilters` component  
**Hook:** `useTickets()` via `Tickets.tsx` local state

### Behaviour

1. Search input (`type="search"`, placeholder “Search by title or description”) is controlled by local `searchInput` state.
2. On every keystroke, a **300 ms debounce** runs before updating hook params.
3. Debounced value is trimmed; empty string clears the `search` param.
4. `useTickets` refetches `GET /api/tickets?search=...` (combined with status filter if set).
5. Backend matches case-insensitive substring in **title or description**.

### UX during search

- First load: full-page “Loading tickets...” if no tickets yet.
- Subsequent searches: list stays visible; muted **“Updating results...”** appears above the list; list gets `ticket-list-dimmed` class while refetching.
- No separate “searching” spinner on the input itself.

---

## 3. Status filtering

**Location:** Ticket list — `TicketFilters` status `<select>`  
**Hook:** `useTickets()`

### Options

| Value | Label |
|---|---|
| `""` | All statuses |
| `Open` | Open |
| `In Progress` | In Progress |
| `Resolved` | Resolved |
| `Closed` | Closed |
| `Cancelled` | Cancelled |

### Behaviour

1. Changing the dropdown updates local `statusFilter` state immediately.
2. Same **300 ms debounce** as search applies before `setParams({ status })`.
3. API call: `GET /api/tickets?status=In%20Progress` (stored status strings, not uppercase enums).
4. Search and status filter can be combined: `?search=login&status=Open`.

### Empty result with filters

If search or status is active and no tickets match, empty state shows: **“No tickets match your search or filters.”** (no “Create your first ticket” link in that case).

---

## 4. Create ticket

**Route:** `/tickets/create`  
**Page:** `CreateTicket.tsx`  
**Form:** `TicketForm.tsx`  
**Hook:** `useCreateTicket()`

### Flow

1. **Prepare form** — `useCreateTicket` loads `GET /api/users` on mount. Shows **“Preparing form...”** while loading. Picks default `createdBy`: first user with role `User`, else first user. If no users or load fails, shows error and disables submit.
2. **User fills fields:**

   | Field | Default | Client validation |
   |---|---|---|
   | Title | empty | Required; 5–200 chars (`validateTicketFields`) |
   | Description | empty | Required; max 5000 chars |
   | Priority | `MEDIUM` | Required; Low / Medium / High |

   Assignee is **not** available on create.

3. **Client validation** — on submit, invalid fields show under inputs; form-level **“Please fix the highlighted fields.”**
4. **Submit** — `POST /api/tickets` with `{ title, description, priority, createdBy }`. Button shows **“Creating...”**; fields disabled.
5. **Success** — navigates to `/tickets/:id` for the new ticket. Brief success message may flash before navigation.
6. **Cancel** — navigates to `/tickets`.

### API errors

- `ApiError.message` shown as form-level error.
- Field errors mapped via `mapApiFieldErrors` to title, description, priority.

---

## 5. Ticket details

**Route:** `/tickets/:id`  
**Page:** `TicketDetails.tsx`  
**Hook:** `useTicketDetails(id)`

### Load flow

On mount, parallel requests:

| Data | API |
|---|---|
| Ticket | `GET /api/tickets/:id` |
| Users (for edit assignee + status actor) | `GET /api/users` |

Comments load separately in `TicketComments` → `useTicketComments` (see §9).

`statusActorId` is resolved: first `Support` → first `Admin` → ticket creator → first user.

### Read-only view (default)

When not editing, a detail grid shows:

- Description
- Priority (styled)
- Status (`StatusBadge`)
- Creator — `name (role)`
- Assignee — `name (role)` or **“Unassigned”**
- Created / Updated timestamps (`formatDate`)

### Header actions

| Button | Behaviour |
|---|---|
| **Back** | `navigate("/tickets")` |
| **Edit Ticket** | Toggles inline edit mode (hidden while editing) |
| **Delete Ticket** | `window.confirm`, then `DELETE /api/tickets/:id`, navigate to list on success |

Below the header: **Update Status** section and **Comments** section are always visible (edit mode replaces only the detail grid, not status/comments).

### Breadcrumb

`Tickets / {ticket.title}` with link back to list.

---

## 6. Edit ticket

**Location:** Ticket details page — inline, not a separate route  
**Component:** `TicketEditForm.tsx`  
**Hook:** `useTicketDetails().updateTicketFields`

### Enter edit mode

1. User clicks **Edit Ticket**.
2. `clearEditFeedback()` clears prior edit errors/success.
3. `isEditing` becomes `true`; detail grid is replaced by **Edit Ticket** section with form.

### Form fields

Pre-filled from current ticket via `ticketToEditValues()`:

| Field | Control |
|---|---|
| Title | Text input, max 200 |
| Description | Textarea, max 5000 |
| Priority | Select (Low / Medium / High) |
| Assignee | Select — see §7 |

### Submit flow

1. Client validation via `validateTicketFields` (title, description, priority only).
2. `PUT /api/tickets/:id` with trimmed title/description, priority, and `assignedTo`.
3. Button: **“Saving...”** while submitting.
4. **Success** — ticket state updates in hook; **“Ticket updated successfully.”** banner; edit mode closes (`isEditing = false`).
5. **Cancel** — exits edit mode without API call; clears edit feedback.

### Errors

- Form-level: `editError` from API or client validation summary.
- Field-level: `editFieldErrors` merged from client + API (`mapApiFieldErrors`).

---

## 7. Reassign ticket

**Location:** Edit ticket form — **Assignee** dropdown (`edit-assignedTo`)  
**Not available** on create ticket form.

### Behaviour

1. Dropdown lists **Unassigned** (empty value) plus all users from `GET /api/users` as `{name} ({role})`.
2. Initial value: current `ticket.assignedTo._id` or empty string for unassigned.
3. On save, `useTicketDetails` sends:
   - `assignedTo: values.assignedTo` (user id) when a user is selected
   - `assignedTo: null` when **Unassigned** is selected (`values.assignedTo || null`)
4. Success updates ticket in place; read-only view shows new assignee or **“Unassigned”**.

### Errors

- Invalid assignee id → API `404` / field error on `assignedTo`, shown under dropdown.

---

## 8. Change status

**Location:** Ticket details — **Update Status** section  
**Components:** `TicketStatusForm` + `useTicketDetails().updateStatus`  
**Rules:** `getNextStatuses()` from `@shared/statusTransitions`

### Allowed options in UI

Dropdown only lists valid next statuses for the ticket’s **current** status:

| Current | Options shown |
|---|---|
| Open | In Progress, Cancelled |
| In Progress | Resolved, Cancelled |
| Resolved | Closed |
| Closed | *(none)* |
| Cancelled | *(none)* |

Terminal states show: **“No further status changes are allowed.”** (no form).

### Flow

1. User selects status from **“Select status”** dropdown.
2. Clicks **Update Status** (disabled until a status is selected).
3. `PATCH /api/tickets/:id/status` with `{ status: STATUS_TO_INPUT[status], changedBy: statusActorId }`.
4. Button: **“Updating...”** while submitting.
5. **Success** — ticket status updates in page header/detail; **“Status updated successfully.”** banner; dropdown resets to empty.
6. Changing dropdown clears prior status error (`onClearError`).

### Errors

- Invalid transition: field error on `status` preferred (e.g. “Cannot transition from Open to Closed”), else API message — shown under dropdown.
- No status actor user: **“No user available to update status.”** (client-side, no API call).

Status section remains visible during inline ticket edit.

---

## 9. Add comment

**Location:** Ticket details — **Comments** section  
**Components:** `TicketComments`, `CommentList`, `CommentForm`  
**Hook:** `useTicketComments(ticketId, preferredAuthorId)`

### Load comments

On mount (when `ticketId` present):

- Parallel: `GET /api/tickets/:ticketId/comments` + `GET /api/users`
- Author for new comments (`createdBy`): `preferredAuthorId` (ticket creator) → first `User` role → first user

`preferredAuthorId` is passed from `TicketDetails` as `ticket.createdBy._id`. User does not pick comment author in the UI.

### Comment list

- Sorted as returned by API (oldest first).
- Each item: **author name · timestamp** and message body.
- Empty list: **“No comments yet.”**

### Post comment flow

1. User types in **Add comment** textarea (max 2000 chars).
2. Submit triggers client checks:
   - Empty/whitespace → **“Comment cannot be empty.”**
   - No author id → **“No user available to post a comment.”**
3. `POST /api/tickets/:ticketId/comments` with `{ message, createdBy }`.
4. Button: **“Posting...”** while submitting.
5. **Success** — comments refetched; **“Comment posted successfully.”**; textarea cleared.
6. Typing in textarea clears prior submit error/success (`onClearFeedback`).

### Errors

- API field error on `message` shown under textarea, else generic message.

Comment form is hidden while comments are loading or if comment list failed to load (until retry succeeds).

---

## 10. Loading states

| Location | Message / behaviour |
|---|---|
| Ticket list — initial | **“Loading tickets...”** — full list area; no cards |
| Ticket list — refetch | **“Updating results...”** — list may stay visible, dimmed |
| Create ticket form | **“Preparing form...”** — while loading users for `createdBy` |
| Create ticket submit | Button **“Creating...”**; inputs disabled |
| Ticket details | Full page **“Loading ticket...”** until ticket + users load |
| Ticket edit submit | Button **“Saving...”** |
| Status update submit | Button **“Updating...”** |
| Ticket delete | Button **“Deleting...”** |
| Comments section | **“Loading comments...”** — list and form hidden until loaded |
| Comment submit | Button **“Posting...”** |

Loading messages use `role="status"` and `aria-live="polite"` where implemented.

---

## 11. Error states

All errors are **inline** on the page (no toast notifications).

| Location | Trigger | UI |
|---|---|---|
| Ticket list | `GET /api/tickets` fails | Red error message + **Try again** button (calls `fetchTickets`) |
| Create ticket | Users load fails | **“No creator user available...”** or load error; submit disabled |
| Create ticket | Validation / API | Form-level + field-level errors under inputs |
| Ticket details | Ticket not found (`404`) | **“Ticket not found.”** + **Back to tickets** link (no retry) |
| Ticket details | Other load error | Error message + **Try again** + **Back to tickets** |
| Ticket edit | `PUT` fails | Form-level + field errors in `TicketEditForm` |
| Ticket delete | `DELETE` fails | `deleteError` banner above content |
| Status update | Invalid transition / API | Error under status dropdown |
| Status update | No actor user | Client error under dropdown |
| Comments load | `GET` comments fails | Error + **Try again**; form hidden |
| Comment post | Empty / API | Error under textarea |

Messages come from `getErrorMessage()` or mapped API field errors (`ApiError`).

---

## 12. Empty states

| Location | Condition | Message | Action |
|---|---|---|---|
| Ticket list | No tickets, no filters | **“No tickets found.”** | Link: **Create your first ticket** → `/tickets/create` |
| Ticket list | No matches with search/filter | **“No tickets match your search or filters.”** | None |
| Comments | Loaded, zero comments | **“No comments yet.”** | Comment form still shown |
| Status form | Terminal status | **“No further status changes are allowed.”** | N/A |

---

## Status state machine (UI)

The status dropdown mirrors `shared/statusTransitions.ts`. The backend enforces the same rules on `PATCH /api/tickets/:id/status`.

```mermaid
stateDiagram-v2
    [*] --> Open
    Open --> InProgress: Update status
    Open --> Cancelled: Update status
    InProgress --> Resolved: Update status
    InProgress --> Cancelled: Update status
    Resolved --> Closed: Update status
    Closed --> [*]
    Cancelled --> [*]
```

---

## Identity selection (no login)

The UI does not authenticate users. Actor IDs sent to the API are chosen automatically:

| Action | Resolution (`useCreateTicket` / `useTicketDetails` / `useTicketComments`) |
|---|---|
| Create ticket `createdBy` | First `User`-role user, else first user |
| Status `changedBy` | First `Support` → `Admin` → ticket creator → first user |
| Comment `createdBy` | Ticket creator (`preferredAuthorId`) → first `User` → first user |

---

## API modules used by ticket flows

| Module | Used for |
|---|---|
| `ticketApi.ts` | List, get, create, update, status patch, delete |
| `commentApi.ts` | List and create comments |
| `userApi.ts` | User list for creators, assignees, actors |
| `client.ts` | `request`, `requestPaginated`, `ApiError`, `getErrorMessage` |

---

## Not implemented in the UI

- Dashboard or ticket counts
- Priority filter on ticket list (API supports it; UI does not)
- Pagination controls on lists (first page only, default limit 20)
- Assignee on create ticket
- User-selectable identity for create/status/comment actions
- Toast notifications
- Dedicated 404 page (unknown routes redirect to `/tickets`)
- Status history timeline (backend writes history; no read UI)
