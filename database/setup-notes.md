# Database Setup Notes

## Technology

| Item | Choice |
|------|--------|
| Database | **MongoDB** |
| ODM | **Mongoose** (see `backend/src/models/`) |
| Connection | `MONGO_URI` environment variable |

MongoDB stores tickets, users, comments, and status history in separate collections. Data is written to disk by the MongoDB server process, so records survive backend restarts as long as the database keeps running.

---

## Prerequisites

- **Node.js** 18+ (for backend and seed script)
- **MongoDB** — use one of the options below

---

## Option A: Docker Compose (recommended)

Reproducible local MongoDB with a named volume so data persists across container restarts.

### 1. Start MongoDB

From the repository root:

```bash
docker compose up -d mongodb
```

Wait until the container is healthy:

```bash
docker compose ps
```

### 2. Configure environment

```bash
cp backend/.env.example backend/.env
```

Set `MONGO_URI` in `backend/.env`:

```env
MONGO_URI=mongodb://localhost:27017/support-ticket-system
```

Do not commit `backend/.env`. It is listed in `.gitignore`.

### 3. Install backend dependencies

```bash
cd backend
npm install
```

### 4. Seed sample data

```bash
npm run seed
```

Expected output includes 4 users, 5 tickets, 5 comments, and 7 status history records.

### 5. Start the backend

```bash
npm run dev
```

The API listens on `http://localhost:5000` (or the `PORT` in `.env`).

### 6. Stop services

```bash
# Stop backend: Ctrl+C in the dev terminal

# Stop MongoDB (data remains in the Docker volume)
docker compose stop mongodb
```

Restart later with `docker compose up -d mongodb`; seeded data remains until you remove the volume or re-run the seed cleanup.

---

## Option B: Local MongoDB installation

If you already run MongoDB on your machine (Homebrew, official installer, etc.):

1. Start the MongoDB service (example for Homebrew):

   ```bash
   brew services start mongodb-community
   ```

2. Copy and configure `backend/.env` as in Option A, step 2.

3. Run `npm install`, `npm run seed`, and `npm run dev` from `backend/`.

Use the same `MONGO_URI` format: `mongodb://localhost:27017/support-ticket-system`.

---

## Option C: MongoDB Atlas (cloud)

1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user and allow your IP in **Network Access**.
3. Copy the connection string from Atlas and set it as `MONGO_URI` in `backend/.env`.
4. Replace `<password>` with your database user password. **Never commit credentials.**

Example shape (use your own cluster host and credentials):

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/<database-name>?retryWrites=true&w=majority
```

Then run `npm run seed` and `npm run dev` from `backend/`.

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGO_URI` | Yes | MongoDB connection string for the app and seed script |
| `PORT` | No | HTTP port (default `5000`) |
| `NODE_ENV` | No | `development` locally; tests set `test` automatically |

See `backend/.env.example` for a safe template. Tests use an in-memory MongoDB replica set (`backend/tests/setup.ts`) and do not require a running local database.

---

## Schema and initialization

There is no separate SQL-style migration tool. Mongoose schemas in `backend/src/models/` define the structure; collections are created on first write.

| Collection | Model file |
|------------|------------|
| `users` | `backend/src/models/User.ts` |
| `tickets` | `backend/src/models/Ticket.ts` |
| `comments` | `backend/src/models/Comment.ts` |
| `statushistories` | `backend/src/models/StatusHistory.ts` |

Full field documentation: [`data-model.md`](../data-model.md).

---

## Seed data

**Command:** `cd backend && npm run seed`

**Script:** `backend/src/utils/seed.ts`

The seed is **idempotent**: it removes prior seed records (identified by the `@support-ticket-seed.local` email domain), then inserts fresh data.

### Seeded users (4)

| Name | Email | Role |
|------|-------|------|
| Admin User | `admin@support-ticket-seed.local` | Admin |
| Support Agent | `support@support-ticket-seed.local` | Support |
| Alice Johnson | `alice@support-ticket-seed.local` | User |
| Bob Smith | `bob@support-ticket-seed.local` | User |

### Seeded tickets (5)

| Title | Status |
|-------|--------|
| Unable to login to portal | Open |
| Email notifications not received | In Progress |
| Printer offline on 3rd floor | Resolved |
| VPN access request | Closed |
| Duplicate ticket - ignore | Cancelled |

### Seeded comments (5)

Comments are attached to the login, email, printer, and VPN tickets (two on the login ticket).

### Verify via API

With the backend running after seeding:

```bash
curl -s http://localhost:5000/api/users | head
curl -s "http://localhost:5000/api/tickets" | head
curl -s "http://localhost:5000/api/tickets/<ticket-id>/comments" | head
```

You should see the seeded users and tickets. After stopping and restarting only the backend (MongoDB still running), the same responses should return the same data.

---

## Persistence checklist

| Step | Persists? |
|------|-----------|
| Stop and restart **backend** | Yes — data stays in MongoDB |
| Stop and restart **MongoDB** (Docker volume or local data dir) | Yes |
| `docker compose down` (without `-v`) | Yes — volume retained |
| `docker compose down -v` | No — volume removed |
| `npm run seed` | Replaces seed records only; other data untouched |

---

## Troubleshooting

| Issue | What to check |
|-------|----------------|
| `MONGO_URI is not defined` | Create `backend/.env` from `.env.example` and set `MONGO_URI` |
| Connection refused on `localhost:27017` | Start MongoDB (`docker compose up -d mongodb` or local service) |
| Seed fails with duplicate key | Run seed again; cleanup runs before insert |
| Empty ticket list in UI | Run `npm run seed` and ensure frontend `VITE_API_BASE_URL` points to the backend |
