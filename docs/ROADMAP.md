# Recipe Website – Team Roadmap

| Person  | Area                                          |
| ------- | --------------------------------------------- |
| Soeren  | Backend: auth / users / likes                 |
| Chris   | Frontend: layout / auth / profile / dashboard |
| Daniel  | Recipes (full-stack)                          |
| Radhika | Database / DevOps / AWS                       |

## Who has to deliver first

Some tasks block other people and should be done first in week 1:

| Who     | What                                               | Who is waiting    |
| ------- | -------------------------------------------------- | ----------------- |
| Radhika | D-01 to D-05 (database, schema, seed data)         | Everyone          |
| Soeren  | A-01 and A-06 (backend structure, auth middleware) | Daniel            |
| Chris   | B-01, B-03, B-05 (routing, components, API client) | Daniel            |
| Daniel  | C-02 (recipe JSON format)                          | Chris (dashboard) |

## Week 1 (everyone)

- [x] Agree on the DB schema
- [x] Write the API endpoints and response formats into [`API.md`](API.md)
- [x] Backend structure + auth middleware (Soeren + Daniel together)
- [x] Agree on branch and PR rules
- [x] Rough wireframes

## Rules

- One task = one issue = one branch = one PR (e.g. `feature/recipe-detail-page`)
- Nobody merges their own PR
- Only use the agreed API format; if it needs to change, tell the team first

## Public and private pages

Visitors land directly on the recipes, without logging in:

| Page                         | Route                               | Login needed | Task       |
| ---------------------------- | ----------------------------------- | ------------ | ---------- |
| Home page (all recipes)      | `/`                                 | No           | C-08       |
| Recipe detail                | `/recipes/:id`                      | No           | C-09       |
| Public profile               | `/users/:id`                        | No           | B-11       |
| Dashboard (your own recipes) | `/dashboard`                        | Yes          | B-13       |
| Create / edit recipe         | `/recipes/new`, `/recipes/:id/edit` | Yes          | C-11, C-18 |
| Settings                     | `/settings/profile`                 | Yes          | B-12       |

"Dashboard" always means the user's own page with "My recipes" and "Liked recipes", never the home page. Guests need a login only to like, create or edit.

---

## Soeren – Backend: auth / users

## Phase 0 – Foundation (week 1)

### A-01 Backend structure (with Daniel)

Express app with folders `routes/`, `controllers/`, `services/`, `middleware/`, plus a `GET /health` endpoint.
**Done when:** the server starts, `/health` returns 200, and Daniel knows where the recipe code goes.

### A-02 Error handling

Central error middleware with one error format for the whole API: `{ "error": { "message": "...", "details": [...] } }`.
**Done when:** unknown routes return a 404 as JSON, and errors never show a stack trace in production.

### A-03 Validation middleware

Reusable `validate(schema)` middleware with zod.
**Done when:** Daniel uses it for the recipe endpoints too.

## Phase 1 – Auth

### A-04 POST /auth/register

Takes first name, last name, email, password (min 8 characters) and optional diet preferences. There are no usernames: users are identified by their uuid. Hashes the password with bcrypt. A duplicate email returns 409.
**Done when:** the password is never in a response and is stored hashed in the DB.

### A-05 POST /auth/login

Returns an access token (JWT, 15 min) and sets a refresh token as an httpOnly cookie (7 days). A wrong email and a wrong password both return the same 401 message.
**Done when:** login works with the seed users from Radhika.

### A-06 Auth middleware (high priority, Daniel needs it)

`requireAuth` reads the Bearer token and sets `req.user`.
**Done when:** a missing, invalid or expired token returns 401, and Daniel can use the middleware.

### A-07 GET /auth/me

Returns the logged-in user, without the password.
**Done when:** Chris can check on page load whether someone is logged in.

### A-08 POST /auth/refresh + /auth/logout

Refresh returns a new access token. Refresh tokens are stored hashed in the `refresh_tokens` table. Logout deletes the cookie and sets `revoked_at` on the token.
**Done when:** refreshing fails after logout.

### A-09 Rate limiting

`express-rate-limit` on login and register: 5 attempts per 15 minutes per IP, then 429.
**Done when:** the 6th wrong login returns 429.

