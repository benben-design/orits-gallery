---
paths:
  - 'app/**/route.js'
  - '**/actions.js'
  - 'lib/payments/**'
  - 'lib/checkout/**'
  - 'lib/data/orders-repository.js'
---

# API

## The routes there are

`{ ok }` is the shape every route shares. `error` is a **code**, never a sentence:
the Hebrew lives in the locale files and the caller picks it.

| Method and path | Returns | Notes |
|---|---|---|
| GET `/api/health` | `{ ok: true }`, `no-store` | Liveness only. **Touches no database**: a public route that queries Postgres lets anybody wake the production database. Nothing monitors it |
| POST `/admin/api/translate` | `{ ok: true, text }` or `{ ok: false, error }` | Body `{ text, kind }`: Hebrew, at most 5,000 characters, and `title`, `description` or `about`. Verifies the session itself, 401 without one. 400 empty, unparseable or unknown kind; 413 too long; 429 provider limit; 503 no key or a refused one; 502 anything else |
| GET `/api/payments/hyp/return` | 307 to `/[locale]/order/[id]`, `no-store` | The terminal's success return. See "Money routes" |
| GET `/api/payments/hyp/error` | the same | **Runs the same handler.** Which URL the browser lands on is the provider's opinion; the signed `CCode` is the fact |

## Prefer not to add an endpoint

- **Reads:** a server component reads through the repository. No route, no fetch,
  no loading state.
- **Writes: a Server Action is the default.** It is POST only, has no URL a
  credential could sit in, and its form works before the page's JavaScript loads.
- **A route handler is for a URL a third party must call**, or one a provider
  sends the buyer's browser back to.

**"The browser needs an answer in the middle of a form" is not a reason for a
route.** A client component can call a Server Action and await what it returns.
The cart does, and so does the image upload. `/admin/api/translate` could have
been an action too: it works, but **do not copy it as a precedent.**

- **There is no `/api/cart` and there must not be one.** The cart's actions
  *return* the cart instead of redirecting, because a panel that opens in place
  cannot navigate, and `/cart` still works because a form whose action returns a
  value re-renders its route. `notice` is a code; one with no sentence renders
  nothing.
- **Image upload has no endpoint.** A Server Action's body is capped at 1MB, and
  raising the cap would only move a photograph through a function billed by the
  second. The browser posts to the image host; two actions sign it and record it.
- **A route that feeds a language model takes one token from a closed set**,
  checked against an exported constant. A body that carried the prompt would let
  anybody say anything to a model on our key.

Public handlers live under `app/api/`. **Admin ones live under `/admin`**, or the
path-scoped session cookie never reaches them.

## Conventions

- Painting data comes through `lib/data/works-repository.js`, never from storage.
- Never trust an identity in a request body. The admin's identity comes from the
  verified cookie.
- **Never trust a price, a status or a total from the client.** The server
  computes what is charged from its own records.
- Validate at the boundary against the exported constants: sale statuses,
  categories, image types, media, order statuses, sale channels, locales. The
  database refuses a bad value too, but a constraint violation is not a message
  anybody can act on.
- An error to the browser says what the user can do. The detail goes to the log.
- No admin route is protected by being hard to guess. The check goes on every
  mutation, not only on pages that render forms.

## Money routes

The payment return is a **route handler rather than a page** because it clears
the cart cookie, and Next lets only an action or a route handler set a cookie.

### Who may write payment state

The usual rule is "only a webhook may mark an order paid". **Hyp Pay at our tier
has no webhook and no transaction-status query**, so that rule cannot be followed
here, and a rule that cannot be followed gets broken quietly. What replaces it:

- **The only writer of payment state is our own server, after Hyp's VERIFY call
  has validated the redirect.** Not the browser, not the redirect, not a person.
- **Before VERIFY answers, the redirect's parameters are nothing**: input to
  VERIFY, and read for one other thing only, the language to answer in. **After
  it, they are Hyp's signed statement**, and the only one there is. `CCode` says
  whether a charge happened, `Order` and `Amount` whether it was the one we asked
  for, `Id` names it.
- **VERIFY itself answers `CCode` and nothing else.** It says the signature is
  genuine. It does not say a payment succeeded, and it names no transaction.
- **The gate, before VERIFY is asked.** Refused: an empty query, any key twice, a
  key that is not a plain name, a `;` raw or in a decoded value, and any of
  `action`, `What`, `Masof`, `KEY`, `PassP` in any case. Our five go in front of
  the redirect and Hyp most likely keeps the last value of a repeated key, so one
  of them would change the question Hyp is asked. It is a gate, not a rewrite:
  the query is never parsed and rebuilt on its way to VERIFY.
- **A return whose `Order` is not in the shape of one of our ids is refused before
  the database or VERIFY**, and so is a source past 30 returns in an hour. Both
  routes are public, and each request would otherwise cost a read and a call made
  with the terminal's credentials.
  **What that gives up, knowingly:** a genuine charge whose `Order` a buyer edited
  is not voided automatically. It is logged under `REFUSED_UNVERIFIED` and
  reconciled by hand. It is possible only while payment-page signing is off.
- A buyer whose redirect names one of our orders always lands on that order's
  page, whatever was refused.
- **An unverified or failed redirect changes nothing.** An order left `pending` is
  recoverable. An order wrongly marked `paid` is a painting given away.

### The branch with no signal, which cannot be closed

