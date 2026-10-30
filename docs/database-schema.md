# Database Schema – mise Recipe App

Oct 12, 2026

The app needs 19 PostgreSQL tables, derived from the Figma pages Login, Create account, Discovery, Recipe detail, Edit recipe and User profile.

This document defines the **columns**; the **rows** are the individual records later on: each user is one row in `users`, each recipe one row in `recipes`. PK = primary key, FK = foreign key (a reference to another table).

## Users

### users

| Column        | Type           | Notes                                                |
| ------------- | -------------- | ---------------------------------------------------- |
| id            | `uuid`         | PK                                                   |
| first_name    | `varchar(100)` | Required                                             |
| last_name     | `varchar(100)` | Required                                             |
| email         | `varchar(255)` | Required, `UNIQUE`, store in lowercase               |
| password_hash | `varchar(255)` | Never the plain-text password, e.g. bcrypt or argon2 |
| bio           | `text`         | Optional                                             |
| avatar_url    | `text`         | Optional                                             |
| cover_url     | `text`         | Optional, profile cover image                        |
| created_at    | `timestamptz`  | Default `now()`                                      |
| updated_at    | `timestamptz`  | Default `now()`                                      |

### password_resets

For “Forgot password”.

| Column     | Type           | Notes                         |
| ---------- | -------------- | ----------------------------- |
| id         | `serial`       | PK                            |
| user_id    | FK → users.id  | `ON DELETE CASCADE`           |
| token_hash | `varchar(255)` | Store the token hashed        |
| expires_at | `timestamptz`  | e.g. valid for 1 hour         |
| used_at    | `timestamptz`  | `NULL` until the link is used |

### refresh_tokens

For staying logged in (`POST /auth/refresh`) and for logout.

| Column     | Type           | Notes                                                    |
| ---------- | -------------- | -------------------------------------------------------- |
| id         | `serial`       | PK                                                       |
| user_id    | FK → users.id  | `ON DELETE CASCADE`                                      |
| token_hash | `varchar(255)` | Store the token hashed                                   |
| expires_at | `timestamptz`  | 7 days after login                                       |
| revoked_at | `timestamptz`  | `NULL` until logout; a revoked token can't be used again |
| created_at | `timestamptz`  | Default `now()`                                          |

### follows

| Column       | Type          | Notes           |
| ------------ | ------------- | --------------- |
| follower_id  | FK → users.id | Who follows     |
| following_id | FK → users.id | Who is followed |
| created_at   | `timestamptz` |                 |

The PK is `(follower_id, following_id)`, so nobody can follow twice. Add `CHECK (follower_id <> following_id)` so users can't follow themselves.

## Recipes

### recipes

| Column         | Type           | Notes                                       |
| -------------- | -------------- | ------------------------------------------- |
| id             | `uuid`         | PK                                          |
| author_id      | FK → users.id  | Owner                                       |
| title          | `varchar(150)` | Required                                    |
| description    | `text`         | “Short description”                         |
| cover_url      | `text`         | Required to publish, per the design         |
| prep_minutes   | `integer`      | Store as a number, not as the text “10 min” |
| cook_minutes   | `integer`      | Total time = prep + cook, calculated        |
| servings       | `integer`      | Base for 1×/2×/3×                           |
| difficulty     | `varchar(10)`  | `CHECK IN ('easy','medium','hard')`         |
| cook_note      | `text`         | Cook’s note, optional                       |
| visibility     | `varchar(10)`  | `'public'` or `'private'`                   |
| allow_comments | `boolean`      | Default `true`                              |
| published_at   | `timestamptz`  | `NULL` = draft                              |
| created_at     | `timestamptz`  |                                             |
| updated_at     | `timestamptz`  | “Updated yesterday”, autosave               |

### ingredient_sections

For the “Add section” button in the editor, e.g. “For the sauce”.

| Column    | Type            | Notes               |
| --------- | --------------- | ------------------- |
| id        | `serial`        | PK                  |
| recipe_id | FK → recipes.id | `ON DELETE CASCADE` |
| title     | `varchar(100)`  |                     |
| position  | `integer`       | Sort order          |

### ingredients

