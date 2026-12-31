---
paths:
  - 'netlify.toml'
  - 'next.config.mjs'
  - '.env.example'
  - 'lib/payments/**'
  - 'app/**/payments/**'
  - 'lib/{sales-mode,search-indexing,site-url}.js'
  - 'lib/auth/client-ip.js'
  - 'app/robots.js'
  - 'database/migrations/008_load_catalogue_data.sql'
---

# Deployment

**When launch, the payment terminal or a deploy is being discussed, read this whole
file.** The unproven payment items, the terminal list, the go-live list and the two log
phrases are written down nowhere else.

## Hosting: Netlify

One site, one deployment. Pushing to `main` deploys production; another branch gets a
preview. The deploy is **public**, on the host's own address, with no custom domain and
no payment terminal.

- **Free tier while building; the paid tier from the day the site can take money.** When
  the free tier runs out it **stops the site** rather than billing, and it cannot be
  topped up in the moment. A shop would go dark on its best day.
- **Response headers are declared in `next.config.mjs`, not in host configuration.**
  Netlify applies its own header rules only to files from its store, never to a response
  a function produced, and every admin route is one. A rule there would read as
  protection and do nothing. Every HTML, JSON and XML response comes from the function.
- **The reverse is as absolute:** `/_next/static` and `public/` never see
  `next.config.mjs`. `netlify.toml` gives them `nosniff`, the only header that means
  anything on a file that is not a document.
- `/_next/image` is answered by Netlify's image CDN with its own policy. Left as it is:
  it serves only resized copies of our own files.
- **`netlify.toml` holds five settings and nothing else.** The framework, publish
  directory and bundling are detected, and a restated value is one that can disagree.
- **Node is pinned to 22**, the line used in development, because the host's default
  moves with its build image. Next 16's floor is 20.9.
- **The database sits next to the functions, not near the visitor.** Functions run in US
  East (Ohio), and choosing a region is a paid feature. Queries per page are what
  multiply. Reopen this only if the functions move.

## The secrets scan is narrowed, never disabled

- `SECRETS_SCAN_OMIT_PATHS` names Turbopack's build cache, which records environment
  values and is never served. **Never widen it to `.next`**: served pages are generated
  there, and that is where a leak would show.
- `SECRETS_SCAN_OMIT_KEYS` names `CLOUDINARY_CLOUD_NAME` only, which is public and inside
  every delivery URL. **The Cloudinary API key and secret must never be added.**
- **`SECRETS_SCAN_ENABLED = false` was rejected.** It throws away the check that matters.
  Both settings are in the file, not the UI, so the exception shows in a diff.
- It does not run on a laptop, so a green local build proves nothing. **If it names
  `ADMIN_SESSION_SECRET`, `GEMINI_API_KEY`, `CLOUDINARY_API_KEY` or
  `CLOUDINARY_API_SECRET` again, that is a real leak outside the cache.** Trace it before
  touching the exclusions.

## Database: Neon

Production is the Neon project **"Orit's gallery"**, US East (Ohio), PostgreSQL 18.
Development stays on the local Postgres.

- **The deployed site reads the pooled endpoint; migrations and scripts use the direct
  one**, the same host without `-pooler`. Many short-lived instances each hold a pool.
- **The connection string is nowhere in the repository.** A script takes it from the
  environment for the one command that needs it.
- **Every migration is applied to both databases by hand, to Neon before the code that
  needs it deploys**, and then compared with the local schema. There is no ledger, so ask
  the database. `cpm` does that before every merge: see workflow.md.
- **What a missing migration does.** Without 011 or 017 the build fails and names it. **012 to
  016 do not fail the build**; they fail at runtime, on the live site:
  - 012: the first wrong password throws.
  - 013: every checkout past validation throws.
  - 014: every paying buyer is told the payment is not confirmed.
  - 015: starring a second work fails.
  - 016: saving a work with an additional image fails.
- **The catalogue has two routes to a new database.** `008_load_catalogue_data.sql` is a
  snapshot, applied and therefore frozen; a refresh is a new numbered file. A dump is
  current: `pg_dump --data-only --table=works --table=work_images "$LOCAL" | psql "$NEON"`.
  Run neither against a Neon that already holds the catalogue.
- **The local catalogue is not kept in step with Neon.** Content is edited in the live
  admin.
