# Support Ticket Management System

A small application for managing support tickets. Internal users create, update, comment on, search, and progress tickets through a defined lifecycle.

**Stack:** React (frontend) · Express + TypeScript (backend) · MongoDB (database)

---

## Prerequisites

- Node.js 18+
- MongoDB — [Docker Compose](#quick-start-recommended) (recommended) or a local/Atlas instance

---

## Quick start (recommended)

Uses Docker Compose for a reproducible local MongoDB with persistent storage.

### 1. Start the database

From the repository root:

```bash
docker compose up -d mongodb
```

### 2. Configure the backend

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` and set:

```env
MONGO_URI=mongodb://localhost:27017/support-ticket-system
```

Do not commit `backend/.env`. Use your own connection string for cloud deployments.

### 3. Install dependencies and seed data

```bash
cd backend
npm install
npm run seed
```

The seed script creates sample **users**, **tickets**, and **comments** (see [Seed data](#seed-data)).

### 4. Start the backend

```bash
npm run dev
```

API base URL: `http://localhost:5000/api`

Health check: `curl http://localhost:5000/api/health`

### 5. Start the frontend (optional)

```bash
cd ../frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. Ensure `VITE_API_BASE_URL` in `frontend/.env` matches the backend (`http://localhost:5000/api`).

### 6. Verify seeded data

```bash
curl -s http://localhost:5000/api/users
curl -s http://localhost:5000/api/tickets
```

Restart the backend (`Ctrl+C`, then `npm run dev` again) while MongoDB keeps running — the same data should still be returned.

---

## Database setup

| Topic | Location |
|-------|----------|
| Detailed setup (Docker, local, Atlas) | [`database/setup-notes.md`](database/setup-notes.md) |
| Schema and relationships | [`data-model.md`](data-model.md) |
| Environment template | [`backend/.env.example`](backend/.env.example) |

### Start / stop MongoDB (Docker)

```bash
# Start
docker compose up -d mongodb

# Stop (data kept in Docker volume)
docker compose stop mongodb

# Remove container and volume (deletes all data)
docker compose down -v
```

---

## Seed data

```bash
cd backend
npm run seed
```

Idempotent: removes previous seed records (`@support-ticket-seed.local` emails) and re-inserts:

- **4 users** — Admin, Support agent, Alice, Bob
- **5 tickets** — one per status (Open, In Progress, Resolved, Closed, Cancelled)
- **5 comments** — on login, email, printer, and VPN tickets

Use seeded users as **Created by** when creating tickets in the UI.

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Example | Description |
|----------|---------|-------------|
| `MONGO_URI` | `mongodb://localhost:27017/support-ticket-system` | MongoDB connection (required) |
| `PORT` | `5000` | API port |
| `NODE_ENV` | `development` | Runtime environment |

### Frontend (`frontend/.env`)

| Variable | Example | Description |
|----------|---------|-------------|
| `VITE_API_BASE_URL` | `http://localhost:5000/api` | Backend API base URL |

---

## Tests

Backend integration tests use an in-memory MongoDB replica set (no local MongoDB required):

```bash
cd backend
npm test
```

---

## Project structure

```
backend/          Express API, Mongoose models, seed script
frontend/         React UI
database/         Database setup documentation
data-model.md     Schema reference
api-contract.md   REST API contract
```