| Column     | Type                        | Notes                                       |
| ---------- | --------------------------- | ------------------------------------------- |
| id         | `serial`                    | PK                                          |
| recipe_id  | FK → recipes.id             | `ON DELETE CASCADE`                         |
| section_id | FK → ingredient_sections.id | Optional, `NULL` = no section               |
| position   | `integer`                   | Sort order (drag and drop)                  |
| quantity   | `numeric(10,2)`             | e.g. `400`, optional (empty for “to serve”) |
| unit       | `varchar(20)`               | e.g. `g`, `tbsp`, `tsp`                     |
| name       | `varchar(200)`              | “thick udon noodles”                        |
| note       | `varchar(200)`              | Optional, e.g. “finely sliced”              |

Store quantity and unit separately, otherwise scaling to 2× or 3× won’t work.

### steps

| Column      | Type            | Notes                 |
| ----------- | --------------- | --------------------- |
| id          | `serial`        | PK                    |
| recipe_id   | FK → recipes.id | `ON DELETE CASCADE`   |
| position    | `integer`       | Step number 1, 2, 3 … |
| title       | `varchar(150)`  | “Build the sauce”     |
| description | `text`          |                       |

### categories

| Column | Type          | Notes                                                                   |
| ------ | ------------- | ----------------------------------------------------------------------- |
| id     | `serial`      | PK                                                                      |
| name   | `varchar(50)` | “Dinner”, “Vegetarian”                                                  |
| slug   | `varchar(50)` | `UNIQUE`, for URLs/filters: `dinner`, `vegetarian`                      |
| type   | `varchar(20)` | `'meal'`, `'diet'`, possibly `'dish'` (for “Noodles” in the breadcrumb) |

### recipe_categories

Join table: a recipe has several categories.

| Column      | Type               | Notes                        |
| ----------- | ------------------ | ---------------------------- |
| recipe_id   | FK → recipes.id    | PK together with category_id |
| category_id | FK → categories.id |                              |

### user_diet_preferences

The chips on the sign-up page.

| Column      | Type               | Notes                                |
| ----------- | ------------------ | ------------------------------------ |
| user_id     | FK → users.id      | PK together with category_id         |
| category_id | FK → categories.id | Only categories with `type = 'diet'` |

## Interactions

### likes

A like also counts as saving the recipe: the user finds all liked recipes again on their own page. There is no separate `saves` table.

| Column     | Type            | Notes                                       |
| ---------- | --------------- | ------------------------------------------- |
| user_id    | FK → users.id   | PK together with recipe_id, no double likes |
| recipe_id  | FK → recipes.id | `ON DELETE CASCADE`                         |
| created_at | `timestamptz`   | For “trending in the last 7 days”           |

### comments

| Column     | Type             | Notes                                         |
| ---------- | ---------------- | --------------------------------------------- |
| id         | `serial`         | PK                                            |
| recipe_id  | FK → recipes.id  | `ON DELETE CASCADE`                           |
| author_id  | FK → users.id    |                                               |
| parent_id  | FK → comments.id | `NULL` = top-level comment, otherwise a reply |
| body       | `text`           | Required                                      |
| created_at | `timestamptz`    | “2 hours ago”                                 |
| updated_at | `timestamptz`    | After “Edit”                                  |

### comment_likes

| Column     | Type             | Notes                       |
| ---------- | ---------------- | --------------------------- |
| user_id    | FK → users.id    | PK together with comment_id |
| comment_id | FK → comments.id | `ON DELETE CASCADE`         |
| created_at | `timestamptz`    |                             |

## Collections and shopping list

### collections

| Column      | Type           | Notes           |
| ----------- | -------------- | --------------- |
| id          | `serial`       | PK              |
| owner_id    | FK → users.id  |                 |
| name        | `varchar(100)` |                 |
| description | `text`         | Optional        |
| is_public   | `boolean`      | Default `false` |
| created_at  | `timestamptz`  |                 |

### collection_recipes

| Column        | Type                | Notes                      |
| ------------- | ------------------- | -------------------------- |
| collection_id | FK → collections.id | PK together with recipe_id |
| recipe_id     | FK → recipes.id     |                            |
| added_at      | `timestamptz`       |                            |

### shopping_list_items

