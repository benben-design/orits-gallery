---
paths:
  - 'app/**/admin/**'
  - 'app/**/route.js'
  - '**/actions.js'
  - 'app/**/{cart,checkout}/**'
  - 'components/{admin,cart,checkout}/**'
  - 'lib/{auth,payments,cart,checkout}/**'
  - 'lib/{db,translate,image-host}.js'
  - 'next.config.mjs'
  - 'proxy.js'
  - '.env.example'
  - 'netlify.toml'
  - 'package.json'
  - 'scripts/{create-admin-user,check-admin-guard}.mjs'
---

# Security

## The boundary

- **A guard at the rendering layer is not a security boundary.** Every page in
  `app/(admin)/admin/(guarded)/` calls `requireAdminSession()` as its first
  statement, and so does the design system. That runs when a *page* renders and at
  no other time: not for a route handler, and not for a Server Action, which is a
  POST endpoint Next reaches directly.

  > **Every admin mutation verifies the session itself, in its own first lines,
  > whatever guards the page that renders its form.**

  `signIn` and `signOut` are the only exceptions: one must work signed out, and the
  other only removes a cookie.
- **The same goes for a read that costs money, or an action that authorises a write
  elsewhere.** An unguarded `/admin/api/translate` is a free translation service
  billed to us. Signing an upload is on the same list.
- **Everything admin lives under `/admin`**, because the cookie is scoped to that
  path. A handler at `/api/admin/...` never receives it, however correct its guard.
  The design system is at `/admin/dev` for this reason.
- There is **one implementation** of the check, called per page.
  `scripts/check-admin-guard.mjs` fails when a page forgets it. Why it is per page
  and not in a layout is in frontend/next.md.
- **Never build an admin page's metadata out of record data.** `generateMetadata`
  runs even when the guard redirects, so a title like "Edit: Lemons" would tell
  somebody with no session that the work exists.
- **A bound argument is not a trusted one.** Next encrypts what an inline action
  closes over, but `.bind()` values go to the browser as plain data and come back as
  the browser sends them. They are acceptable in the admin only because every action
  checks the session first, and in checkout because the locale and the work id are
  checked as if typed. **Nothing that is not signed in may rely on a bound value.**
- Never trust an identity, a price, a status or a total from a request.
- Validate against the exported constants, never write whatever arrived.
- An error shown to a user says what to do next. Stack traces go to the server log.

## Accounts and passwords

- **Two admin accounts with equal rights**, the artist's and the developer's.
  Nothing may assume one row. There is no role column, so either can change or
  delete the other: a choice for two people who know each other.
- **Email is unique without regard to case.** Lookups must match on the lowercased
  address, or they miss the index and fail like a forgotten password.
- **Only a hash is stored**, scrypt, in `lib/auth/password.js` and nowhere else.
  Never hash in SQL: a password passed to a database function is a password in the
  query log. The stored value carries its own cost, so the cost can be raised
  without resetting anybody.
- **Accounts are created by `npm run admin:create` and by nothing else.** There is no
  signup route and there must not be one. The password is typed at a prompt with the
  echo off, never passed as an argument, a variable or a file. **There is no default
  password anywhere in the repo.**
- **A failed sign-in says the same thing and does the same work** for an unknown
  address and a wrong password (the decoy hash). Nothing about it is logged: a log of
  attempted addresses is a list of admin accounts.
- There is no password reset.

## The session

A signed httpOnly cookie holding `{ sub, exp }` and **nothing else**. There is no
session table, by decision. It is signed, not encrypted, and the signature is
verified before anything in the payload is believed.

- **One session cannot be revoked.** Signing out clears one browser; a copy stays
  valid until it expires. **Rotating `ADMIN_SESSION_SECRET` ends every session at
  once**, and is what to do if one is believed stolen. This was traded for having no
  database read per request. Do not add a session table without deciding you want
  that cost.
- The attributes are set in one place, `lib/auth/admin-session.js`: `httpOnly`;
  `sameSite: lax`, which stops another site posting in the artist's name; `secure`
  outside development; `path: /admin`; and **14 days, absolute**. There is no sliding
  refresh, because a stolen cookie in regular use would then never expire.
- A production build browsed over `http://localhost` does not keep the cookie. That
  is `secure` working, not a bug.
- **`ADMIN_SESSION_SECRET` can never be the template's placeholder.** It is public and
  long enough to pass a length check, so `readSecret` refuses it by its wording, and
  verifying under it returns null.

## Rate limits

All three count **in Postgres, never in memory**: serverless hosting runs many
short-lived instances, so an in-memory counter passes every local test and does
almost nothing in production. The thresholds are constants in code.

**Sign-in** (`lib/auth/login-throttle.js`): five failures block for a minute,
escalating to fifteen. A success clears it.

- **An attempt is counted before its password is checked. Do not move the count back
  after it.** Counting after let 39 of 40 simultaneous guesses through.
- A blocked attempt verifies no password at all, or the limit costs as much as none.
- The address is cut to 254 characters before it is a key. A longer one broke the
  index, and was never counted.
- **Keyed on address and source together.** Address alone lets a stranger lock the
  artist out; source alone is beaten by rotating. A looser ceiling covers one source
  across all addresses.