- **`npm run seed:local` must never reach production.** It refuses a host that is not
  loopback, `NODE_ENV=production`, and a build host's environment (Netlify's and
  Vercel's), before it connects.

## Environment variables

Set on the Netlify site, mirroring `.env.example`. A missing one should fail loudly.

- **`NEXT_PUBLIC_SITE_URL` stops the build when missing, on purpose.** Set it to the real
  domain, never a preview address, or canonical tags send search to the preview.
- **`GEMINI_API_KEY` is optional.** Without it the admin types the English.
- **`CLOUDINARY_*` are needed as a set**, at request time, by the admin only. Delivery
  needs none of them. **There is one media library for every environment**, so a preview
  with these keys writes into hers. Do not give them to anything that runs untrusted
  branches.
- **`HYP_*` are needed as a set and belong to one terminal.** Test credentials in
  production mean no payment completes. **Production credentials in a preview or on a
  laptop mean a real charge on a real card.** A deploy preview runs with
  `NODE_ENV=production`, so the code cannot tell it from the live site: **give the preview
  context the test terminal's credentials.** They are refused there, safely, unless
  `HYP_ALLOW_TEST_TERMINAL=true` is set for the preview context only. On a laptop
  `next dev` refuses a live terminal, and `next start` does not.
- **The payment-page signature and the return URLs are not variables.** They are settings
  in Hyp's console.
- **`SALES_MODE` is unset on Netlify**: the site sells by contact. Online payment needs
  exactly `online`, and the `HYP_*` keys never turn it on. Like
  `ALLOW_SEARCH_INDEXING`, it is **read at build time**, so a change needs a new deploy.

## The client address, as measured on the live deploy

| Header | What Netlify does |
|---|---|
| `x-nf-client-connection-ip` | **Overwrites** it with the real address. The only one production reads |
| `x-forwarded-for` | Keeps the client's value and appends its own edge address. The left end is forgeable, and the right end is the same for everybody |
| `x-real-ip` | Passes through exactly as sent. Nothing may read it |
| `client-ip` | Absent |

**If the site moves host, measure this again** before any rate limit means anything.

## The payment return: what is proven, and what is not

**There is no Hyp account yet.** Registration is the last step before selling. The return
path is built and exercised against a local stand-in, which lives outside the repo.

**A stand-in is only worth the documentation it models.** The first one answered VERIFY
with a transaction id; the real API answers `CCode` alone. Every test passed, and every
real order would have settled with no reference. Build the next one from the docs, not
from what the code expects.

### Proven, without the provider

- **Writes nothing, sells nothing:** a return with `What=SIGN`, a second `CCode`,
  `Masof`, `KEY` or `passp`; an empty one; one with a `;`; one whose `Order` is missing or
  not id-shaped; a source past 30 an hour (VERIFY is not asked about any of these); a
  forged or edited return; a signed decline on the error URL.
- **Voids:** an `Amount` below the total (order cancelled, painting still on sale, cart
  kept, not voided again on refresh; `refund_due_at` when the void fails); an id-shaped
  order we do not have; a second genuine charge on a paid or cancelled order; the lost race
  (the losing order cancelled, or `refund_due_at` when the void fails, and the other sale
  untouched).
- **Settles:** a genuine success, once, with a refresh writing nothing, on either URL;
  a success with no `Id`.
- Every response on both routes is `no-store`. Missing credentials never read as success.
- Every malformed VERIFY answer is refused: a decline, HTML, an empty body, no `CCode` or
  two, a 500 carrying `CCode=0`, a SIGN-shaped answer.
- The amount sent parses back to the same agorot. The redirect's parameters reach VERIFY
  in their original order.
- Production refuses a test terminal unless `HYP_ALLOW_TEST_TERMINAL` is exactly `true`,
  and ignores `HYP_ENDPOINT_OVERRIDE`.

### Not proven, and cannot be until the account exists

- **That Hyp accepts the VERIFY request as assembled.** If a real return carries its own
  `action`, `Masof`, `KEY`, `PassP` or `What`, or any key twice, **every payment is refused
  before VERIFY** and stays pending. The documented return fields contain none of them.
- **The exact form of the redirect's `Amount`.** The docs show `10`; we send `1040.00`.
  Both parse. Anything else, such as a thousands separator or three decimals, makes **every
  payment a mismatch and voids it**. Safe for the buyer's money, fatal for sales, and
  visible on the first transaction.
