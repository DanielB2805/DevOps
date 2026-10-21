# DevOps

This repository contains the DevOps application frontend and backend.

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- npm (included with Node.js)
- [Docker](https://www.docker.com/) with Docker Compose (for the local PostgreSQL database)

## Installation

Clone the repository and install the dependencies for both applications:

```bash
git clone <repository-url>
cd DevOps

cd backend
npm ci

cd ../frontend
npm ci
```

> **Windows:** If PowerShell blocks `npm` because of the execution policy, use `npm.cmd` instead (e.g. `npm.cmd install`).

## Database setup

The backend uses PostgreSQL (via Docker) and Prisma.

1. Create the environment file in the repository root and replace the placeholder values:

   ```bash
   cp .env.example .env
   ```

2. Create `backend/.env` and put the **same** `DATABASE_URL` as in the root `.env` into it. Prisma reads its connection string from `backend/.env`, so differing values cause connection errors.

3. Start the database from the repository root:

   ```bash
   docker compose up db -d
   ```

4. Open Prisma Studio to verify the connection:

   ```bash
   cd backend
   npm run studio
   ```

   Studio should open without errors.

Further Prisma scripts in `backend`:

| Command           | Description                              |
| ----------------- | ---------------------------------------- |
| `npm run migrate` | Create and apply database migrations     |
| `npm run seed`    | Fill the database with seed data         |
| `npm run studio`  | Open Prisma Studio to browse the data    |

### Troubleshooting

If Prisma Studio reports **authentication failed**, your database volume was created with older credentials. Remove the volume and start the database again:

```bash
docker compose down -v
docker compose up db -d
```

> **Warning:** `docker compose down -v` deletes all data stored in the local database.

## Start the application

Make sure the database is running (see [Database setup](#database-setup)).

Start the backend in one terminal:

```bash
cd backend
npm run dev
```

The backend is available at <http://localhost:3000>. Its health-check endpoint is <http://localhost:3000/health>.

Start the frontend in a second terminal:

```bash
cd frontend
npm run dev
```

Open the URL printed by Vite, normally <http://localhost:5173>.

## Production build

Create a production build of the frontend with:

```bash
cd frontend
npm run build
```

To serve the built frontend locally, run:

```bash
npm run preview
```