| Column     | Type            | Notes                                                          |
| ---------- | --------------- | -------------------------------------------------------------- |
| id         | `serial`        | PK                                                             |
| user_id    | FK → users.id   |                                                                |
| recipe_id  | FK → recipes.id | Optional, where the ingredient came from; `ON DELETE SET NULL` |
| name       | `varchar(200)`  | Copy of the name, stays even if the recipe changes             |
| quantity   | `numeric(10,2)` | Already multiplied by 2×/3×                                    |
| unit       | `varchar(20)`   |                                                                |
| checked    | `boolean`       | Ticked off yes/no                                              |
| created_at | `timestamptz`   |                                                                |

## Badges

### badges

| Column      | Type          | Notes                         |
| ----------- | ------------- | ----------------------------- |
| id          | `serial`      | PK                            |
| name        | `varchar(50)` | “Early member”, “Baking club” |
| icon        | `varchar(50)` | “sparkles”, “cookie”          |
| description | `text`        |                               |

### user_badges

| Column     | Type           | Notes                     |
| ---------- | -------------- | ------------------------- |
| user_id    | FK → users.id  | PK together with badge_id |
| badge_id   | FK → badges.id |                           |
| awarded_at | `timestamptz`  |                           |

## What not to store as a column

Counters on the profile and cards (recipes, followers, following, likes, number of comments) are calculated with `COUNT(*)` from `recipes`, `follows`, `likes` and `comments`. Stored as separate columns, they quickly drift out of sync; only add counter columns if queries get too slow.

“View activity” can start out as the newest rows from `likes`, `comments` and `follows`. A dedicated table isn’t needed for now.

## Indexes

Add seven indexes after creating the tables, so list queries stay fast as data grows.

An index works like the index at the back of a book. Without one, a query such as “all ingredients of recipe 42” makes PostgreSQL read every row of `ingredients` (a _sequential scan_). With an index it jumps straight to the matching rows. With 50 recipes you won’t notice; with 100,000 ingredient rows the recipe page gets noticeably slower.

PostgreSQL automatically creates an index for every primary key and `UNIQUE` column, but **not** for foreign keys. A composite PK such as `likes (user_id, recipe_id)` only helps queries that start with `user_id`, not “all likes of recipe 42”.

| Index                            | Query it speeds up                                    |
| -------------------------------- | ----------------------------------------------------- |
| `recipes(author_id)`             | Profile tab “My recipes”: `WHERE author_id = …`       |
| `recipes(published_at)`          | Discovery, newest first: `ORDER BY published_at DESC` |
| `ingredients(recipe_id)`         | Ingredients on the recipe detail page                 |
| `steps(recipe_id)`               | Method steps on the recipe detail page                |
| `comments(recipe_id)`            | Comments on the recipe detail page                    |
| `likes(recipe_id, created_at)`   | Like count and “trending in the last 7 days”          |
| `recipe_categories(category_id)` | Discovery category filter: “all recipes in Dinner”    |

There is no index on `recipes.title`: the title search uses `ILIKE '%…%'`, and a normal index can't help with a leading `%`.

### How to create them

One SQL statement per index, run after the `CREATE TABLE` statements:

```sql
CREATE INDEX idx_recipes_author_id     ON recipes (author_id);
CREATE INDEX idx_recipes_published_at  ON recipes (published_at);
CREATE INDEX idx_ingredients_recipe_id ON ingredients (recipe_id);
CREATE INDEX idx_steps_recipe_id       ON steps (recipe_id);
CREATE INDEX idx_comments_recipe_id    ON comments (recipe_id);
CREATE INDEX idx_likes_recipe_created  ON likes (recipe_id, created_at);
CREATE INDEX idx_recipe_categories_category_id ON recipe_categories (category_id);
```

Where they go depends on how you set up the database:

- **SQL file with Docker:** put all `CREATE TABLE` statements in a file such as `db/init.sql` and add the `CREATE INDEX` lines at the end. Mount that folder to `/docker-entrypoint-initdb.d` in `docker-compose.yml`. PostgreSQL runs the file automatically on first start, but only while the volume is still empty (like the `POSTGRES_*` variables).
- **Migration tool or ORM** (e.g. Prisma, Knex, Drizzle, Alembic): add the indexes to a migration or the schema, e.g. `@@index([recipeId])` on the Prisma model.

### How to check them

Put `EXPLAIN` in front of a query, e.g. `EXPLAIN SELECT * FROM ingredients WHERE recipe_id = 42;`. “Index Scan” means the index is used; “Seq Scan” means it reads the whole table.
