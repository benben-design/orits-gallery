---
paths:
  - 'package.json'
  - 'eslint.config.mjs'
  - 'jsconfig.json'
  - '.env.example'
  - 'scripts/**'
  - 'app/**/admin/dev/**'
---

# Setup & Commands

## Commands

```bash
npm run dev               # dev server
npm run build             # production build; regenerates the image manifest first
npm run start             # serve the production build
npm run lint              # ESLint, then the six guards

npm run images:manifest   # after any change in public/paintings
npm run dev:placeholders  # regenerate the design system's images; never hand-edit them
npm run seed:local        # DESTRUCTIVE: see below
npm run admin:create      # create an admin account, or change its password
```

There is one app and one server, and no separate API process. **Stop a running `next dev` or `next start` before `next build`.**

**Both database scripts run under `node --conditions=react-server`.** So must any one-off Node script that imports `lib/db.js`, `lib/auth/session.js`, `lib/translate.js`,
`lib/image-host.js` or `lib/payments/hyp.js`: they are marked `server-only`, and plain Node loads the half that throws.

**`seed:local` overwrites the real catalogue** with absurd stand-ins, matching on `slug_en` across every column, and points the images back at local files. It is only for a database with no
catalogue. Migration 008 is the way back.

`admin:create` prompts with the echo off and refuses to run without a terminal. It takes the email as an optional argument, never the password.

## Linting

ESLint first, then six guards: contrast, admin guard, sitemap, image crop, page headings, locale strings.

- **Linting is not part of the build, and must not be wired in.** The site has to be able to ship with an unused variable somewhere. The cost: a page without its guard, a listed stub, a
  cropping transformation, a page with no `<h1>` or an unread string **will ship** unless somebody runs lint.
- **Do not add a `lint` script that calls `next lint`.** Next 16 removed it, and `lint` is then read as a directory name.
- The config is flat, on `eslint-config-next/core-web-vitals`, with no Prettier and no presets. **`globalIgnores` replaces Next's default ignores**, so they are restated.

What each guard is for. The scripts' own comments say how they work:

| Command | Fails when |
|---|---|
| `check:contrast` | a permitted pairing drops below AA, or a **forbidden** one starts to pass. Exit 2 means a token was renamed without updating the guard |
| `check:guard` | a page in `(guarded)` or `(dev)` does not call `requireAdminSession` |
| `check:sitemap` | a stub is listed, or a finished page is in none of the three lists. Exit 2 means the route tree moved |
| `check:crop` | a transformation could crop, or `object-fit: cover` reaches a painting's stylesheet |
| `check:headings` | a public page renders no `<h1>`, following imports. It does not check every branch of a conditional |
| `check:strings` | the locale files differ, or nothing reads a key. **Render the string or delete it. Never loosen the check** |

`check:strings` counts a computed lookup as reading its whole prefix, unless the file names the keys it can hold. It cannot follow a slice handed to a plain function.

## The design system at `/admin/dev`

Every colour on its surface, the scales, the states, and the real artwork component in every orientation and status. A permanent tool, and the fastest way to see whether a token change broke
something. It needs a signed-in session. Its images in `public/admin/dev/` are public, like everything in `public/`.

## Environment

Copy `.env.example` to `.env.local`, which is git-ignored. Each key is explained there. Add a key to the example in the change that starts reading it.

- **Required:** `DATABASE_URL`, and `ADMIN_SESSION_SECRET` of at least 32 characters. The placeholder is refused. Rotating it signs everyone out.
  ```bash
  node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
  ```
- **Required to build, not to develop:** `NEXT_PUBLIC_SITE_URL`.
- **Optional:** `GEMINI_API_KEY`; `CLOUDINARY_*`, as a set of three; `HYP_*`, as a set of three. Without a set the feature is absent and a sentence takes its place.
- **Switches, normally unset:** `SALES_MODE` and `ALLOW_SEARCH_INDEXING`. **To work on checkout locally, set `SALES_MODE=online`.**
- **Two payment rails.** Outside production, a terminal that is not a test one (they start with `00100`) is refused, because a real card charged in a test cannot be undone by noticing it. In
  production a test terminal is refused, unless `HYP_ALLOW_TEST_TERMINAL` is exactly `true`. `HYP_ENDPOINT_OVERRIDE` is for development only. See deployment.md.

## A fresh clone

1. Create a local Postgres database called `art_studio`.
2. Apply `database/migrations/` in numeric order. **Reconnect pgAdmin's query tool to `art_studio` first**: it keeps its old connection, and the tables land in `postgres` with no error.
   008 loads the catalogue, so `seed:local` is not part of this.
3. Copy `.env.example` to `.env.local` and set the two required keys.
4. `npm install`, then `npm run dev`.

Every page reads the database, so without it the dev server starts and then fails on the first page.
