---
paths:
  - 'database/**'
  - 'lib/db.js'
  - 'lib/data/{orders-repository,settings-repository,works-repository}.js'
  - 'lib/**/*-throttle.js'
  - 'lib/auth/admin-users.js'
  - 'scripts/{seed-local-database,create-admin-user}.mjs'
---

# Database

PostgreSQL, in **two databases**: the local `art_studio` for development, and the Neon
project "Orit's gallery" for production. The deployed site uses Neon's **pooled** endpoint;
migrations and scripts use the **direct** one, the same host without `-pooler`.

## Migration conventions

- **Plain SQL, applied by hand**, in pgAdmin or with `psql -f`. No runner and no ORM.
- **A zero-padded number, then what it does**: `003_create_orders_tables.sql`.
- **Forward-only.** An applied file is never renamed, renumbered or edited, and all of them
  have been applied. A rename reads as a new migration and runs twice. A mistake is corrected
  by the next number.
- **Every migration goes to both databases, deliberately**, and to Neon before the code that
  needs it. Applying one locally does nothing to production. What a missing one breaks is in
  deployment.md.
- **There is no ledger table.** Ask the database what it has had. It is the only answer that
  cannot be stale.
- **ASCII only, comments included.** `psql` on Windows defaults to WIN1252, and one character
  it cannot map aborts its whole statement, then cascades into misleading "relation does not
  exist" errors. **008 is the one exception**, because its data is Hebrew: run it with
  `$env:PGCLIENTENCODING = "UTF8"`.
- `gen_random_uuid()` needs PostgreSQL 13 or newer.
- **The comments in 003 and 007 describe payment arriving by webhook.** They cannot be edited.
  The real rule is in api.md.

## The schema

The columns and constraints are in the migrations, each with its reasons. This is what a
reader gets wrong.

### `works`

- **`id` is a generated uuid with no meaning outside the database.** It is not the slug and not
  the filename. `slug_en` happens to match the filenames in `public/paintings`; that is not a
  rule to build on.
- **`status` is required with no default. `published_at` is a separate axis**, null for a draft,
  with no default so an import lands as a draft. It is a timestamp because "when did this go
  live" is worth keeping.
- `price_reduced_agorot` must be below `price_agorot`. Null means no discount.
- **`featured` means "on the homepage"**, on any number of works. With none, the homepage falls
  back to the most recent.
- `medium` is optional and a closed set of two keys. `added_at` is what "most recent" orders by.
  `updated_at` has no trigger: the application sets it.

### `work_images`

- **At most one `main` image per work**, and **at most three others**, in positions 1 to 3 with a
  unique slot each. Replacing therefore means delete, then insert.
- `image_ref` is not called `path`, `url` or `public_id`, so that hosting is a change of value
  and not a migration.
- `pixel_width` and `pixel_height` are the *file*. `works.width_cm` and `height_cm` are the
  *canvas*.

### `orders` and `order_lines`

- **No quantity column. The same work cannot appear twice in an order.**
- **`order_lines.work_id` is `on delete restrict`.** A cascade would shrink a paid order until its
  total no longer matched it; `set null` would forget which painting was sold.
- **`price_agorot` on a line is copied at purchase, never joined to.**
- **`delivery_method` has no default**: a default of shipping would silently charge a fee, and a
  default of pickup would silently waive one.
- **`delivery_fee_agorot` is what was charged, never recomputed.** Pickup is free by constraint. The
  shipping rate is deliberately not pinned. Nothing enforces the arithmetic of `total_agorot`.
- **`shipping_address` is two conditional rules**, required for shipping and absent for pickup, so
  that a violation names its half. A blank string is not refused here: format belongs at the
  boundary.
- **A pickup order never ships.** It goes `paid` to `delivered`, and may hold neither the `shipped`
  status nor a `shipped_at`. `orders_paid_before_delivered` states the order of dates directly,
  because with no dispatch date the rest of the chain is silent.
- **Every status needs its date, forwards only.** `refunded` needs `paid_at`. A `cancelled` order may
  or may not have `paid_at`, and a `refunded` one may or may not have shipped: a constraint would be
  wrong half the time.
- **Status is tied to its dates here, while `works.sale_channel` is not tied to `sold`.** That is not an
  inconsistency. A channel is typed by hand and can be typed again; a payment date is unrecoverable.
- **`refund_due_at` is not a seventh status.** The order really is paid, and `refunded` needs a
  `paid_at` that would otherwise have to be invented.
- **`payment_reference` is unique where present.** It is the last defence against one payment being
  processed twice.
- `buyer_locale` is required, and its check constraint lists the locales. Adding a language needs a
  migration: see i18n.md.
- An order never marked received has no computable window. No default date may fill it.

### `admin_users`

A hash only, unique on `lower(email)`, so look up with `where lower(email) = lower($1)`. **No role
column, no reset columns, no last-login.** Failed attempts are counted in another table, because columns
here could only count addresses that have accounts, and that difference would leak which do.

### The three counters

`admin_login_attempts`, `checkout_attempts` and `payment_return_attempts`.

- **They reference nothing, and hold no threshold or window.** Those are constants in code: a policy that
  needs a migration to tune is a policy nobody tunes.
- **In `admin_login_attempts`, which half is null says which counter a row is.** Both set: one address from
  one source. No address: one source across all. No `ip`: one address across every source. Both null is
  refused.
- **Partial unique indexes, not one composite.** NULLs are distinct in a plain unique index, so a
  source-wide row could repeat and never accumulate.
- The other two hold one row per order slot or per return, each in its own table, because they are counted
  and pruned differently.
- **There is no cron.** The application prunes them as it writes. `ip` is personal data: see security.md. It
  is text, not `inet`, so that a value that fails to parse can still be counted.

### `site_settings`

- **One row with a typed column per field, never key-value.** A second row is impossible. Deleting the row is
  not prevented, so **its read must fail loudly and name 011**, never fall back to defaults: a default
  shipping rate is a price nobody chose.
- **"Not provided" is null and only null.** Blank strings are refused.
- **The About text is both languages or neither.** This is the database's half of the approval gate.
- `whatsapp_number` is the wa.me form. Social links must start with `https://`, because each becomes an
  `href` on every public page. Email and phone are not checked.
- `shipping_fee_agorot` and `self_pickup_offered` have no default. Zero is allowed.
- The portrait is all three columns or none. It has no alt column: the alt is her name.
- `business_number` is nine digits as **text**, because an ID can start with a zero. The check digit is the
  form's job. The business address is both languages or neither. Both are personal data: see data-layer.md.

## Rules

- Prices are an integer of minor units plus a currency code. Never a float, never a string.
- Every query is parameterized.
- **Closed sets are enforced in the database as well as in code.** Adding a value is a migration.
