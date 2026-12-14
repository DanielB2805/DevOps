# API – mise Recipe App

Oct 16, 2026

REST API for the mise recipe app. The endpoints and fields are derived from [database-schema.md](database-schema.md) and the tasks in [ROADMAP.md](ROADMAP.md). If anything here needs to change, tell the team first (see the roadmap rules).

## Conventions

| Topic         | Rule                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Base URL      | `/api`, e.g. `http://localhost:3000/api/recipes`                                                                               |
| Format        | JSON in both directions, `Content-Type: application/json` (except uploads: `multipart/form-data`)                              |
| Field names   | `camelCase` in JSON, `snake_case` in the database (`prep_minutes` → `prepMinutes`)                                             |
| IDs           | `users` and `recipes` use `uuid` (string), all other tables use `serial` (number)                                              |
| Dates         | ISO 8601 in UTC, e.g. `"2026-10-16T09:00:00Z"`                                                                                 |
| Numbers       | `numeric` columns (`quantity`) are sent as JSON numbers, not strings. Note: `pg` returns `numeric` as a string, so convert it. |
| Auth          | `Authorization: Bearer <accessToken>` on every endpoint marked 🔒                                                              |
| Optional auth | Endpoints marked 👤 work without a token, but return extra fields (`isLiked`, `isFollowing`) when one is sent                  |

### Pagination

List endpoints take `?page=1&limit=12` (default `page=1`, `limit=12`, max `limit=50`) and return:

```json
{
  "items": [],
  "total": 42,
  "page": 1,
  "limit": 12
}
```

### Errors

All errors use one format (A-02):

```json
{
  "error": {
    "message": "Validation failed",
    "details": [{ "field": "title", "message": "Title is required" }]
  }
}
```

`details` is only present for validation errors (400). Stack traces are never sent in production.