- **Whether a real success always carries `Id`.** Without one a payment settles with no
  reference and nothing can void it automatically.
- **`CancelTrans` as sent**, with or without `KEY`. No real terminal has answered it. If it
  fails, the order falls back to `refund_due_at`: a manual refund, never money silently
  kept.
- **That Hyp checks its signature over decoded values, not raw bytes.** Next rebuilds the
  query before any handler sees it (`%20` arrives as `+`, `~!()` encoded, a raw `;` as
  `%3B`), and a handler cannot recover the original. If Hyp verifies the raw text, **every
  payment fails VERIFY and stays pending**, most visibly for a buyer whose name has a space.
  Netlify's adapter may re-encode again; that is unmeasured.
- **Whether Hyp signs decline redirects at all**, and what it sends to the error URL. Signed
  or not, a decline writes nothing.
- **That `form-action` names the payment page's real host.** If a terminal redirects through
  a second host, a buyer **without JavaScript** is stopped on our page with nothing charged.
  **Walk the first real transaction once with JavaScript switched off.**
- **That Hyp's signing answer does not echo our `KEY` or `PassP`.** `createPaymentPage` fails
  closed on one, as `credentialsInAnswer`: the order stays pending, the buyer is told payment
  is not available, and the log names the keys, never their values. The first test
  transaction settles it. If the refusal fires, no payment can proceed and Hyp has to be
  asked.

### Netlify copies the query onto a redirect

**A redirect whose `Location` has no query is sent with the incoming request's query
appended.** Netlify calls it expected and has no switch for it. A `Location` that already
carries one is left alone.

On the payment return that would put Hyp's redirect, with the buyer's name, email and
phone, into the order page's address. So every redirect from `lib/payments/handle-return.js`
carries `?from=payment`, which nothing reads. **It cannot be seen on a laptop.** After a
deploy that touches it, a return with a made-up query must come back as
`…/he/checkout?from=payment` and nothing else. Other redirects carry only the visitor's own
query onward and are left alone.

### Known residuals: refunds that exist only in the logs

Two paths end with money owed and **no row that says so**, both by choice. Both log:

    [payments] REFUND OWED — NOT RECORDED ON ANY ORDER

1. **A failed void of a duplicate charge**: a buyer who paid twice, or paid for an order
   since cancelled. The order is left alone because its first payment bought the painting.
   The log line, naming the transaction's `Id`, is the whole record.
2. **A refresh of that same return.** Nothing remembers which duplicates were voided, so
   `CancelTrans` is sent again. Hyp most likely answers `920`, which logs the same line, with
   a note, for money that has already gone back. Check the transaction in the console before
   refunding anything.

A table of voided transactions with an admin surface would remove both. It was considered and
not built. **Build it if the search ever finds something that is not a refresh.**

**`zikoyAPI`**, the refund for any day after the charge, is not built. An owed refund is made
by hand.

### What has to be done on the terminal, at that point

1. **Set both return URLs.** They are per terminal, and nothing in the code can supply them.
   Both run the same handler, deliberately.

       success   https://<site>/api/payments/hyp/return
       error     https://<site>/api/payments/hyp/error

2. **Switch the payment-page signature ON.** Only now that the verification code exists:
   earlier, every test transaction fails with nothing to explain why. **Run step 6's
   edited-`Amount` test first**: it is only possible while the signature is off.
3. **Find out whether the terminal requires an Israeli ID (`UserId`).** Hyp's documented
   response carries one and **the checkout form does not collect it**. If it is required, the
   form needs a field and the order probably needs a column. Check before the first real
   transaction: it is the one open question that can invalidate a finished form.
4. **Delete `HYP_ENDPOINT_OVERRIDE`** from `lib/payments/hyp.js`. It exists only because there
   was no test terminal to aim at.
5. **Set `HYP_ALLOW_TEST_TERMINAL=true` for the pre-launch walk-through only.** Without it
   production refuses a test terminal, because a buyer would pay nothing and be sent a
   painting. Remove it as soon as step 6 is done, before the production credentials go in.
6. **Walk one real transaction end to end**, in both languages, including closing the window
   mid-payment, which leaves an order pending with money taken. **Also send one return with
   `Amount` edited on the payment page**, while the signature is still off (so before step 2),
   and confirm it is voided rather than settled.

