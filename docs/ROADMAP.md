# Recipe Website – Team Roadmap

| Person | Area |
|---|---|
| A | Backend: auth / users / favorites |
| B | Frontend: layout / auth / profile / dashboard |
| C | Recipes (full-stack) |
| D | Database / DevOps / AWS |

## Who has to deliver first

Some tasks block other people and should be done first in week 1:

| Who | What | Who is waiting |
|---|---|---|
| D | D-01 to D-05 (database, schema, seed data) | Everyone |
| A | A-01 and A-06 (backend structure, auth middleware) | C |
| B | B-01, B-03, B-05 (routing, components, API client) | C |
| C | C-02 (recipe JSON format) | B (dashboard) |

## Week 1 (everyone)

- [ ] Agree on the DB schema
- [ ] Write the API endpoints and response formats into `API.md`
- [ ] Backend structure + auth middleware (A + C together)
- [ ] Agree on branch and PR rules
- [ ] Rough wireframes

## Rules

- One task = one issue = one branch = one PR (e.g. `feature/recipe-detail-page`)
- Nobody merges their own PR
- Only use the agreed API format; if it needs to change, tell the team first

---

# Person A – Backend: auth / users

## Phase 0 – Foundation (week 1)

### A-01 Backend structure (with C)
Express app with folders `routes/`, `controllers/`, `services/`, `middleware/`, plus a `GET /health` endpoint.
**Done when:** the server starts, `/health` returns 200, and C knows where the recipe code goes.

### A-02 Error handling
Central error middleware with one error format for the whole API: `{ "error": { "message": "...", "details": [...] } }`.
**Done when:** unknown routes return a 404 as JSON, and errors never show a stack trace in production.

### A-03 Validation middleware
Reusable `validate(schema)` middleware with zod.
**Done when:** C uses it for the recipe endpoints too.

## Phase 1 – Auth

### A-04 POST /auth/register
Takes email, username and password (min 8 characters). Hashes the password with bcrypt. A duplicate email or username returns 409.
**Done when:** the password is never in a response and is stored hashed in the DB.

### A-05 POST /auth/login
Returns an access token (JWT, 15 min) and sets a refresh token as an httpOnly cookie (7 days). A wrong email and a wrong password both return the same 401 message.
**Done when:** login works with the seed users from D.

### A-06 Auth middleware (high priority, C needs it)
`requireAuth` reads the Bearer token and sets `req.user`.
**Done when:** a missing, invalid or expired token returns 401, and C can use the middleware.

### A-07 GET /auth/me
Returns the logged-in user, without the password.
**Done when:** B can check on page load whether someone is logged in.

### A-08 POST /auth/refresh + /auth/logout
Refresh returns a new access token. Logout deletes the cookie and invalidates the refresh token.
**Done when:** refreshing fails after logout.

### A-09 Rate limiting
`express-rate-limit` on login and register: 5 attempts per 15 minutes per IP, then 429.
**Done when:** the 6th wrong login returns 429.

## Phase 2 – Users

### A-10 GET /users/:id
Public profile with username, bio, avatar, join date and number of recipes. Never includes the email.
**Done when:** B can build the profile page with it.

### A-11 PUT /users/me
Edit username and bio, with validation. The username must stay unique.
**Done when:** a user can only change their own profile.

### A-12 Avatar upload
Same upload logic as C's recipe images (agree with C). Max 2 MB, images only.
**Done when:** the avatar shows up on the profile.

## Phase 3 – Favorites

### A-13 POST / DELETE /recipes/:id/favorite
Mark or unmark a recipe as a favorite. Sending it twice causes no error. A non-existent recipe returns 404.
**Done when:** the favorites table (from D) is filled correctly.

### A-14 GET /users/me/favorites
Paginated, in the same recipe format as C's list.
**Done when:** B can use the response directly with C's RecipeCard.

### A-15 isFavorited in recipe responses (with C)
Recipe responses include `isFavorited: true/false` for the logged-in user.
**Done when:** the heart button shows the right state.

## Phase 4 – Finish

### A-16 Tests
Supertest tests for register, login, middleware (401) and favorites.
**Done when:** they run green in GitHub Actions.