## Phase 2 – Users

### A-10 GET /users/:id

Public profile with first and last name, bio, avatar, cover image, join date, badges and counters (recipes, followers, following, likes received). `:id` is the user's uuid. Never includes the email.
**Done when:** Chris can build the profile page with it.

### A-11 PUT /users/me

Edit first name, last name and bio, with validation.
**Done when:** a user can only change their own profile.

### A-12 Avatar upload

Same upload logic as Daniel's recipe images (agree with Daniel). Max 2 MB, images only.
**Done when:** the avatar shows up on the profile.

## Phase 3 – Likes

A like also counts as saving the recipe: users find their liked recipes again on their own page. There is no separate save or favorite function.

### A-13 POST / DELETE /recipes/:id/like

Like or unlike a recipe. Returns `isLiked` and the new like count. Sending it twice causes no error. A non-existent recipe returns 404.
**Done when:** the `likes` table (from Radhika) is filled correctly.

### A-14 GET /users/me/liked

Paginated, in the same recipe format as Daniel's list.
**Done when:** Chris can use the response directly with Daniel's RecipeCard.

### A-15 isLiked in recipe responses (with Daniel)

Recipe responses include `isLiked: true/false` for the logged-in user.
**Done when:** the heart button shows the right state.

## Phase 4 – Finish

### A-16 Tests

Supertest tests for register, login, middleware (401) and likes.
**Done when:** they run green in GitHub Actions.

### A-17 Swagger docs

All endpoints, including Daniel's, documented at `/api/docs`.
**Done when:** the frontend team can look up any endpoint there.

### A-18 Security basics

Add helmet, restrict CORS to the frontend URL only, and keep no secrets in the code.
**Done when:** requests from other origins are blocked.

> Security check (feat--security-check): helmet on the backend and security headers in `frontend/nginx.conf`; the server refuses to start without `DATABASE_URL`, `CLIENT_ORIGIN` or a JWT secret of 32+ characters (`backend/src/config/env.js`); JWTs only accept HS256; a general API rate limit plus per-user limits for uploads and new recipes; maximum list sizes for recipes; `coverUrl` only accepts our own uploaded images; `npm audit` runs in CI. SQL injection: all queries go through Prisma or `Prisma.sql` templates, which send values as parameters. Never pass user input to `$queryRawUnsafe` / `$executeRawUnsafe`.

---

## Chris – Frontend: layout / auth / profile / dashboard

## Phase 0 – Foundation (week 1, others depend on this)

### B-01 Routing

React Router with `/`, `/login`, `/register`, `/recipes/:id`, `/recipes/new`, `/recipes/:id/edit`, `/users/:id`, `/dashboard`, `/settings/profile` and a 404 page. `/` is the home page with all recipes (Daniel's C-08); the login page lives at `/login` only.
**Done when:** every route shows at least a placeholder page, and opening the app shows the home page, not the login.

### B-02 Base layout

Navbar (logo, links, login/register buttons or user menu), footer and content container.
**Done when:** every page uses the same layout.

### B-03 Base components

Button (primary/secondary/danger, loading state), Input and Textarea (with label and error text), Select, Card, Modal (confirm dialog), Spinner and EmptyState.
**Done when:** Daniel can use them, and there is one demo page that shows all of them.

**Status:** Modal (confirm dialog) done by Daniel for C-19: `frontend/src/components/ConfirmDialog.jsx` (usage in `frontend/src/pages/RecipeDetail.jsx`). The other base components and the demo page are still open.

### B-04 Styles

Colors, fonts and spacing as CSS variables or Tailwind config.
**Done when:** there are no hardcoded colors in components.

### B-05 API client

Axios instance with the base URL from `.env`. It attaches the token automatically, and on a 401 it tries one refresh, then logs the user out.
**Done when:** Daniel and Chris only use this client, never plain `fetch`.

## Phase 1 – Auth (use mock data until Soeren is ready)

### B-06 Auth context

Holds `user`, `login()`, `logout()`, `register()` and `loading`. Calls `/auth/me` on app start. Keeps the access token in memory only, not in localStorage.
**Done when:** a page reload keeps you logged in.

### B-07 Login page

Email and password, client-side validation, and server errors shown. After login, redirect back to the page you came from.
**Done when:** a wrong password shows a clear message.

### B-08 Register page

First name, last name, email, password, password confirmation and diet preference chips. Shows "email already taken" on a 409. Logs the user in automatically after success.
**Done when:** all validation errors show up under the right field.

### B-09 Protected routes

`<ProtectedRoute>` redirects to `/login?redirect=...`.
**Done when:** `/dashboard` and `/recipes/new` can't be opened without a login, while `/`, `/recipes/:id` and `/users/:id` stay open for guests.

### B-10 User menu + logout

Avatar and first name in the navbar, with a dropdown for profile, dashboard and logout.
**Done when:** logout clears the state and redirects to the home page.

## Phase 2 – Profile

### B-11 Public profile page

Cover image, avatar, first and last name, bio, join date, counters, badges and a grid of the user's recipes (using Daniel's RecipeCard).
**Done when:** a non-existent user shows a "not found" message.