## Search engines are blocked until launch

One switch, **`ALLOW_SEARCH_INDEXING`**, allowed only when it is exactly `true`, so forgetting
it can only hide the site. While it is blocked: `X-Robots-Tag: noindex, nofollow, noarchive`
on every response, a robots meta on every public page, and a `robots.txt` that disallows
everything and names no sitemap.

**One limit, kept knowingly.** A crawler that obeys the disallow never reads the `noindex`, so
a bare address can still appear if Google finds a public link to it. The disallow stays
because the link is shared privately and because it also keeps AI crawlers off her paintings.
**If the address is posted publicly before launch, revisit it**: allow `Googlebot` and
`Bingbot`, disallow `*`, and add `noimageindex` to the header and the meta.

**At launch, the day the site should be found:**

1. Set `ALLOW_SEARCH_INDEXING=true` on Netlify **for production only, never for deploy
   previews**.
2. Trigger a new production deploy. It is read at build time.
3. Check the live site: `/robots.txt` allows `/`, disallows `/admin` and `/api/`, and names the
   sitemap; a public page carries no `X-Robots-Tag` and no robots meta; `/admin/login` still
   carries both.

## Before going live

**The site**

- **Search indexing switched on**, as above. Until then it cannot be found.
- **`SALES_MODE` decided on purpose.** Unset is purchase by contact, which is how the site
  launches. The day it takes payment: every Hyp item below first, then `SALES_MODE=online` for
  production only, then a redeploy. **Never the other way round**, or buyers meet a checkout
  that says buying is not open. **The terms and the privacy policy are rewritten in the same
  release**: today they say there is no payment on the site and no order is stored.
- **The "last updated" date of the legal pages is the day they go live**, in
  `lib/legal-dates.js`.
- **A custom domain**, and `NEXT_PUBLIC_SITE_URL` set to it.
- **Real photography.** Most works now serve the artist's own originals, but they are
  marketplace photographs, several with the frame in view, and one work is still a
  low-resolution stand-in.
- **Her English read by a person.** The descriptions of the original sixteen works are machine
  translations written straight to the database. `year` is empty on the works.
- **The site settings filled in on Neon**: About text, email, phone, portrait, and the
  business number and address for the terms page. An empty field shows nothing on the site.
- **Both languages walked end to end**, including checkout, right-to-left included.
- **The paid hosting tier**, from the day the site can take money.

**Security**

- **`ADMIN_SESSION_SECRET` on Netlify differs from the local one.** Nothing checks it. With the
  same value, a session made on a laptop works in production.
- **Browse to an admin page signed out on the deployed site** and land on the login form.
- **Response headers checked again on the real domain**, with no Content Security Policy
  violation in the console on the pages walked. They were right on the public deploy.

**Payment, only when moving to `online`**

- **The production Hyp terminal provisioned**, a second terminal with its own monthly cost, and
  its three credentials set on Netlify. The test terminal cannot take a real payment.
- **Both return URLs set on that terminal.** The test terminal needs its own pair, pointing at
  whatever host is being tested.
- **The payment-page signature on in that terminal**, after verification was tested.
- **`HYP_ALLOW_TEST_TERMINAL` and `HYP_ENDPOINT_OVERRIDE` absent from Netlify**, and the override
  deleted from the code.
- **One real transaction walked end to end on the production terminal**, in both languages,
  including a window closed mid-payment. The orders list is the only place that branch can be
  caught, so see it work before a stranger meets it.

**A standing habit, from the first online sale.** After any day with a sale, search Netlify's
function logs for these exact phrases:

    [payments] REFUND OWED — NOT RECORDED ON ANY ORDER

Each hit is money owed that no order records. Check the named `Id` in the Hyp console first: a
hit with the `920` note is most likely a refresh of a charge already voided. The constant is
`UNRECORDED_REFUND` in `lib/payments/handle-return.js`.

    [payments] RETURN REFUSED BEFORE VERIFICATION

Each hit is a return that was never verified. Nearly all are noise, and none is evidence that
money moved. One that names an order a buyer says they paid for is checked in the Hyp console.
The constant is `REFUSED_UNVERIFIED`, in the same file. **Change a phrase and this file
together.**
