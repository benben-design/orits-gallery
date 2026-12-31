# Project Overview

A public, bilingual (Hebrew and English) website where **Orit Bar-Shai** shows
and sells her paintings. It is a **gallery**, so the work must be presented
beautifully, and a **real store**, so availability and money must be right. The
artist runs everything herself through the admin. She is not technical: judge
every admin decision by whether she can do it alone.

She paints oil on canvas and pastel on paper, landscapes and still life. She
also sells through **under1000**, an Israeli art platform, and will keep doing
so, which is why availability is more than sold / not sold. Her store **Gita**
is a separate business and not part of this site.

## Invariants: never break these

The full reasoning is in the file named at the end of each line. This is the one
place a rule is repeated on purpose, because these must be known before any file
is opened.

**Money and availability**

- Every painting is a **one-off**. No quantity, no stock, no restock, anywhere.
  → commerce.md
- Status is `available | reserved | sold | not-for-sale`, never a boolean, and
  only `available` can be bought. → commerce.md
- The client never decides a price, a status, a total or an identity. The server
  re-reads all of them from its own records. → api.md
- A painting is seized by **one conditional write** when a payment is verified.
  Checkout never reserves. → commerce.md
- Payment state is written only by our server, only after Hyp's VERIFY. A return
  that fails verification changes nothing. → api.md
- Money in the database is whole **agorot**. Convert in the repository, in one
  place. A second conversion, or a missing one, is a hundredfold error that no
  layer reports. → data-layer.md
- An order is a historical record. Nothing that later happens to the catalogue or
  the settings may change what it says. → commerce.md

**Security**

- **Every admin mutation verifies the session itself**, in its first lines. The
  page guard protects rendering only: it never runs for a Server Action or a
  route handler. The same goes for an admin read that costs money. → security.md
- Everything admin lives under `/admin`, because the session cookie is scoped to
  that path. → security.md
- Secrets live in environment variables, are read only in `server-only` modules,
  and never reach the repo, the browser or a log. The Neon connection string is
  in no file here, `.env.local` included. → security.md
- Every query is parameterized. → security.md

**Content and presentation**

- **Never crop a painting**, in CSS or in an image transformation. The artist's
  portrait and studio footage are the only exceptions, each in its own component.
  → images.md
- **Both languages, always.** Every user-facing string is in `he.json` and
  `en.json`, admin and placeholder copy included. Hebrew is the default and
  right-to-left. → i18n.md
- **A draft is never public.** `published_at` null means draft, whatever the sale
  status. It must not appear in a page, the sitemap, hreflang or metadata.
  → data-layer.md
- `saleChannel` is admin-facing only and is never rendered publicly.
  → data-layer.md
- **The artist's ID number and address appear on the terms page and nowhere else**,
  and are never written into this repository, in any file or message. → data-layer.md
- Pages and components read data through the repositories in `lib/data`. Nothing
  outside `lib/data` imports `lib/data/artworks.js`. → data-layer.md
- One accent, `--accent`, for interactive things only. The chrome must not
  compete with the art. → frontend/styles.md

## Which rules file to read

Rules other than this one, role.md and workflow.md load **only when a matching
file is read, written or edited**. They do not load for a shell edit, for a
command, or while a change is only being discussed. **When a question is about one
of these subjects and no matching file is open, read the rules file first.**

| Subject | File in `.claude/rules/` |
|---|---|
| Launch, go-live list, Netlify, Neon, environments, search indexing, the Hyp terminal, what is unproven in payments, the log phrases to search for | `deployment.md` |
| Status, sale, cart, checkout, orders, refunds, delivery, purchase by contact, consumer law | `commerce.md` |
| Route handlers, Server Actions, the payment return | `api.md` |
| Sessions, sign-in, rate limits, headers, uploads, secrets | `security.md` |
| Schema and migrations | `database.md` |
| Repositories, the work record, visibility scope | `data-layer.md` |
| Image display, delivery, uploads, Cloudinary | `images.md` |
| Languages, direction, translation | `i18n.md` |
| Colours, type, spacing, motion, buttons | `frontend/styles.md` |
| Routing, caching, server and client components | `frontend/next.md` |
| Metadata, sitemap, share images | `seo.md` |
| Commands, lint guards, environment keys, a fresh clone | `setup.md` |
| Code conventions, icons | `code-style.md` |
| Where a file is and what it owns | `app-files.md` |
| What to test | `testing.md` |