### B-12 Edit profile page

Form for first name, last name and bio, plus avatar and cover upload with a preview.
**Done when:** the changes show up in the navbar immediately.

## Phase 3 – Dashboard

### B-13 Dashboard layout

Tabs for "My recipes" and "Liked recipes", plus a "New recipe" button.
**Done when:** the selected tab shows in the URL (`?tab=liked`).

### B-14 My recipes tab

RecipeCards with edit and delete buttons. Delete uses Daniel's API and the confirm modal.
**Done when:** a deleted recipe disappears from the list without a reload.

### B-15 Like button + liked recipes tab

Soeren heart button component that updates right away (`isLiked` and like count) and rolls back on an error. Daniel uses it on the detail page and the RecipeCard. For guests it shows the like count, and a click leads to `/login?redirect=...`.
**Done when:** liking on the detail page shows up in the "Liked recipes" tab, and a guest's click opens the login instead of an error.

### B-16 (Optional) Stats

Number of recipes and likes received.

## Phase 4 -- Finish

### B-17 States + notifications

Loading, error and empty states on all your own pages, plus toasts for "Saved" and "Deleted".
**Done when:** no page stays blank while it loads.

### B-18 Mobile navbar

Hamburger menu on small screens.
**Done when:** everything is usable at 375px.

### B-19 Tests

Component tests for login validation and protected routes.
**Done when:** they run green in CI.

---

## Daniel – Recipes (full-stack)

Order: first **show** recipes, then **create**, then **edit/delete**, finally **search** and polish.

## Phase 0 – Prep (week 1, with the team)

### C-01 Define recipe data model

Agree with Radhika on the fields for `recipes`, `ingredient_sections`, `ingredients`, `steps`, `categories` and `recipe_categories`, as defined in [`database-schema.md`](database-schema.md).
**Done when:** the schema is in Prisma and Radhika has run the migration.

### C-02 Define recipe API contract

Write the recipe endpoints and the JSON format into [`API.md`](API.md) (`RecipeCard` and `RecipeDetail`). Shortened example:

```json
{
  "id": "0b8e7d6c-5a4f-4e3d-9c2b-1a0f9e8d7c6b",
  "title": "Spaghetti Carbonara",
  "description": "...",
  "coverUrl": "/uploads/recipes/abc.webp",
  "prepMinutes": 10,
  "cookMinutes": 15,
  "totalMinutes": 25,
  "servings": 2,
  "difficulty": "easy",
  "categories": [{ "id": 3, "name": "Pasta", "slug": "pasta", "type": "dish" }],
  "author": { "id": "6f1c2a9e-…", "firstName": "Lena", "lastName": "Hofer", "avatarUrl": null },
  "ingredientSections": [
    {
      "id": null,
      "title": null,
      "position": 0,
      "ingredients": [
        { "id": 21, "position": 0, "quantity": 3, "unit": null, "name": "eggs", "note": null }
      ]
    }
  ],
  "steps": [
    { "id": 31, "position": 1, "title": "Cook the pasta", "description": "Boil the pasta..." }
  ],
  "isLiked": false,
  "publishedAt": "2026-10-16T09:00:00Z"
}
```