### A-17 Swagger docs
All endpoints, including C's, documented at `/api/docs`.
**Done when:** the frontend team can look up any endpoint there.

### A-18 Security basics
Add helmet, restrict CORS to the frontend URL only, and keep no secrets in the code.
**Done when:** requests from other origins are blocked.

---

# Person B – Frontend: layout / auth / profile / dashboard

## Phase 0 – Foundation (week 1, others depend on this)

### B-01 Routing
React Router with `/`, `/login`, `/register`, `/recipes/:id`, `/recipes/new`, `/recipes/:id/edit`, `/users/:id`, `/dashboard`, `/settings/profile` and a 404 page.
**Done when:** every route shows at least a placeholder page.

### B-02 Base layout
Navbar (logo, links, login/register buttons or user menu), footer and content container.
**Done when:** every page uses the same layout.

### B-03 Base components
Button (primary/secondary/danger, loading state), Input and Textarea (with label and error text), Select, Card, Modal (confirm dialog), Spinner and EmptyState.
**Done when:** C can use them, and there is one demo page that shows all of them.

### B-04 Styles
Colors, fonts and spacing as CSS variables or Tailwind config.
**Done when:** there are no hardcoded colors in components.

### B-05 API client
Axios instance with the base URL from `.env`. It attaches the token automatically, and on a 401 it tries one refresh, then logs the user out.
**Done when:** C and B only use this client, never plain `fetch`.

## Phase 1 – Auth (use mock data until A is ready)

### B-06 Auth context
Holds `user`, `login()`, `logout()`, `register()` and `loading`. Calls `/auth/me` on app start. Keeps the access token in memory only, not in localStorage.
**Done when:** a page reload keeps you logged in.

### B-07 Login page
Email and password, client-side validation, and server errors shown. After login, redirect back to the page you came from.
**Done when:** a wrong password shows a clear message.

### B-08 Register page
Username, email, password and password confirmation. Shows "email already taken" on a 409. Logs the user in automatically after success.
**Done when:** all validation errors show up under the right field.

### B-09 Protected routes
`<ProtectedRoute>` redirects to `/login?redirect=...`.
**Done when:** `/dashboard` and `/recipes/new` can't be opened without a login.

### B-10 User menu + logout
Avatar and name in the navbar, with a dropdown for profile, dashboard and logout.
**Done when:** logout clears the state and redirects to the home page.

## Phase 2 – Profile

### B-11 Public profile page
Avatar, username, bio, join date and a grid of the user's recipes (using C's RecipeCard).
**Done when:** a non-existent user shows a "not found" message.

### B-12 Edit profile page
Form for username and bio, plus avatar upload with a preview.
**Done when:** the changes show up in the navbar immediately.

## Phase 3 – Dashboard

### B-13 Dashboard layout
Tabs for "My recipes" and "Favorites", plus a "New recipe" button.
**Done when:** the selected tab shows in the URL (`?tab=favorites`).

### B-14 My recipes tab
RecipeCards with edit and delete buttons. Delete uses C's API and the confirm modal.
**Done when:** a deleted recipe disappears from the list without a reload.

### B-15 Favorite button + favorites tab
A heart button component that updates right away and rolls back on an error. C uses it on the detail page.
**Done when:** favoriting on the detail page shows up in the dashboard.

### B-16 (Optional) Stats
Number of recipes and favorites received.

## Phase 4 – Finish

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

# Person C – Recipes (full-stack)

Order: first **show** recipes, then **create**, then **edit/delete**, finally **search** and polish.

## Phase 0 – Prep (week 1, with the team)

### C-01 Define recipe data model
Agree with D on the fields for `recipes`, `ingredients`, `steps` and `categories`.
**Done when:** the schema is in Prisma and D has run the migration.

### C-02 Define recipe API contract
Write the recipe endpoints and the JSON format into `API.md`, for example:

```json
{
  "id": 1,
  "title": "Spaghetti Carbonara",
  "description": "...",
  "imageUrl": "/uploads/abc.jpg",
  "prepTime": 25,
  "servings": 2,
  "category": { "id": 3, "name": "Pasta" },
  "author": { "id": 7, "username": "lena" },
  "ingredients": [{ "name": "Eggs", "amount": "3", "unit": "pcs" }],
  "steps": [{ "order": 1, "text": "Boil the pasta..." }],
  "createdAt": "2026-10-16T09:00:00Z"
}
```