## Before running a command

- **Never run `npm run seed:local` against a database holding the real
  catalogue.** It overwrites every work with absurd stand-ins. → setup.md
- **Every migration goes to two databases**, the local one and Neon, and to Neon
  before the code that needs it deploys. Applied files are never edited or
  renamed. They are ASCII only, comments included. → database.md
- **Run `npm audit --omit=dev` before a deploy that matters**, and never accept its
  downgrade of `eslint-config-next`. → security.md
- **Stop `next dev` and `next start` before `next build`.** A build replaces
  `.next` under a running server and breaks it with errors that point elsewhere.
- `npm run lint` runs ESLint and the six project guards. It is not part of the
  build and must not become part of it.
- Verification is manual: every page touched, in both languages, on a phone and
  on a desktop width, with no console error and no hydration warning.

## Tech stack

Next.js 16 App Router, React 19, JavaScript with ES modules and no TypeScript.
Plain CSS: tokens plus CSS Modules, no framework and no component library.
PostgreSQL through `pg`: local in development, Neon in production. Images from
`public/paintings/` and Cloudinary. Sign-in is our own, with scrypt and a signed
cookie. Gemini fills in the admin's English and is optional. Payments are Hyp Pay
on a hosted page. Host: Netlify, one site and one deployment.

Next.js was chosen over the owner's earlier Vite and Express setup because the
site is public, image-heavy and shared by link. Frontend and backend are one app:
**there is no `client/` / `server/` split and there must not be one.**

## Where things stand

- **The deploy is public** on Netlify, on the host's own address. It is hidden
  from search until launch by `ALLOW_SEARCH_INDEXING`.
- **Selling is by contact.** `SALES_MODE` is unset, so purchase controls open a
  dialog with the artist's WhatsApp, phone and email, and checkout is closed on
  the server. Online checkout, the payment return and the admin's orders are
  built, and proven only against a local stand-in: there is no Hyp account.
- **Every page is built, the four legal ones included.** They describe a site that
  sells by contact and stores nothing about a buyer: a change to either makes them
  false. → commerce.md
- **Not built:** structured data; share images and hreflang on public pages other
  than the artwork page; gallery pagination (deliberately); an alt-text field in
  the admin; removing a main image without replacing it; a password reset.

## Routes (locked)

Public, under `/[locale]` (`he` default, `en`): home, `/gallery`, `/art/[slug]`,
`/about`, `/contact`, `/cart`, `/checkout`, `/order/[id]`, and
`/legal/{terms,shipping-returns,privacy,accessibility}`.

Admin, Hebrew only, outside the locale structure, never indexed: `/admin` (the
works list itself), `/admin/login`, `/admin/works/new`, `/admin/works/[id]` with
`/preview`, `/sale` and `/delete`, `/admin/orders`, `/admin/orders/[id]`,
`/admin/settings`, and the design system at `/admin/dev`.

**Three root layouts**, one per route group: `(site)/[locale]`, `(admin)/admin`
and `(dev)/admin/dev`. There is no top-level `app/layout.js`.

## Homepage order (locked)

1. Header: one bar, the name as a brush-lettered mark in the centre.
2. Hero: **studio footage of the artist**, one line, one button to the gallery.
   Not a painting, because the grid below already shows them, and not a carousel.
   The loop can be stopped, which is a WCAG Level A requirement.
3. Works grid: the works she starred, or the most recent when none is.
4. Four short promises.
5. Story: her portrait, a paragraph, a link to About. No portrait set means no
   frame at all, never an empty one.
6. Footer.

The visual reference is her store, gitahomedesign.co.il, with two departures: no
hero carousel, and the grid shows works rather than categories.

## Product decisions

- **Two categories only**, `landscape` and `still-life`, as a field. No collection
  pages. The gallery is one wall with no category filter.
- **A slug per language**, permanent once published.
- **The cart is a panel that opens in place**, so adding to it needs JavaScript.
  `/cart` is kept as the whole cart with no script at all.
- **The absurd placeholder values in the seed fixture are deliberate** (999 cm,
  ₪99,999, `[PLACEHOLDER]`), so they can never pass for real data. Do not tidy
  them into plausible ones.