**Done when:** the team has agreed on the format and Chris knows what the dashboard gets.

### C-03 Mock data

Create a `mockRecipes.json` with 5–10 recipes in exactly this format.
**Done when:** the frontend can work without a backend.

> Depends on: Radhika (tables), Soeren (auth middleware), Chris (layout, base components, API client)

## Phase 1 – Show recipes

### C-04 GET /recipes

List of published, public recipes with simple pagination (`?page=1&limit=12`). Return `items`, `total`, `page` and `limit`.
**Done when:** the endpoint returns the seed recipes and a page 2 works.

### C-05 GET /recipes/:id

One recipe including ingredient sections, ingredients, steps, categories and author.
**Done when:** a non-existent ID returns 404 instead of crashing.

### C-06 GET /categories

List of all categories (for filters and the form later).
**Done when:** it returns the categories from the seed data.

### C-07 Recipe card component

Shows cover image, title, total time, categories, author and the like button (B-15), and links to the detail page. Uses a placeholder image if there is none.
**Done when:** the card looks good with long titles and without an image.

### C-08 Recipe list page (home page)

Grid of recipe cards on the home page (`/`), first with mock data, then with `GET /recipes`. This is the first page every visitor sees, with or without a login.
**Done when:** real recipes from the DB are shown without a login, and loading and error states are visible.

### C-09 Recipe detail page

Large cover image, title, info (prep/cook time, servings, difficulty, categories), ingredient list grouped by section, numbered steps, cook's note and author with a link to the profile.
**Done when:** opening `/recipes/1` directly in the browser works (also without a login), and a non-existent ID shows a "not found" message.

## Phase 2 – Create recipes

### C-10 POST /recipes

Logged-in users only (auth middleware). Validate with zod, using the rules in `API.md`: a draft only needs a title; to publish (`"publish": true`) it also needs a cover image, at least 1 ingredient and 1 step, prep/cook time, servings and difficulty. Save the recipe, ingredient sections, ingredients, steps and categories in one transaction.
**Done when:** without a login it returns 401, with invalid data 400 plus clear error messages, and with valid data 201 plus the new recipe.

### C-11 Create recipe form (basic fields)

Page `/recipes/new`: title, description, categories (multi-select from C-06), prep time, cook time, servings, difficulty, cook's note, visibility and "allow comments". Buttons for "Save draft" and "Publish". Logged-in users only.
**Done when:** the form shows validation errors under the fields and redirects to the new recipe after saving.

### C-12 Dynamic ingredients

Rows with quantity (number), unit, name and note. "Add ingredient", remove and "Add section" buttons (e.g. "For the sauce").
**Done when:** you can add or remove any number of rows and sections, and empty rows are not sent.

### C-13 Dynamic steps

Steps with a title and a description, numbered automatically. Add, remove and move up/down.
**Done when:** the order is saved correctly and shows correctly on the detail page.

## Phase 3 – Images

### C-14 Recipe image upload (backend)

`POST /uploads/recipe-image` with multer. Allow only jpg, png and webp, max 5 MB, and store files under a random name. Return the image URL.
**Done when:** wrong file types and files that are too big are rejected.

### C-15 Image upload in the form (frontend)

File picker with a preview and a remove button. Upload first, then save the recipe with the image URL.
**Done when:** the image shows up on the card and the detail page.

> Later: when Radhika switches to S3, only the storage location in C-14 changes.

## Phase 4 – Edit & delete

### C-16 PUT /recipes/:id

Only the author may edit (otherwise 403). Ingredient sections, ingredients, steps and categories are replaced completely.
**Done when:** another user gets 403 and the author can change everything.

### C-17 DELETE /recipes/:id

Only the author. Ingredient sections, ingredients, steps, likes and comments are deleted along with the recipe (cascade).
**Done when:** the recipe is gone and no orphaned rows are left in the DB.

### C-18 Edit recipe page

`/recipes/:id/edit` reuses the form from C-11 to C-15, filled with the existing data.
**Done when:** the edit button only shows for the author, and changes appear immediately after saving.

### C-19 Delete with confirmation

Delete button on the detail page with a confirmation dialog (modal from Chris), then redirect to the home page.
**Done when:** nothing gets deleted by accident.

