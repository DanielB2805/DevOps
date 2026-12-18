# DevOps

This repository contains the DevOps application frontend and backend.

## Live demo

- Website: https://mahlzeit-sigma.vercel.app
- API health check: https://mahlzeit-api.onrender.com/api/health

The backend runs on Render's free plan and sleeps after 15 minutes without visitors, so the first page load can take about a minute.

## Prerequisites

- [Node.js](https://nodejs.org/) 24 or later (the backend loads the generated Prisma client as TypeScript, which older versions can't run). Check with `node -v`; with nvm: `nvm install 24`
- npm (included with Node.js)
- [Docker](https://www.docker.com/) with Docker Compose (for the local PostgreSQL database)

## Installation

Clone the repository and install the dependencies for both applications:

```bash
git clone https://github.com/DanielB2805/DevOps.git
cd DevOps

cd backend
npm ci

cd ../frontend
npm ci
```

> **Windows:** If PowerShell blocks `npm` because of the execution policy, use `npm.cmd` instead (e.g. `npm.cmd install`).

## Database setup

The backend uses PostgreSQL (via Docker) and Prisma.

### Quick start

Once the root `.env` exists and is copied to `backend/.env` (steps 1 and 2 below), one command does the rest. Run it from the repository root:

```bash
node scripts/db.mjs              # start the database
node scripts/db.mjs --migrate    # also apply Prisma migrations (runs in Docker)
node scripts/db.mjs --studio     # also open Prisma Studio afterwards
```

The script creates `backend/.env` if it is missing (or stops if its `DATABASE_URL` differs from the root `.env`), starts Docker Desktop on Windows if it is not running, and waits until the database is healthy. The flags can be combined.

Then fill the database with test data: `cd backend && npm run seed` (see [Test users](#test-users)).

### Manual setup

1. Create the environment file in the repository root and replace the placeholder values:

   ```bash
   cp .env.example .env
   ```

   `JWT_ACCESS_SECRET` needs at least 32 random characters, otherwise the backend refuses to start. Generate one with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```

2. Copy the same file to `backend/`. The backend and Prisma read their settings (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `CLIENT_ORIGIN`) from `backend/.env`, so it needs the same values as the root `.env`:

   ```bash
   cp .env backend/.env
   ```

   If you change the root `.env` later, copy it again.

3. Start the database from the repository root:

   ```bash
   docker compose up db -d
   ```

4. Create the tables and fill them with test data:

   ```bash
   cd backend
   npm run migrate
   npm run seed
   ```

   The seed prints `Seeded 3 users, 11 categories and 16 recipes.` The logins are listed under [Test users](#test-users).

5. Open Prisma Studio to verify the data:

   ```bash
   npm run studio
   ```

   Studio should open without errors and show the seeded recipes.

Further Prisma scripts in `backend`:

| Command           | Description                           |
| ----------------- | ------------------------------------- |
| `npm run migrate` | Create and apply database migrations  |
| `npm run seed`    | Fill the database with seed data      |
| `npm run studio`  | Open Prisma Studio to browse the data |

### Test users

`npm run seed` empties the database and fills it again with the recipes from `frontend/src/mocks/mockRecipes.json`: 3 users, 11 categories and 16 recipes (15 published, 1 draft) with ingredients, steps and photos. All test users have the same password.

| Name        | Email               | Password       |
| ----------- | ------------------- | -------------- |
| Lena Hofer  | `lena@example.com`  | `Password123!` |
| Jonas Weber | `jonas@example.com` | `Password123!` |
| Mia Schulz  | `mia@example.com`   | `Password123!` |

> **Warning:** the seed deletes all existing data first. Only run it against your local database.

### Troubleshooting

If Prisma Studio reports **authentication failed**, your database volume was created with older credentials. Remove the volume and start the database again:

```bash
docker compose down -v
docker compose up db -d
```

> **Warning:** `docker compose down -v` deletes all data stored in the local database.

If `npm run migrate` fails on Windows with **`spawn UNKNOWN`**, Windows Smart App Control is blocking Prisma's schema engine (`schema-engine-windows.exe`). Run the migration in a Docker container instead, from the repository root:

```bash
docker compose run --rm migrate
```

The container reads the credentials from the root `.env` and connects to the `db` service. New migration files are written to `backend/prisma/migrations` as usual. `npm run studio` is not affected and works natively.

## Database schema

The ER diagram below shows all 19 tables. Full column details are in [docs/database-schema.md](docs/database-schema.md); the Prisma schema is in `backend/prisma/schema.prisma`.

```mermaid
erDiagram
    users ||--o{ password_resets : "resets password"
    users ||--o{ refresh_tokens : "stays logged in"
    users ||--o{ follows : "follows (follower_id)"
    users ||--o{ follows : "is followed (following_id)"
    users ||--o{ user_diet_preferences : chooses
    categories ||--o{ user_diet_preferences : "diet category"
    users ||--o{ recipes : writes
    recipes ||--o{ ingredient_sections : has
    recipes ||--o{ ingredients : has
    ingredient_sections |o--o{ ingredients : groups
    recipes ||--o{ steps : has
    recipes ||--o{ recipe_categories : "tagged with"
    categories ||--o{ recipe_categories : contains
    users ||--o{ likes : gives
    recipes ||--o{ likes : receives
    users ||--o{ comments : writes
    recipes ||--o{ comments : has
    comments |o--o{ comments : "replies (parent_id)"
    users ||--o{ comment_likes : gives
    comments ||--o{ comment_likes : receives
    users ||--o{ collections : owns
    collections ||--o{ collection_recipes : contains
    recipes ||--o{ collection_recipes : "saved in"
    users ||--o{ shopping_list_items : owns
    recipes |o--o{ shopping_list_items : "source of"
    users ||--o{ user_badges : earns
    badges ||--o{ user_badges : "awarded as"

    users {
        uuid id PK
        varchar first_name
        varchar last_name
        varchar email UK
        varchar password_hash
        text bio
        text avatar_url
        text cover_url
        timestamptz created_at
        timestamptz updated_at
    }
    password_resets {
        serial id PK
        uuid user_id FK
        varchar token_hash
        timestamptz expires_at
        timestamptz used_at
    }
    refresh_tokens {
        serial id PK
        uuid user_id FK
        varchar token_hash
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }
    follows {
        uuid follower_id PK, FK
        uuid following_id PK, FK
        timestamptz created_at
    }
    recipes {
        uuid id PK
        uuid author_id FK
        varchar title
        text description
        text cover_url
        integer prep_minutes
        integer cook_minutes
        integer servings
        varchar difficulty
        text cook_note
        varchar visibility
        boolean allow_comments
        timestamptz published_at
        timestamptz created_at
        timestamptz updated_at
    }
    ingredient_sections {
        serial id PK
        uuid recipe_id FK
        varchar title
        integer position
    }
    ingredients {
        serial id PK
        uuid recipe_id FK
        integer section_id FK
        integer position
        numeric quantity
        varchar unit
        varchar name
        varchar note
    }
    steps {
        serial id PK
        uuid recipe_id FK
        integer position
        varchar title
        text description
    }
    categories {
        serial id PK
        varchar name
        varchar slug UK
        varchar type
    }
    recipe_categories {
        uuid recipe_id PK, FK
        integer category_id PK, FK
    }
    user_diet_preferences {
        uuid user_id PK, FK
        integer category_id PK, FK
    }
    likes {
        uuid user_id PK, FK
        uuid recipe_id PK, FK
        timestamptz created_at
    }
    comments {
        serial id PK
        uuid recipe_id FK
        uuid author_id FK
        integer parent_id FK
        text body
        timestamptz created_at
        timestamptz updated_at
    }
    comment_likes {
        uuid user_id PK, FK
        integer comment_id PK, FK
        timestamptz created_at
    }
    collections {
        serial id PK
        uuid owner_id FK
        varchar name
        text description
        boolean is_public
        timestamptz created_at
    }
    collection_recipes {
        integer collection_id PK, FK
        uuid recipe_id PK, FK
        timestamptz added_at
    }
    shopping_list_items {
        serial id PK
        uuid user_id FK
        uuid recipe_id FK
        varchar name
        numeric quantity
        varchar unit
        boolean checked
        timestamptz created_at
    }
    badges {
        serial id PK
        varchar name
        varchar icon
        text description
    }
    user_badges {
        uuid user_id PK, FK
        integer badge_id PK, FK
        timestamptz awarded_at
    }
```

### Indexes

The seven indexes from the [Indexes](docs/database-schema.md#indexes) section in `docs/database-schema.md` are created by a Prisma migration (`backend/prisma/migrations/20261106104822_add_indexes`). They speed up the recipe list, the recipe detail page and the filters.

| Index                               | Table               | Columns                   | Used by                         |
| ----------------------------------- | ------------------- | ------------------------- | ------------------------------- |
| `idx_recipes_published_at`          | `recipes`           | `published_at`            | Recipe list (newest first)      |
| `idx_recipes_author_id`             | `recipes`           | `author_id`               | Filter by author, profile pages |
| `idx_ingredients_recipe_id`         | `ingredients`       | `recipe_id`               | Recipe detail                   |
| `idx_steps_recipe_id`               | `steps`             | `recipe_id`               | Recipe detail                   |
| `idx_recipe_categories_category_id` | `recipe_categories` | `category_id`             | Filter by category              |
| `idx_likes_recipe_created`          | `likes`             | `recipe_id`, `created_at` | Like counts, trending sort      |
| `idx_comments_recipe_id`            | `comments`          | `recipe_id`               | Comments of a recipe            |

#### Check that the indexes are used

1. Get the latest code and apply the migration:

   ```bash
   git pull
   cd backend
   npm ci
   npm run migrate
   ```

   On Windows with Smart App Control, run `node scripts/db.mjs --migrate` from the repository root instead (see [Troubleshooting](#troubleshooting)).

2. Open `psql` in the database container (from the repository root, with the values from your root `.env`):

   ```bash
   docker compose exec db psql -U <POSTGRES_USER> -d <POSTGRES_DB>
   ```

3. Turn off full table scans for this session, then run `EXPLAIN` on the list, detail and filter queries. With an (almost) empty database Postgres prefers a full table scan, because it is faster on tiny tables, so without these two settings it would ignore the indexes:

   ```sql
   SET enable_seqscan = off;
   SET enable_bitmapscan = off;

   -- Recipe list (newest first)
   EXPLAIN SELECT * FROM recipes WHERE published_at IS NOT NULL ORDER BY published_at DESC LIMIT 12;

   -- Recipe detail
   EXPLAIN SELECT * FROM ingredients WHERE recipe_id = '00000000-0000-4000-8000-000000000000';
   EXPLAIN SELECT * FROM steps WHERE recipe_id = '00000000-0000-4000-8000-000000000000';

   -- Filters (category and author)
   EXPLAIN SELECT * FROM recipe_categories WHERE category_id = 1;
   EXPLAIN SELECT * FROM recipes WHERE author_id = '00000000-0000-4000-8000-000000000000';
   ```

4. Each query plan shows `Index Scan using idx_...` (the recipe list shows `Index Scan Backward`, because it reads the index in descending order). The two `SET` commands only apply to the current `psql` session, so nothing changes for the app.

## Start the application

To start the database, backend, and frontend together from the repository root:

```bash
npm run dev
```

Add `--migrate` when Prisma migrations should be applied while starting:

```bash
npm run dev -- --migrate
```

Press `Ctrl+C` to stop the backend and frontend. The database container remains
running for the next start.

Alternatively, start each part separately as described below.

Start the backend in one terminal:

```bash
cd backend
npm run dev
```

The backend is available at <http://localhost:3000>. Its health-check endpoint is <http://localhost:3000/api/health>. All API routes start with `/api`.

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