**Done when:** the team has agreed on the format and B knows what the dashboard gets.

### C-03 Mock data
Create a `mockRecipes.json` with 5–10 recipes in exactly this format.
**Done when:** the frontend can work without a backend.

> Depends on: D (tables), A (auth middleware), B (layout, base components, API client)

## Phase 1 – Show recipes

### C-04 GET /recipes
List of recipes with simple pagination (`?page=1&limit=12`). Return `items`, `total` and `page`.
**Done when:** the endpoint returns the seed recipes and a page 2 works.

### C-05 GET /recipes/:id
One recipe including ingredients, steps, category and author.
**Done when:** a non-existent ID returns 404 instead of crashing.

### C-06 GET /categories
List of all categories (for filters and the form later).
**Done when:** it returns the categories from the seed data.

### C-07 Recipe card component
Shows image, title, prep time, category and author, and links to the detail page. Uses a placeholder image if there is none.
**Done when:** the card looks good with long titles and without an image.

### C-08 Recipe list page
Grid of recipe cards on the home page, first with mock data, then with `GET /recipes`.
**Done when:** real recipes from the DB are shown and loading and error states are visible.

### C-09 Recipe detail page
Large image, title, info (time, servings, category), ingredient list, numbered steps and author with a link to the profile.
**Done when:** opening `/recipes/1` directly in the browser works, and a non-existent ID shows a "not found" message.

## Phase 2 – Create recipes

### C-10 POST /recipes
Logged-in users only (auth middleware). Validate with zod: title required, at least 1 ingredient and 1 step, prep time and servings positive. Save the recipe, ingredients and steps in one transaction.
**Done when:** without a login it returns 401, with invalid data 400 plus clear error messages, and with valid data 201 plus the new recipe.

### C-11 Create recipe form (basic fields)
Page `/recipes/new`: title, description, category (dropdown from C-06), prep time and servings. Logged-in users only.
**Done when:** the form shows validation errors under the fields and redirects to the new recipe after saving.

### C-12 Dynamic ingredients
Rows with name, amount and unit. "Add ingredient" and remove buttons.
**Done when:** you can add or remove any number of rows and empty rows are not sent.

### C-13 Dynamic steps
Text fields for steps with automatic numbering. Add, remove and move up/down.
**Done when:** the order is saved correctly and shows correctly on the detail page.

## Phase 3 – Images

### C-14 Recipe image upload (backend)
Upload endpoint with multer. Allow only jpg, png and webp, max 5 MB, and store files under a random name. Return the image URL.
**Done when:** wrong file types and files that are too big are rejected.

### C-15 Image upload in the form (frontend)
File picker with a preview and a remove button. Upload first, then save the recipe with the image URL.
**Done when:** the image shows up on the card and the detail page.

> Later: when D switches to S3, only the storage location in C-14 changes.

## Phase 4 – Edit & delete

### C-16 PUT /recipes/:id
Only the author may edit (otherwise 403). Ingredients and steps are replaced completely.
**Done when:** another user gets 403 and the author can change everything.

### C-17 DELETE /recipes/:id
Only the author. Ingredients, steps and favorites are deleted along with the recipe (cascade).
**Done when:** the recipe is gone and no orphaned rows are left in the DB.

### C-18 Edit recipe page
`/recipes/:id/edit` reuses the form from C-11 to C-15, filled with the existing data.
**Done when:** the edit button only shows for the author, and changes appear immediately after saving.

### C-19 Delete with confirmation
Delete button on the detail page with a confirmation dialog (modal from B), then redirect to the home page.
**Done when:** nothing gets deleted by accident.

## Phase 5 – Search & filters

### C-20 Search and filters (backend)
Extend `GET /recipes`: `?search=` (title, case-insensitive), `?category=`, `?maxTime=` and `?author=`, plus sorting by newest.
**Done when:** the filters can be combined and pagination still works.