| Status                      | When                                                                      |
| --------------------------- | ------------------------------------------------------------------------- |
| `200 OK`                    | Successful read or update                                                 |
| `201 Created`               | Something was created, the body contains it                               |
| `204 No Content`            | Successful delete, like/unlike, follow/unfollow (no body)                 |
| `400 Bad Request`           | Validation failed (zod); also uploads without a file or of the wrong type |
| `401 Unauthorized`          | Token missing, invalid or expired; wrong login                            |
| `403 Forbidden`             | Logged in, but not allowed (e.g. editing someone else's recipe)           |
| `404 Not Found`             | Resource or route does not exist; also for private recipes of other users |
| `409 Conflict`              | Email already registered                                                  |
| `413 Payload Too Large`     | Upload is too big                                                         |
| `429 Too Many Requests`     | Rate limit hit (see [Rate limits](#rate-limits))                          |
| `500 Internal Server Error` | Unexpected error                                                          |

### Rate limits

| What                                                    | Limit             | Counted per |
| ------------------------------------------------------- | ----------------- | ----------- |
| Every `/api` request (except `GET /health`)             | 200 per minute    | IP          |
| `POST /auth/login` (only failed logins count)           | 5 per 15 min      | IP          |
| `POST /auth/register`, `POST /auth/forgot-password`     | 5 per 15 min each | IP          |
| Image uploads (recipe image, avatar and cover together) | 30 per hour       | User        |
| `POST /recipes`                                         | 30 per hour       | User        |

The `RateLimit-*` response headers show the remaining requests.

---

## Shared objects

These objects are reused in many responses. Endpoints below refer to them by name.

### UserSummary

Small user object for cards, comments and lists.

```json
{
  "id": "6f1c2a9e-3b7d-4c1a-9f2e-8a5b4c3d2e1f",
  "firstName": "Lena",
  "lastName": "Hofer",
  "avatarUrl": "/uploads/avatars/a1b2c3.webp"
}
```

### UserProfile

Public profile (`GET /users/:id`). **Never contains the email.** Counters are calculated with `COUNT(*)`, not stored.

```json
{
  "id": "6f1c2a9e-3b7d-4c1a-9f2e-8a5b4c3d2e1f",
  "firstName": "Lena",
  "lastName": "Hofer",
  "bio": "Home cook, noodle enthusiast.",
  "avatarUrl": "/uploads/avatars/a1b2c3.webp",
  "coverUrl": "/uploads/covers/d4e5f6.webp",
  "createdAt": "2026-09-01T12:00:00Z",
  "stats": {
    "recipes": 12,
    "followers": 340,
    "following": 85,
    "likesReceived": 1204
  },
  "badges": [
    {
      "id": 1,
      "name": "Early member",
      "icon": "sparkles",
      "description": "Joined in the first month",
      "awardedAt": "2026-09-01T12:00:00Z"
    }
  ],
  "isFollowing": false
}
```

`isFollowing` is only included when a token is sent.

### CurrentUser

The logged-in user (`GET /auth/me`, login, register). Same as `UserProfile` plus private fields.

```json
{
  "id": "6f1c2a9e-3b7d-4c1a-9f2e-8a5b4c3d2e1f",
  "firstName": "Lena",
  "lastName": "Hofer",
  "email": "lena@example.com",
  "bio": "Home cook, noodle enthusiast.",
  "avatarUrl": "/uploads/avatars/a1b2c3.webp",
  "coverUrl": null,
  "dietPreferences": [{ "id": 5, "name": "Vegetarian", "slug": "vegetarian", "type": "diet" }],
  "createdAt": "2026-09-01T12:00:00Z",
  "updatedAt": "2026-10-10T08:30:00Z"
}
```

### Category

```json
{ "id": 3, "name": "Dinner", "slug": "dinner", "type": "meal" }
```

`type` is `"meal"`, `"diet"` or `"dish"`.

### RecipeCard

Short recipe object for lists, discovery, profile tabs, liked recipes and collections. B and C both use this for the RecipeCard component.

```json
{
  "id": "0b8e7d6c-5a4f-4e3d-9c2b-1a0f9e8d7c6b",
  "title": "Spicy Garlic Udon",
  "description": "Chewy noodles in a quick chili-garlic sauce.",
  "coverUrl": "/uploads/recipes/9f8e7d.webp",
  "prepMinutes": 10,
  "cookMinutes": 15,
  "totalMinutes": 25,
  "servings": 2,
  "difficulty": "easy",
  "visibility": "public",
  "categories": [
    { "id": 3, "name": "Dinner", "slug": "dinner", "type": "meal" },
    { "id": 9, "name": "Noodles", "slug": "noodles", "type": "dish" }
  ],
  "author": {
    "id": "6f1c2a9e-3b7d-4c1a-9f2e-8a5b4c3d2e1f",
    "firstName": "Lena",
    "lastName": "Hofer",
    "avatarUrl": "/uploads/avatars/a1b2c3.webp"
  },
  "stats": { "likes": 128, "comments": 14 },
  "isLiked": true,
  "publishedAt": "2026-10-15T18:00:00Z",
  "updatedAt": "2026-10-15T18:00:00Z"
}
```

- `totalMinutes` = `prepMinutes + cookMinutes`, calculated by the backend.
- `publishedAt: null` means the recipe is a draft (only visible to the author).
- `isLiked` is only included when a token is sent. A like also counts as saving the recipe (see `GET /users/me/liked`).

### RecipeDetail

Full recipe (`GET /recipes/:id`). Everything from `RecipeCard`, plus:

```json
{
  "...": "all RecipeCard fields",
  "cookNote": "Add the chili oil at the very end so it stays bright.",
  "allowComments": true,
  "ingredientSections": [
    {
      "id": 4,
      "title": null,
      "position": 0,
      "ingredients": [
        {
          "id": 21,
          "position": 0,
          "quantity": 400,
          "unit": "g",
          "name": "thick udon noodles",
          "note": null
        }
      ]
    },
    {
      "id": 5,
      "title": "For the sauce",
      "position": 1,
      "ingredients": [
        {
          "id": 22,
          "position": 0,
          "quantity": 2,
          "unit": "tbsp",
          "name": "soy sauce",
          "note": null
        },
        {
          "id": 23,
          "position": 1,
          "quantity": 3,
          "unit": null,
          "name": "garlic cloves",
          "note": "finely sliced"
        },
        {
          "id": 24,
          "position": 2,
          "quantity": null,
          "unit": null,
          "name": "spring onions",
          "note": "to serve"
        }
      ]
    }
  ],
  "steps": [
    {
      "id": 31,
      "position": 1,
      "title": "Cook the noodles",
      "description": "Boil the udon for 3 minutes, then drain."
    },
    {
      "id": 32,
      "position": 2,
      "title": "Build the sauce",
      "description": "Fry the garlic in oil until golden ..."
    }
  ],
  "createdAt": "2026-10-14T10:00:00Z"
}
```

- Ingredients without a section (`section_id = NULL`) are returned in a section with `"id": null, "title": null` at the start, so the frontend only has to handle one shape.
- `quantity` and `unit` are separate so the frontend can scale to 2× / 3× (`quantity * factor`).

### Comment

```json
{
  "id": 77,
  "recipeId": "0b8e7d6c-5a4f-4e3d-9c2b-1a0f9e8d7c6b",
  "parentId": null,
  "body": "Made this tonight, so good!",
  "author": { "id": "…", "firstName": "Max", "lastName": "Berger", "avatarUrl": null },
  "likes": 3,
  "isLiked": false,
  "createdAt": "2026-10-16T07:00:00Z",
  "updatedAt": "2026-10-16T07:00:00Z",
  "replies": []
}
```

`replies` contains `Comment` objects with `parentId` set (only one level deep, replies don't have their own `replies`).

### Collection

```json
{
  "id": 8,
  "name": "Weeknight dinners",
  "description": "Under 30 minutes",
  "isPublic": true,
  "owner": { "id": "…", "firstName": "Lena", "lastName": "Hofer", "avatarUrl": null },
  "recipeCount": 6,
  "previewCovers": ["/uploads/recipes/9f8e7d.webp", "/uploads/recipes/1a2b3c.webp"],
  "createdAt": "2026-10-01T09:00:00Z"
}
```

`previewCovers` holds up to 4 cover images of the newest recipes in the collection.

### ShoppingListItem

```json
{
  "id": 101,
  "name": "thick udon noodles",
  "quantity": 800,
  "unit": "g",
  "checked": false,
  "recipe": { "id": "0b8e7d6c-…", "title": "Spicy Garlic Udon" },
  "createdAt": "2026-10-16T08:00:00Z"
}
```

`recipe` is `null` if the item was added manually or the recipe was deleted (`ON DELETE SET NULL`).

---

## Health

### `GET /health`

No auth. Returns `200`:

```json
{ "status": "ok" }
```

---

## Auth

Access token: JWT, valid for 15 minutes, sent in the `Authorization` header. It contains the user's `id` (uuid); there are no usernames. Refresh token: httpOnly cookie `refreshToken`, valid for 7 days, `SameSite=Strict`, stored hashed in the `refresh_tokens` table. The frontend keeps the access token in memory only (B-06).

### `POST /auth/register`

Rate limit: 5 per 15 min per IP.

Request:

```json
{
  "firstName": "Lena",
  "lastName": "Hofer",
  "email": "lena@example.com",
  "password": "at-least-8-chars",
  "dietPreferenceIds": [5, 6]
}
```

| Field                   | Rules                                                                            |
| ----------------------- | -------------------------------------------------------------------------------- |
| `firstName`, `lastName` | Required, 1–100 characters                                                       |
| `email`                 | Required, valid email, max 255, stored in lowercase                              |
| `password`              | Required, min 8 characters, stored as bcrypt hash                                |
| `dietPreferenceIds`     | Optional, IDs of categories with `type = 'diet'` (the chips on the sign-up page) |

Response `201` (sets the `refreshToken` cookie, logs the user in directly):

```json
{
  "accessToken": "eyJhbGciOi...",
  "user": { "...": "CurrentUser" }
}
```

Errors: `400` validation, `409` email already registered, `429` rate limit.

### `POST /auth/login`

Rate limit: 5 per 15 min per IP.

Request:

```json
{ "email": "lena@example.com", "password": "at-least-8-chars" }
```

Response `200` (sets the `refreshToken` cookie):

```json
{
  "accessToken": "eyJhbGciOi...",
  "user": { "...": "CurrentUser" }
}
```

Errors: `401` with the same message for a wrong email and a wrong password (`"Invalid email or password"`), `429` rate limit.

### `POST /auth/refresh`

No body. Reads the `refreshToken` cookie and checks it against `refresh_tokens` (not expired, `revoked_at` is `NULL`). Response `200`:

```json
{ "accessToken": "eyJhbGciOi..." }
```

Errors: `401` if the cookie is missing, expired or was invalidated by logout.

### `POST /auth/logout`

🔒 No body. Deletes the cookie and sets `revoked_at` on the refresh token, so it can't be used again. Response `204`.

### `GET /auth/me`

🔒 Response `200`: `CurrentUser`. Error: `401`.

### `POST /auth/forgot-password`

Rate limit: 5 per 15 min per IP. Request:

```json
{ "email": "lena@example.com" }
```

Response `202`, **always the same, even if the email doesn't exist** (so nobody can find out which emails are registered):

```json
{ "message": "If this email is registered, a reset link has been sent." }
```

Creates a row in `password_resets` (token stored hashed, valid for 1 hour).

### `POST /auth/reset-password`

Request:

```json
{ "token": "token-from-the-email-link", "password": "new-password" }
```

Response `204`. Sets `used_at`, so the link only works once.

Errors: `400` token invalid, expired or already used, or password too short.

---

## Users

### `GET /users/:id`

👤 Response `200`: `UserProfile`. Error: `404`.

### `PUT /users/me`

🔒 Edit your own profile. All fields are optional, only sent fields are changed.

```json
{
  "firstName": "Lena",
  "lastName": "Hofer",
  "bio": "Home cook, noodle enthusiast."
}
```

Response `200`: `CurrentUser`. Errors: `400`, `401`.

### `PUT /users/me/diet-preferences`

🔒 Replaces the diet preferences completely.

```json
{ "categoryIds": [5, 6] }
```

Response `200`: `{ "dietPreferences": [Category] }`. Error `400` if an ID is not a `diet` category.

### `POST /users/me/avatar` / `POST /users/me/cover`

🔒 `multipart/form-data` with field `image`. Only jpg, png and webp, max 2 MB (avatar) / 5 MB (cover).

Response `200`:

```json
{ "avatarUrl": "/uploads/avatars/a1b2c3.webp" }
```

(or `coverUrl` for the cover). Errors: `400` (no file or not a jpg/png/webp image), `413`, `429` (upload limit, see [Rate limits](#rate-limits)).

### `DELETE /users/me/avatar` / `DELETE /users/me/cover`

🔒 Removes the image. Response `204`.

### `GET /users/:id/recipes`

👤 Paginated `RecipeCard` list, newest first. Profile tab "My recipes".

| Query    | Notes                                                                                  |
| -------- | -------------------------------------------------------------------------------------- |
| `status` | `published` (default) or `draft`. `draft` only works for your own ID, otherwise `403`. |

Private recipes are only included for your own ID.

### `GET /users/me/liked`

🔒 Paginated `RecipeCard` list of the recipes you liked, newest like first. Dashboard tab "Liked recipes": a like is how users save recipes for later. Recipes that became private or were turned back into drafts are left out.

### `GET /users/:id/followers` / `GET /users/:id/following`

👤 Paginated `UserSummary` list (each item also has `isFollowing` when a token is sent).

### `POST /users/:id/follow`

🔒 Follow a user. Sending it twice is no error. Response `204`.

Errors: `400` when following yourself, `404` user doesn't exist.

### `DELETE /users/:id/follow`

🔒 Unfollow. Also `204` if you weren't following. Error: `404`.

### `GET /users/:id/collections`

👤 Paginated `Collection` list. Other users only see collections with `isPublic: true`.

### `GET /users/me/activity`

🔒 "View activity": newest likes, comments and follows on your recipes and profile. Paginated, built from the `likes`, `comments` and `follows` tables (no own table).

```json
{
  "items": [
    {
      "type": "like",
      "user": { "...": "UserSummary" },
      "recipe": { "id": "0b8e7d6c-…", "title": "Spicy Garlic Udon" },
      "createdAt": "2026-10-16T08:12:00Z"
    },
    {
      "type": "comment",
      "user": { "...": "UserSummary" },
      "recipe": { "id": "0b8e7d6c-…", "title": "Spicy Garlic Udon" },
      "comment": { "id": 77, "body": "Made this tonight, so good!" },
      "createdAt": "2026-10-16T07:00:00Z"
    },
    {
      "type": "follow",
      "user": { "...": "UserSummary" },
      "createdAt": "2026-10-15T20:00:00Z"
    }
  ],
  "total": 3,
  "page": 1,
  "limit": 12
}
```

---

## Categories

### `GET /categories`

No auth. Not paginated (the list is short).

| Query  | Notes                              |
| ------ | ---------------------------------- |
| `type` | Optional, `meal`, `diet` or `dish` |

Response `200`:

```json
{
  "items": [
    { "id": 3, "name": "Dinner", "slug": "dinner", "type": "meal" },
    { "id": 5, "name": "Vegetarian", "slug": "vegetarian", "type": "diet" }
  ]
}
```

---

## Recipes

### `GET /recipes`

👤 Discovery page. Paginated `RecipeCard` list. Only returns published, public recipes.

| Query           | Notes                                                                                                            |
| --------------- | ---------------------------------------------------------------------------------------------------------------- |
| `search`        | Searches the title, case-insensitive                                                                             |
| `category`      | Category slug, several separated by commas: `?category=dinner,vegetarian` (recipe must have **all** of them)     |
| `difficulty`    | `easy`, `medium` or `hard`, several separated by commas: `?difficulty=easy,medium` (recipe has **one** of them)  |
| `maxTime`       | Max `totalMinutes`                                                                                               |
| `author`        | User ID                                                                                                          |
| `sort`          | `newest` (default, by `publishedAt`), `trending` (most likes in the last 7 days), `popular` (most likes overall) |
| `page`, `limit` | See pagination                                                                                                   |

All filters can be combined. Example: `GET /recipes?search=udon&category=dinner&maxTime=30&sort=trending&page=2`.

- An empty value (`?difficulty=`) counts as not set. `search` is trimmed; `%` and `_` are searched as normal characters.
- `difficulty`: case-insensitive; duplicates and empty entries are ignored. An unknown value returns `400`.
- `category`: at most 10 slugs, case-insensitive. An unknown slug returns `400` (`{ field: "category", message: "Unknown category: snacks" }`).
- `maxTime`: compares the same total as `totalMinutes`. Recipes without prep and cook time are left out.
- `author`: must be a user ID (otherwise `400`); an unknown ID returns an empty list.
- `trending` and `popular`: recipes with the same number of likes are ordered like `newest`.
- Invalid values (e.g. `?sort=best`, `?maxTime=abc`) return `400`.

### `GET /recipes/:id`

👤 Response `200`: `RecipeDetail`.

Error `404` if the recipe doesn't exist, **or** if it is a draft or private and you are not the author (so nobody can tell that it exists).

### `POST /recipes`

🔒 Creates a recipe. Recipe, sections, ingredients, steps and categories are saved in one transaction.

Request:

```json
{
  "title": "Spicy Garlic Udon",
  "description": "Chewy noodles in a quick chili-garlic sauce.",
  "coverUrl": "/uploads/recipes/9f8e7d.webp",
  "prepMinutes": 10,
  "cookMinutes": 15,
  "servings": 2,
  "difficulty": "easy",
  "cookNote": "Add the chili oil at the very end.",
  "visibility": "public",
  "allowComments": true,
  "categoryIds": [3, 9],
  "ingredientSections": [
    {
      "title": null,
      "ingredients": [{ "quantity": 400, "unit": "g", "name": "thick udon noodles", "note": null }]
    },
    {
      "title": "For the sauce",
      "ingredients": [
        { "quantity": 2, "unit": "tbsp", "name": "soy sauce" },
        { "quantity": 3, "name": "garlic cloves", "note": "finely sliced" }
      ]
    }
  ],
  "steps": [
    { "title": "Cook the noodles", "description": "Boil the udon for 3 minutes, then drain." },
    { "title": "Build the sauce", "description": "Fry the garlic in oil until golden ..." }
  ],
  "publish": true
}
```

- `position` is **not** sent: the order in the arrays is the order (sections, ingredients and steps). The backend sets `position` from the array index (steps start at 1).
- A section with `"title": null` is stored as ingredients without a section (`section_id = NULL`).
- `"publish": true` sets `publishedAt` to now. `"publish": false` (default) saves a draft.

Validation:

| Field                        | Draft                 | Publish                              |
| ---------------------------- | --------------------- | ------------------------------------ |
| `title`                      | Required, max 150     | Required, max 150                    |
| `coverUrl`                   | Optional              | **Required**                         |
| `ingredientSections`         | Optional, max 20      | At least 1 ingredient in total       |
| `section.ingredients`        | Optional, max 100     | Optional, max 100                    |
| `steps`                      | Optional, max 100     | At least 1 step, max 100             |
| `categoryIds`                | Optional, max 20      | Optional, max 20                     |
| `prepMinutes`, `cookMinutes` | Optional, integer ≥ 0 | Required, integer ≥ 0                |
| `servings`                   | Optional, integer ≥ 1 | Required, integer ≥ 1                |
| `difficulty`                 | Optional              | Required, `easy` / `medium` / `hard` |
| `visibility`                 | Default `public`      | `public` / `private`                 |
| `categoryIds`                | Optional              | At least 1 category of type `meal`   |
| `ingredient.name`            | Required, max 200     | Required, max 200                    |
| `ingredient.unit`            | Optional, max 20      | Optional, max 20                     |
| `ingredient.quantity`        | Optional, number > 0  | Optional, number > 0                 |
| `step.title`                 | Optional, max 150     | Optional, max 150                    |
| `step.description`           | Required, max 2000    | Required, max 2000                   |

`coverUrl` must be a URL returned by [`POST /uploads/recipe-image`](#post-uploadsrecipe-image): `/uploads/...` locally, our own Cloudinary account in production. Images from other sites are rejected, because their server would see the IP of every visitor.

Response `201`: `RecipeDetail`. Errors: `400`, `401`, `429` (more than 30 new recipes per hour).

### `PUT /recipes/:id`

🔒 Only the author (otherwise `403`). Same body as `POST /recipes`. Sections, ingredients, steps and categories are **replaced completely**. Also used by the editor's autosave (with `"publish": false` for drafts).

- `"publish": true` on a draft publishes it.
- `"publish": false` on a published recipe turns it back into a draft.
- Leaving out `publish`, `visibility` or `allowComments` keeps the current value. All other fields are replaced: leaving them out empties them.
- A recipe that is published after the edit must fulfil the publish rules of `POST /recipes`, even if `publish` was left out.
- Editing a published recipe keeps its `publishedAt`.
- `404` for drafts and private recipes of other users (so nobody can tell that they exist), `403` for their public recipes.

Response `200`: `RecipeDetail`. Errors: `400`, `401`, `403`, `404`.

### `DELETE /recipes/:id`

🔒 Only the author. Sections, ingredients, steps, likes and comments are deleted with it (cascade). Shopping list items stay, with `recipe: null`. The cover image file is kept.

`404` for drafts and private recipes of other users and for unknown ids, `403` for public recipes of other users (same as `PUT`).

Response `204`. Errors: `401`, `403`, `404`.

### `POST /recipes/:id/like` / `DELETE /recipes/:id/like`

🔒 Like or unlike. A liked recipe shows up in `GET /users/me/liked`, so this is also the "save" button. Sending it twice is no error. Response `200` with the new state, so the heart button can update right away:

```json
{ "isLiked": true, "likes": 129 }
```

Error: `404`.

---

## Uploads

### `POST /uploads/recipe-image`

🔒 `multipart/form-data` with field `image`. Only jpg, png and webp, max 5 MB. Files are stored under a random name. Upload first, then send the URL as `coverUrl` in `POST`/`PUT /recipes`.

Response `201`:

```json
{ "url": "/uploads/recipes/9f8e7d.webp" }
```

Errors:

- `400`: no file, a different field name, more than one file, or not a jpg/png/webp image. The backend checks the real file content, not just the extension or the sent content type.
- `401`: not logged in.
- `413`: larger than 5 MB.
- `429`: more than 30 uploads per hour (recipe images, avatars and covers together).

Locally the URL is relative (`/uploads/recipes/9f8e7d.webp`, served by the backend). In production the images are stored on Cloudinary (D-16) and the URL is absolute (`https://res.cloudinary.com/...`). The response format stays the same.

---

## Comments

### `GET /recipes/:id/comments`

👤 Paginated list of top-level `Comment` objects (oldest first), each with its `replies`. `total` counts only top-level comments.

Error: `404` recipe not found.

### `POST /recipes/:id/comments`

🔒 Request:

```json
{ "body": "Made this tonight, so good!", "parentId": null }
```

| Field      | Rules                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------- |
| `body`     | Required, 1–2000 characters                                                                         |
| `parentId` | Optional. ID of a top-level comment on the same recipe. Replying to a reply is not allowed (`400`). |

Response `201`: `Comment`. Errors: `400`, `401`, `403` if the recipe has `allowComments: false`, `404`.

### `PUT /comments/:id`

🔒 Only the comment's author. Request: `{ "body": "..." }`. Response `200`: `Comment` (with new `updatedAt`). Errors: `400`, `401`, `403`, `404`.

### `DELETE /comments/:id`

🔒 The comment's author **or** the recipe's author. Replies are deleted with it. Response `204`. Errors: `401`, `403`, `404`.

### `POST /comments/:id/like` / `DELETE /comments/:id/like`

🔒 Response `200`:

```json
{ "isLiked": true, "likes": 4 }
```

---

## Collections

### `GET /collections/:id`

👤 A collection with its recipes. Private collections of other users return `404`.

```json
{
  "...": "all Collection fields",
  "recipes": {
    "items": [{ "...": "RecipeCard" }],
    "total": 6,
    "page": 1,
    "limit": 12
  }
}
```

`recipes` is paginated with `?page=` and `?limit=`.

### `POST /collections`

🔒 Request:

```json
{ "name": "Weeknight dinners", "description": "Under 30 minutes", "isPublic": false }
```

`name` required, max 100. Response `201`: `Collection`.

### `PUT /collections/:id`

🔒 Only the owner. Same fields as `POST`, all optional. Response `200`: `Collection`. Errors: `400`, `403`, `404`.

### `DELETE /collections/:id`

🔒 Only the owner. The recipes themselves are not deleted. Response `204`.

### `POST /collections/:id/recipes`

🔒 Only the owner. Request: `{ "recipeId": "0b8e7d6c-…" }`. Adding the same recipe twice is no error. Response `204`. Errors: `403`, `404`.

### `DELETE /collections/:id/recipes/:recipeId`

🔒 Only the owner. Response `204`.

---

## Shopping list

Each user has one shopping list. All endpoints are 🔒 and only work on your own list.

### `GET /shopping-list`

Not paginated. Unchecked items first, then by `createdAt`.

```json
{
  "items": [{ "...": "ShoppingListItem" }]
}
```

### `POST /shopping-list/items`

Add one item manually:

```json
{ "name": "lemons", "quantity": 2, "unit": null }
```

Response `201`: `ShoppingListItem`.

### `POST /shopping-list/from-recipe`

Adds all ingredients of a recipe. The backend multiplies the quantities and copies name and unit (so the list stays the same if the recipe changes later).

```json
{
  "recipeId": "0b8e7d6c-5a4f-4e3d-9c2b-1a0f9e8d7c6b",
  "servings": 4,
  "ingredientIds": [21, 22, 23]
}
```

| Field           | Notes                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------ |
| `recipeId`      | Required                                                                                               |
| `servings`      | Optional, default = the recipe's `servings`. Factor = `servings / recipe.servings` (2× / 3× in the UI) |
| `ingredientIds` | Optional, only these ingredients. Default = all                                                        |

Response `201`:

```json
{ "items": [{ "...": "ShoppingListItem" }] }
```

Error: `404` recipe not found or not visible to you.

### `PATCH /shopping-list/items/:id`

Change one item, e.g. tick it off. All fields optional:

```json
{ "checked": true }
```

Also accepts `name`, `quantity` and `unit`. Response `200`: `ShoppingListItem`. Error: `404`.

### `DELETE /shopping-list/items/:id`

Response `204`. Error: `404`.

### `DELETE /shopping-list`

Clears the list.

| Query          | Notes                                            |
| -------------- | ------------------------------------------------ |
| `checked=true` | Only delete ticked-off items ("Clear completed") |

Response `204`.

---

## Badges

### `GET /badges`

No auth. All badges that exist:

```json
{
  "items": [
    {
      "id": 1,
      "name": "Early member",
      "icon": "sparkles",
      "description": "Joined in the first month"
    },
    {
      "id": 2,
      "name": "Baking club",
      "icon": "cookie",
      "description": "Published 5 baking recipes"
    }
  ]
}
```

A user's badges come with the profile (`UserProfile.badges`). Badges are awarded by the backend, there is no endpoint to award them.

---

## Endpoint overview

| Method         | Path                                 | Auth   | Roadmap    |
| -------------- | ------------------------------------ | ------ | ---------- |
| GET            | `/health`                            | –      | A-01       |
| POST           | `/auth/register`                     | –      | A-04       |
| POST           | `/auth/login`                        | –      | A-05       |
| POST           | `/auth/refresh`                      | cookie | A-08       |
| POST           | `/auth/logout`                       | 🔒     | A-08       |
| GET            | `/auth/me`                           | 🔒     | A-07       |
| POST           | `/auth/forgot-password`              | –      |            |
| POST           | `/auth/reset-password`               | –      |            |
| GET            | `/users/:id`                         | 👤     | A-10       |
| PUT            | `/users/me`                          | 🔒     | A-11       |
| PUT            | `/users/me/diet-preferences`         | 🔒     |            |
| POST / DELETE  | `/users/me/avatar`                   | 🔒     | A-12       |
| POST / DELETE  | `/users/me/cover`                    | 🔒     |            |
| GET            | `/users/:id/recipes`                 | 👤     | B-14       |
| GET            | `/users/me/liked`                    | 🔒     | A-14       |
| GET            | `/users/me/activity`                 | 🔒     |            |
| GET            | `/users/:id/followers`               | 👤     |            |
| GET            | `/users/:id/following`               | 👤     |            |
| POST / DELETE  | `/users/:id/follow`                  | 🔒     |            |
| GET            | `/users/:id/collections`             | 👤     |            |
| GET            | `/categories`                        | –      | C-06       |
| GET            | `/recipes`                           | 👤     | C-04, C-20 |
| GET            | `/recipes/:id`                       | 👤     | C-05       |
| POST           | `/recipes`                           | 🔒     | C-10       |
| PUT            | `/recipes/:id`                       | 🔒     | C-16       |
| DELETE         | `/recipes/:id`                       | 🔒     | C-17       |
| POST / DELETE  | `/recipes/:id/like`                  | 🔒     | A-13       |
| POST           | `/uploads/recipe-image`              | 🔒     | C-14       |
| GET            | `/recipes/:id/comments`              | 👤     |            |
| POST           | `/recipes/:id/comments`              | 🔒     |            |
| PUT / DELETE   | `/comments/:id`                      | 🔒     |            |
| POST / DELETE  | `/comments/:id/like`                 | 🔒     |            |
| GET            | `/collections/:id`                   | 👤     |            |
| POST           | `/collections`                       | 🔒     |            |
| PUT / DELETE   | `/collections/:id`                   | 🔒     |            |
| POST           | `/collections/:id/recipes`           | 🔒     |            |
| DELETE         | `/collections/:id/recipes/:recipeId` | 🔒     |            |
| GET / DELETE   | `/shopping-list`                     | 🔒     |            |
| POST           | `/shopping-list/items`               | 🔒     |            |
| POST           | `/shopping-list/from-recipe`         | 🔒     |            |
| PATCH / DELETE | `/shopping-list/items/:id`           | 🔒     |            |
| GET            | `/badges`                            | –      |            |