**A buyer who pays and closes the window before the redirect is a real branch.**
Money was taken, and nothing server-side can discover it. It is an accepted limit
of this tier:

- The order stays `pending`. Nothing invents a payment for it.
- It is reconciled **by a person, in the Hyp console**, the only place it shows.
- **The admin's orders list must surface old pending orders.** That is the only
  signal the artist gets.

### What VERIFY requires

Provider facts from developers.hyp.co.il and a call with them. No test of ours
would catch getting one wrong.

- **Every parameter from the redirect, in its original order.** Reordering or
  dropping one fails the check. "As we received it" is not "as Hyp sent it": Next
  re-encodes a query before any handler runs (`%20` becomes `+`, `~!()` are
  encoded). Keys, order and decoded values survive. See deployment.md for what
  that leaves unproven.
- **Judge the answer by `CCode`, never by HTTP status.** A 200 can carry a failure.
- **Success is one exact shape:** a single `CCode`, exactly `'0'`, and none of the
  keys a SIGN answer carries (`signature`, `action`, `Masof`).
- **An HTML answer is a system error, not a decline.** It is "we do not know", and
  takes the `pending` branch.
- **The return URLs are terminal-level settings**, so our handler's path is fixed
  by configuration in somebody else's console.
- **Hyp recommends setting no error URL**, which leaves declines on its own page.
  Either choice is safe here. With one set, a charge that is not standard and
  immediate (codes 700 and 800) lands on it.
- **The payment-page signature must be on in the terminal, switched on only after
  verification is built and tested.** Too early, and every test transaction fails
  with nothing to say why.
- **Undoing a charge is two different calls.** `CancelTrans` voids it the same day,
  before settlement (until 22:00 Israel time). `zikoyAPI` refunds it afterwards
  and **is not built**. `CancelTrans` is sent as documented: `action`, `Masof`,
  `PassP`, and `TransId`, which is the redirect's `Id`; **no `KEY`**. It answers
  `CCode=0&ReversalStatus=777`, or `CCode=920` when it is too late.

### What a verified return may settle

In this order:

1. **`CCode` is not exactly `'0'`: nothing changes.** A signed decline is
   authentic and is still not a charge.
2. **`CCode` is `'0'`, `Order` is this order, and `Amount` is exactly its total:
   settled.** `parseAmountParameter` reads `Amount` strictly, as text, with at
   most two decimals and never through a float.
3. **`CCode` is `'0'` and either does not match: money moved for something we did
   not sell.** Voided, or recorded as a refund owed. **The paintings are never
   seized**, and both amounts are logged. This is the branch that stops a buyer
   who edits `Amount` on an unsigned payment page. A charge naming an id-shaped
   order we do not have is voided too, and its log line is the whole record.

- **`Id` is the transaction's name**: `payment_reference`, and `TransId` in a void.
  **A matching success with no `Id` is still settled**, with a null reference and
  a loud log, because the buyer really paid. Leaving it pending would keep the
  painting on sale. The admin's order page says the reference is missing.
- **Only a `pending` order can carry a mismatch.** The `Id` is written to it, which
  is how a refresh is recognised and not voided twice.
- **Every response on both routes is `no-store`**, an unexpected exception
  included. Nothing on the money path rests on a platform default.
- **Every redirect on both routes carries `?from=payment`**, which nothing reads.
  Without a query of its own, Netlify appends the incoming one, and Hyp's can hold
  the buyer's name, email and phone. See deployment.md.

### What a verified success does

In one transaction, in this order:

1. **Seize every painting conditionally**: one statement, `status = 'available'`,
   and the row count says whether we won. **All or nothing**: fewer rows than
   lines rolls everything back.
2. **Only then mark the order paid**, with `paid_at` and the reference.
3. **Then `revalidatePublicSite()`, on the `paid` branch only.** Without it the
   cached homepage and gallery go on offering a sold painting. `alreadyPaid` is a
   refresh that wrote nothing: clearing on it would let anybody reloading a
   confirmation drop the cache for everyone.

- **Do not reuse `markWorkSold` here.** It guards on the channel, not the status.
  On a replay it returns false for a work already sold through this site, which
  read as "did I win" would refund the person who owns the painting.
- **Marking paid is idempotent.** The order row is locked and read first, and that
  check must come before the seizure: by then the paintings belong to this order,
  so the update would match nothing and fire the lost-race branch at the winner.

### When the buyer paid and the painting had gone

- The charge is voided the same day if it can be, and the order becomes
  `cancelled`, **keeping `paid_at`** because money did move. If not, it stays
  `paid` with `refund_due_at`, the artist's cue to refund by hand. The cart is
  left alone, because nothing was sold.
- **A second genuine charge on an order already settled** (same order and total, a
  different `Id`) is voided and the order is left untouched, with no
  `refund_due_at`: the page would then tell the painting's owner that it is
  unavailable. An `Id` equal to the stored one is a refresh and does nothing. If
  the void fails, the log line is the whole record.

### Amounts and language

- **Money crosses this boundary in agorot.** Convert once, in the repository, never
  in a handler. The one exception is the provider's decimal `Amount`, written and
  read back as a pair in `lib/payments/hyp.js` (`toAmountParameter`,
  `parseAmountParameter`), with integer arithmetic both ways.
- **Checkout must capture the language the buyer was reading.** It is required, it
  cannot be recovered later, and the tax invoice depends on it. See i18n.md.