## Phase 5 – Search & filters

### C-20 Search and filters (backend)

Extend `GET /recipes`: `?search=` (title, case-insensitive), `?category=` (one or more category slugs, comma-separated), `?difficulty=`, `?maxTime=` (total time) and `?author=` (user uuid), plus `?sort=newest|trending|popular` (newest = by `publishedAt`).
**Done when:** the filters can be combined and pagination still works.

### C-21 Search bar and filters (frontend)

Search field (with a short delay before it searches) and filters for category and max time. The filters show up in the URL (`?search=pasta&category=dinner,vegetarian`).
**Done when:** reloading the page keeps the filters, and an empty result shows "No recipes found".

### C-22 Pagination UI

Page buttons or "Load more" under the grid.
**Done when:** it works together with the search and filters.

## Phase 6 – Finish

### C-23 Tests for recipe endpoints

At minimum: create (valid/invalid), edit and delete by another user (403), and filters.
**Done when:** the tests run green in GitHub Actions.

### C-24 Mobile layout

Check every recipe page at phone width: 1 column grid, usable form, no horizontal scrolling.
**Done when:** everything is checked in the browser's dev tools at 375px.

### C-25 Polish

Consistent loading and error states, a cleaned-up console, and a quick check with Chris that the "My recipes" dashboard uses the same recipe card.

---

### Radhika – DB / DevOps

## Phase 0 – Database (week 1, everyone waits on this)

### D-01 Postgres in Docker

