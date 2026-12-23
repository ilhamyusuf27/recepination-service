<div align="center">

<img src="https://res.cloudinary.com/dbi5h4hdg/image/upload/v1661404167/porto/Recipenation/logo_qrorgc.svg" alt="Recipenation logo" width="140">

# Recipenation API

**A REST API for sharing recipes: post your own, then like, save and comment on others.**

![Node.js](https://img.shields.io/badge/Node.js-24.3+-5FA04E?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Vitest](https://img.shields.io/badge/Tested_with-Vitest-6E9F18?logo=vitest&logoColor=white)

[Quick start](#quick-start) · [API](#api) · [Configuration](#configuration) · [What I improved](#what-i-improved) · Frontends: [React](https://github.com/ilhamyusuf27/React-FrontEnd-Recipenation) and [Next.js](https://github.com/ilhamyusuf27/recipenation-next-js)

</div>

## Features

- **Accounts:** email verification, password reset, confirmed email changes, profile photos and account deletion
- **Sessions:** 30-minute access tokens with single-use refresh tokens that can be revoked
- **Recipes:** create, edit and delete, with categories and image uploads to Cloudinary
- **Search:** by title, ingredients and category, in pages
- **Community:** likes, saves and comments
- **Permissions:** only the owner or an admin can change a recipe or comment
- **Safety:** validated input, rate-limited logins, registrations and emails, and logs without tokens

## Tech stack

| Area | Tools |
|---|---|
| Runtime | Node.js, running TypeScript directly without a build step |
| API | Express 5, Zod, Helmet, Multer |
| Data | PostgreSQL with plain SQL (`pg`), `node-pg-migrate` |
| Accounts | JSON Web Tokens, bcrypt, Nodemailer |
| Quality | Vitest, Supertest, PGlite, ESLint, Pino |

## Quick start

You need [Node.js](https://nodejs.org) 24.3 or newer, and Docker or Podman for the database.

**1. Get the code**

```bash
git clone https://github.com/ilhamyusuf27/recepination-service.git
cd recepination-service
npm install
```

**2. Start PostgreSQL**

```bash
docker run -d --name recipenation-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=recipenation -p 127.0.0.1:5432:5432 postgres:17-alpine
```

**3. Create your settings.** The example file already matches the database above.

```bash
cp .env.example .env
```

**4. Create the tables, add sample data and start the server**

```bash
npm run migrate
npm run seed
npm run dev
```

Open <http://localhost:8000/recipes/popular> to see the sample recipes. You can log in as `ani@example.com`, `budi@example.com` or `admin@example.com`, all with the password `password123`.

> [!NOTE]
> Image uploads need Cloudinary details, and emails need a Gmail app password. Without one, the server prints the link of each email in its log instead.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and restarts it when a file changes |
| `npm start` | Starts the server |
| `npm run migrate` | Creates or updates the tables |
| `npm run migrate:down` | Undoes the latest migration |
| `npm run seed` | Adds sample data to an empty development database |
| `npm test` | Runs the tests on an in-memory Postgres, with no setup needed |
| `npm run typecheck` | Checks the types |
| `npm run lint` | Checks the code style |

## API

Log in, then send the access token with every route marked 🔒:

```http
Authorization: Bearer <token>
```

Errors always contain a `message`. Invalid input also lists the fields:

```json
{
  "message": "Title is required",
  "errors": [{ "field": "title", "message": "Title is required" }]
}
```

<details open>
<summary><b>Accounts and sessions</b></summary>

| Method | Route | Description |
|---|---|---|
| `POST` | `/registration` | Create an account and send the verification email. With `redirect_to` set to an address in `CORS_ORIGIN`, the link returns there |
| `GET` | `/user/verify-email?token=` | Verify the email address |
| `POST` | `/resend-verification` | Send the verification email again. Takes `email` and an optional `redirect_to` |
| `POST` | `/forgot-password` | Email a link to `<redirect_to>/reset-password?token=`. Takes `email` and `redirect_to` |
| `POST` | `/reset-password` | Set a new password with `token`, `password` and `rePassword`. Ends all sessions |
| `POST` | `/login` | Get an access token and a refresh token |
| `GET` | `/refresh-token` | Get new tokens. Send the **refresh** token as the bearer token |
| `POST` | `/logout` | Revoke the **refresh** token sent as the bearer token |

</details>

<details>
<summary><b>Users</b></summary>

| Method | Route | Description |
|---|---|---|
| `GET` | `/users?page=&limit=` | List public profiles |
| `GET` | `/users/me` 🔒 | Get your own profile, with email and phone number |
| `GET` | `/users/:id` | Get one public profile |
| `PATCH` | `/users/update` 🔒 | Update your profile. A new `email` needs `current_password`, and applies once the link sent to it is opened |
| `GET` | `/user/confirm-email?token=` | Confirm a new email address. Returns to `<redirect_to>/email-changed?success=` if that was sent |
| `PATCH` | `/users/password` 🔒 | Change your password with `current_password`, `password` and `rePassword`. Ends all sessions and returns new tokens |
| `PATCH` | `/users/upload` 🔒 | Update your photo (`photo_profil`) |
| `DELETE` | `/users/me` 🔒 | Delete your own account and everything you added. Needs `current_password` |
| `DELETE` | `/users/delete` 🔒 | Delete a user (admins only) |

</details>

<details>
<summary><b>Recipes</b></summary>

| Method | Route | Description |
|---|---|---|
| `GET` | `/recipes?page=&limit=` | List recipes in pages |
| `GET` | `/recipes/all` | List all recipes |
| `GET` | `/recipes/popular` | List recipes, most liked first. Add `?page=&limit=` for one page |
| `GET` | `/recipe/trending` | List recipes, newest first. Add `?page=&limit=` for one page |
| `GET` | `/recipes/search?q=&ingredients=&category=&page=&limit=` | Search, newest first. `q` looks in titles and ingredients, `ingredients=egg,rice` needs all of them. Every filter is optional |
| `GET` | `/recipes/find/:title` | Search by title, without pages |
| `GET` | `/categories` | List the recipe categories |
| `GET` | `/recipes/comments` | List recipes with their comments |
| `GET` | `/recipe/id/:id` | Get one recipe |
| `POST` | `/recipe/recipe-id` | Get one recipe by `recipe_id` in the body |
| `POST` | `/recipe/id` | List a user's recipes by `user_id` in the body. Add `?page=&limit=` for one page |
| `POST` | `/recipes/add` 🔒 | Add a recipe, with an optional image (`recipe_images`) and `category` |
| `PATCH` | `/recipes/edit` 🔒 | Edit a recipe (owner or admin) |
| `DELETE` | `/delete/recipe/:id` 🔒 | Delete a recipe (owner or admin) |

</details>

<details>
<summary><b>Likes and saves</b></summary>

Send `recipe_id` in the body of the `PATCH` routes. They return all recipes, while the `-detail` versions return only the changed one.

| Method | Route | Description |
|---|---|---|
| `PATCH` | `/recipes/like`, `/recipes/like-detail` 🔒 | Like a recipe |
| `PATCH` | `/recipes/un-like`, `/recipes/un-like-detail` 🔒 | Remove your like |
| `GET` | `/recipes/liked/:id` | List the recipes a user liked. Add `?page=&limit=` for one page |
| `PATCH` | `/recipes/save`, `/recipes/save-detail` 🔒 | Save a recipe |
| `PATCH` | `/recipes/un-save`, `/recipes/un-save-detail` 🔒 | Remove a saved recipe |
| `GET` | `/recipes/save/:id` | List the recipes a user saved. Add `?page=&limit=` for one page |

</details>

<details>
<summary><b>Comments</b></summary>

| Method | Route | Description |
|---|---|---|
| `GET` | `/all-comments` | List all comments |
| `GET` | `/get-comment/:id` | List the comments on a recipe |
| `POST` | `/recipe/comments/:id` 🔒 | Comment on a recipe |
| `PATCH` | `/recipe/comment/edit` 🔒 | Edit a comment (author or admin) |
| `DELETE` | `/recipe/comment/delete` 🔒 | Delete a comment (author or admin) |

</details>

## Configuration

Settings are read from `.env` and checked at startup, so the server names anything missing or invalid. [`.env.example`](.env.example) explains each one.

| Setting | Needed for |
|---|---|
| `SECRET_KEY` | Signing tokens. Always required, with at least 32 characters in production |
| `DATABASE_URL`, or the `DB_*` values | Connecting to PostgreSQL |
| `ENV_MODE` | `dev` or `prod`. `prod` turns on database TLS and stricter checks |
| `BASE_URL` | Links in emails |
| `CORS_ORIGIN` | Frontend addresses that may call the API, and that links in emails may return to |
| `TRUST_PROXY` | Correct rate limits behind a proxy |
| `CLOUD_NAME`, `CLOUD_KEY`, `CLOUD_SECRET` | Image uploads |
| `EMAIL`, `PASS_EMAIL` | Sending emails |
| `DEMO_EMAIL` | Optional. Stops visitors from changing the email or password of a shared demo account, or deleting it |

## How it works

```mermaid
flowchart LR
    Client --> Routes
    Routes --> Middleware["Middleware<br/>login, uploads, rate limits"]
    Middleware --> Controllers["Controllers<br/>validation and rules"]
    Controllers --> Models["Models<br/>SQL"]
    Models --> DB[(PostgreSQL)]
    Controllers --> Cloudinary
    Controllers --> Gmail
```

```text
src/
├── config/       Settings, logger and database options
├── controller/   Request handlers
├── database/     Connection pool and error codes
├── middleware/   Login checks, uploads, rate limits and error handling
├── model/        SQL queries
├── routes/       URLs mapped to controllers
├── utils/        Shared helpers
└── validators/   Zod schemas
migrations/       Database changes, in order
scripts/          Migration and seed commands
test/             API tests
```

## What I improved

I first built this API in 2022 while learning backend development. In 2026 I came back to modernize it:

| | 2022 | Now |
|---|---|---|
| **Language** | JavaScript | TypeScript in strict mode |
| **Known vulnerabilities** (`npm audit`) | 42, 5 of them critical | 0 when last checked, December 2026 |
| **Automated tests** | None | 108 |
| **Private data** | Password hashes returned by a public route | Only the ID, name and photo are public |
| **Permissions** | Trusted the `user_id` in the request | Uses the verified token |
| **Likes and saves** | Arrays that were wiped when one user unliked | Their own tables with unique keys |
| **Database changes** | One SQL file, run by hand | Migrations that can be undone |

## Author

**Ilham Yusuf Alghani** · [GitHub](https://github.com/ilhamyusuf27)

## License

MIT