- **And one counter on the address across every source**: 20 failures in 60 minutes
  block it for a flat 15. **The accepted cost: a stranger who knows her address can
  keep her out fifteen minutes at a time.** The alternative is an unbounded guess rate
  against her account. A successful sign-in clears it, which gives an attacker
  nothing.
- **Failures count for any address typed, whether or not it has an account.**
  Otherwise the site's behaviour says which addresses exist.
- The blocked message names no time left. A countdown is a progress bar for whoever
  is guessing.
- **The eight-character password minimum and this throttle are a pair.** Do not lower
  one or remove the other without revisiting both.

**Checkout** (`lib/checkout/checkout-throttle.js`): 5 orders per source per hour. It
runs after validation and **before anything is written or signed**. It counts orders
created, so a slot is given back when none was written. This is the one write on the
site that needs no session.

**The payment return** (`lib/payments/return-throttle.js`): 30 per source per hour, far
above a buyer refreshing. A request whose address header is missing falls into one shared
unknown bucket. Sign-in and checkout limit that bucket; **the payment return never does**,
because refusing genuine payments is the worse failure. A refusal is logged loudly, since money may
have moved.

**A client address is personal data.** Rows older than the window are deleted on each
checkout and each return, and nothing else reads them. **There is no scheduler, so a
row can outlast the hour by days**, until the next one. If that must be tighter, the
fix is a scheduled deletion.

**The source is Netlify's `x-nf-client-connection-ip`, and in production nothing
else.** `x-forwarded-for` is read only in development. **Nothing may read `x-real-ip`**,
which arrives exactly as the client wrote it. The measurement is in deployment.md.

## Response headers

Declared in `next.config.mjs`, for every path. **Never move them to the host's
configuration**: Netlify applies its own header rules only to files from its store,
never to a response a function produced. The reverse also holds, so `netlify.toml`
gives static files `nosniff` and nothing else.

- **Every origin in the Content Security Policy is one the code uses**: Cloudinary for
  delivery and for the admin's upload, `blob:` for measuring a file before it is sent,
  and Hyp's page in `form-action`. The payment and upload hosts are **imported** from
  `lib/payments/hyp-endpoint.js` and `lib/image-host-endpoint.js`, never restated. The
  config cannot load the `server-only` modules that read the keys.
- **`script-src` allows inline script, with no nonce: a decided trade.** A nonce makes
  every page dynamic, against a database that sleeps. It holds only while three things
  are true: no user-supplied HTML is rendered, there is no `dangerouslySetInnerHTML`,
  and the admin is the only author. **If one stops being true, decide again.**
- `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  a `Permissions-Policy` that denies camera, microphone, geolocation, payment and USB,
  and `Cross-Origin-Opener-Policy: same-origin`. No `X-Powered-By`.
- **No HSTS of ours.** Netlify sends it, and a second copy could only disagree.
- Development differs in two ways, both gated on `NODE_ENV`: `'unsafe-eval'`, and the
  Hyp stand-in's origin. Neither reaches a build.
- The admin is kept out of search by `robots` **and** by an `X-Robots-Tag` header. Keep
  both.

## Uploads

- **Uploads are signed. Never add an unsigned upload preset.** It is a public write
  endpoint into the artist's media library, named in the page source.
- The signature covers every parameter, so a browser that adds or drops one
  invalidates it. The timestamp is an expiry: the host refuses one older than an hour.
- **The folder is chosen by the signing action, never by the browser.** `orit-works`
  holds paintings and `orit-site` the portrait. `savePortrait` refuses anything outside
  its folder.
- **Nothing the browser reports about an upload is believed.** The server reads the
  asset back from the host and stores that answer. A wrong width is a broken public
  page. **Both the edit and the create path call `readUploadedImage`; do not add a path
  that skips it.** The create form's field can name any asset, or none.
- **Type is enforced by the host**, through the signed `allowed_formats`, and again on
  read-back. A file's claimed name proves nothing, and the host counts PDF and SVG as
  images.
- The API secret never reaches the browser. The API key does, by the provider's design,
  and authorises nothing on its own.

## Secrets and logs

- `.env.example` is committed with dummy values. Add a key to it in the change that
  starts reading it.
- **Every module that reads a non-public variable is marked `server-only`**, so a client
  import fails the build. A new one gets the marker in the same change. Plain Node needs
  `--conditions=react-server` to load one.
- **A signing answer from Hyp that names `KEY` or `PassP`, or carries either value, is
  refused, never stripped.** It becomes the buyer's URL verbatim, and the signature may
  cover it.
- **Hyp's answers are logged by shape only**: status, `CCode`, key names. The body echoes
  the buyer's name, email and phone.
- Payment state is written only by our server after VERIFY. The rule is in api.md.

## Dependencies

- **The framework is a security dependency.** The code once audited clean while Next
  carried a critical advisory. **Run `npm audit --omit=dev` before every deploy that
  matters.**
- **One dev-only advisory is left on purpose**: `braces`, under `eslint-config-next`. It
  runs only in lint, on patterns we write. npm's only "fix" is a downgrade to
  eslint-config-next 14. **Do not take it.**