`docker-compose.yml` with Postgres and a volume, plus a `.env.example`.
**Done when:** everyone can start the DB with `docker compose up db`.
**Status:** ✅ Done (#77)

### D-02 Prisma setup

Prisma in the backend, with npm scripts for `migrate`, `studio` and `seed`.
**Done when:** `npx prisma studio` shows the DB.
**Status:** ✅ Done (#82)

### D-03 Schema

All 19 tables from [`database-schema.md`](database-schema.md), including `refresh_tokens` for Soeren. Add the relations, `onDelete: Cascade` / `SetNull` as noted there, the composite primary keys (e.g. `(userId, recipeId)` in `likes`, so nobody can like twice), and `createdAt`/`updatedAt`.
**Done when:** the migration runs and an ER diagram is in the README.
**Status:** ✅ Done (#84)

### D-04 Indexes

The seven indexes from the "Indexes" section in `database-schema.md`.
**Done when:** `EXPLAIN` shows an "Index Scan" for Daniel's list, detail and filter queries.
**Status:** ✅ Done (#99)

### D-05 Seed data

3 test users (passwords documented in the README), 6–8 categories, 15–20 recipes with ingredients and steps, and a few likes.
**Done when:** `npm run seed` resets the DB and fills it again.
**Status:** ✅ Done (#108)

### D-06 README: local setup

Step by step from `git clone` to a running app.
**Done when:** someone new can get the app running with only the README.
**Status:** ✅ Done (#109)

## Phase 1 – Docker

### D-07 Backend Dockerfile

`node:24-alpine`, `npm ci --omit=dev`, `prisma generate`, migrations on start, running as a non-root user.
**Done when:** the image builds and connects to the DB.
**Status:** ✅ Done (#110). Render uses this image for the backend (D-17).

### D-08 Frontend Dockerfile

Multi-stage build: build the app, then serve it with nginx, including a SPA fallback so reloading `/recipes/5` works.
**Done when:** every route works after a reload.
**Status:** ✅ Done (#111). Vercel builds the frontend itself (D-18), so this image is not used for the deployment.

### D-09 Full docker-compose

DB, backend and frontend with healthchecks. The backend starts only once the DB is ready.
**Done when:** `docker compose up` starts the whole app.
**Status:** ✅ Covered by `npm run dev` in the repository root (`scripts/start.mjs`, #116): starts the database in Docker, the backend and the frontend with one command.

### D-10 .dockerignore

Exclude `node_modules`, `.env` and `.git`.
**Done when:** the images stay small.
**Status:** ✅ Done (#114)

## Phase 2 – CI

### D-11 GitHub Actions

Add the workflows, adjust the script names, and get all checks green.
**Done when:** every PR is checked automatically.
**Status:** Handed over: CI checks belong to the people who write the code. `pr-policy.yml` and Soeren's `test.yml` (backend tests) exist.

> **Heads-up Soeren / Chris:** a frontend lint + build check is still missing (#58 is closed).

### D-12 Branch protection + CODEOWNERS

Put the real GitHub names in, and require 1 review plus a green CI.
**Done when:** you can't push directly to `main`.
**Status:** Handed over: `main` and `develop` are protected and need 1 approval. CODEOWNERS and required CI checks are left to the team.

> **Consult Daniel** (repo owner): set the default branch to `develop`, so new PRs don't target `main` by mistake.

### D-13 Help Soeren

Once Phase 0 to 2 are done, take over a task from Soeren (e.g. A-13 to A-15 likes).

## Phase 3 – Deployment (replaces the AWS plan)

We deploy with free services instead of AWS: frontend on **Vercel**, backend on **Render**, database on **Neon**, images on **Cloudinary**. Radhika deploys everything once the features are done. HTTPS is included on all of them.

### D-14 Architecture

Short diagram and description of the four services in the README.
**Done when:** the README shows where each part runs.

### D-15 Neon database

Create the Postgres database on Neon (free, doesn't expire; Render's free database is deleted after 30 days). Apply the migrations and run the seed once for the demo data.
**Done when:** the live database has all tables and the test users.

### D-16 Cloudinary for images

Render's free server has no permanent disk, so uploaded images would be lost on every restart. Switch `saveImage()` and `deleteImage()` in `backend/src/services/storage.service.js` to Cloudinary. Nothing else in the code changes.
**Done when:** an uploaded image still shows after a backend restart.

> **Heads-up Soeren:** he wrote `storage.service.js`. Same functions, only the storage location changes.
> **Heads-up Daniel:** recipe image uploads (C-14) use the same `saveImage()`. Image URLs become full `https://res.cloudinary.com/...` URLs.

### D-17 Render backend

Deploy the backend from `backend/Dockerfile` (D-07), which applies migrations on start. Environment variables: `DATABASE_URL` (Neon), `JWT_ACCESS_SECRET`, `CLIENT_ORIGIN` (Vercel URL), Cloudinary credentials. Health check: `/api/health`.
**Done when:** `https://<backend>.onrender.com/api/health` returns `{"status":"ok"}`.

> **Consult Soeren:** `app.set('trust proxy', ...)` in `backend/src/app.js` must be turned on behind Render's proxy, otherwise all visitors share one IP and the login rate limit (A-09) blocks everyone. The exact value is confirmed during the test deployment.
>
> It is set by the `TRUST_PROXY` environment variable: the number of proxies in front of the backend (default `1` when `NODE_ENV=production`). Requests that come through Vercel's `/api` rewrite (D-18) probably pass two proxies (Vercel, then Render), so `TRUST_PROXY=2` is likely. To confirm: temporarily add `app.get('/api/ip', (req, res) => res.send(req.ip))`, open it in the browser and compare with your real IP (e.g. on https://api.ipify.org). Increase `TRUST_PROXY` until they match, then remove the route. Too low: everyone shares one rate limit. Too high: attackers can fake their IP with an `X-Forwarded-For` header.

### D-18 Vercel frontend

Deploy the `frontend/` folder. A `vercel.json` forwards `/api/*` to the Render backend (so the login cookie works without code changes) and sends every other path to `index.html` (SPA fallback). It also needs the same security headers as `frontend/nginx.conf` (A-18), in its `headers` section; nginx is only used for the Docker image.
**Done when:** every page works after a reload, and login stays active after a reload.

### D-19 Test and final deployment

First a test deployment of `develop` to find problems early, then the final deployment of `main` once all features are done. Smoke test on the live URLs: register, login, browse, create a recipe, like, reload pages.
**Done when:** the live site works end to end and the links are in the README.

Note: Render's free backend sleeps after 15 minutes without visitors, so the first visit then takes about a minute. Open the site a minute before a demo.

---

## End (everyone)

- [ ] Test each other's features (everyone tests something they didn't build)
- [ ] Bugfixes
- [ ] Final README
- [ ] Demo / presentation