### C-21 Search bar and filters (frontend)
Search field (with a short delay before it searches) and filters for category and max time. The filters show up in the URL (`?search=pasta&category=3`).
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
Consistent loading and error states, a cleaned-up console, and a quick check with B that the "My recipes" dashboard uses the same recipe card.

---

# Person D – DB / DevOps

## Phase 0 – Database (week 1, everyone waits on this)

### D-01 Postgres in Docker
`docker-compose.yml` with Postgres and a volume, plus a `.env.example`.
**Done when:** everyone can start the DB with `docker compose up db`.

### D-02 Prisma setup
Prisma in the backend, with npm scripts for `migrate`, `studio` and `seed`.
**Done when:** `npx prisma studio` shows the DB.

### D-03 Schema
Tables `users`, `recipes`, `ingredients`, `steps`, `categories` and `favorites`, plus a refresh tokens table if A needs one. Add relations, `onDelete: Cascade`, a unique constraint on `(userId, recipeId)` in favorites, and `createdAt`/`updatedAt`.
**Done when:** the migration runs and an ER diagram is in the README.

### D-04 Indexes
On `recipes.title`, `categoryId`, `authorId` and `createdAt`.
**Done when:** C's search and filters use these fields.

### D-05 Seed data
3 test users (passwords documented in the README), 6–8 categories, 15–20 recipes with ingredients and steps, and a few favorites.
**Done when:** `npm run seed` resets the DB and fills it again.

### D-06 README: local setup
Step by step from `git clone` to a running app.
**Done when:** someone new can get the app running with only the README.

## Phase 1 – Docker

### D-07 Backend Dockerfile
`node:20-alpine`, `npm ci --omit=dev`, `prisma generate`, migrations on start, running as a non-root user.
**Done when:** the image builds and connects to the DB.

### D-08 Frontend Dockerfile
Multi-stage build: build the app, then serve it with nginx, including a SPA fallback so reloading `/recipes/5` works.
**Done when:** every route works after a reload.

### D-09 Full docker-compose
DB, backend and frontend with healthchecks. The backend starts only once the DB is ready.
**Done when:** `docker compose up` starts the whole app.

### D-10 .dockerignore
Exclude `node_modules`, `.env` and `.git`.
**Done when:** the images stay small.

## Phase 2 – CI

### D-11 GitHub Actions
Add the workflows, adjust the script names, and get all checks green.
**Done when:** every PR is checked automatically.

### D-12 Branch protection + CODEOWNERS
Put the real GitHub names in, and require 1 review plus a green CI.
**Done when:** you can't push directly to `main`.

### D-13 Help A
Once Phase 0 to 2 are done, take over a task from A (e.g. A-13 to A-15 favorites).

## Phase 3 – AWS

### D-14 Architecture
Recommended for a student project: one EC2 instance with Docker Compose, RDS for Postgres and S3 for images. Draw a simple diagram.
**Done when:** the team has agreed on it.

### D-15 AWS account setup
IAM users for the team, no root account usage, MFA, and **set a budget alarm** (e.g. €10).
**Done when:** you get an email before costs get out of hand.

### D-16 RDS
Postgres on a free-tier instance, not publicly reachable, with access only from the EC2 instance.
**Done when:** the backend on EC2 can connect.

### D-17 S3 for images (with A + C)
Create the bucket and switch the upload code to S3.
**Done when:** new images land in S3 and display correctly.

### D-18 EC2 deployment
Install Docker on EC2 and use a `docker-compose.prod.yml` that pulls the images from ECR.
**Done when:** the app runs on the public IP.

### D-19 Deploy workflow
On a push to `main`: build the images, push them to ECR, and update EC2. Keep the secrets in GitHub Secrets.
**Done when:** a merge to `main` goes live automatically.

### D-20 Domain + HTTPS
Domain via Route 53 or another provider, and HTTPS via Caddy/nginx with Let's Encrypt.
**Done when:** the site runs over `https://`.

### D-21 Logs + monitoring
Send the container logs to CloudWatch.
**Done when:** you can see backend errors in CloudWatch.

---

# End (everyone)

- [ ] Test each other's features (everyone tests something they didn't build)
- [ ] Bugfixes
- [ ] Final README
- [ ] Demo / presentation
