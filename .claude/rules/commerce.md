---
paths:
  - 'components/{cart,checkout,artwork,legal}/**'
  - 'components/layout/SiteFooter.*'
  - 'lib/{cart,checkout,payments}/**'
  - 'lib/{sales-mode,delivery,contact,legal-dates}.js'
  - 'lib/data/{orders-repository,works-repository,work-input,settings-repository,settings-input}.js'
  - 'app/**/{cart,checkout,order,orders,sale,delete,legal,settings}/**'
  - 'app/**/admin/actions.js'
  - 'app/**/art/**'
  - 'app/**/works/**'
  - 'components/admin/{AdminWorkForm,AdminSettingsForm}.*'
  - 'components/home/PromisesRow.*'
  - 'components/ui/{Price,StatusBadge,ArtworkAssurances,AskAboutWork,ArtworkDetail}.*'
  - 'components/ui/statusPresentation.js'
  - 'lib/i18n/locales/*.json'
---

# Commerce

## Every painting is a one-off

No quantity selector, no "3 left", no restock. One record, one object, one buyer.
That fact is behind every rule below.

## Status is a field, not a boolean

`available` · `reserved` · `sold` · `not-for-sale`. A boolean cannot express a work
on hold, one the artist is keeping, or one sold elsewhere. Never reduce it to one,
in the interface either.

A work also records **which channel it sold through**: `this-site`, `under1000` or
`elsewhere`.

- **The channel belongs to the sold status.** The form asks for it only once "sold"
  is chosen. The database deliberately does not tie the two columns, so a work can
  be edited in either order.
- **`this-site` is written by checkout, never by hand**, because it is a claim that
  an order exists. The admin offers `under1000` first, the sale the site cannot
  see, then `elsewhere`. A work already carrying `this-site` keeps it through an
  edit.

## Status does not control visibility

**Publication is a separate axis.** `published_at` null is a **draft**, and a draft
may hold any of the four statuses, so nothing may infer visibility from `status`.
It is not a fifth status: "sold but not yet published" is a real state.

**A work cannot be published without a main image**, or a stranger meets an empty
frame. **The rule is about the act of publishing, not about being published**:
saving a work that is already public is never refused, on any field. A validation
that arrives after the data must apply to the transition, or it stops her fixing a
typo on an old record. A new work may be created already published if its
photograph comes with it; when it is refused, nothing is saved and the message
says so.

**A record created automatically is never public.** Any import creates a draft. The
planned automation is: a file lands in a folder, a draft appears with the image
attached, she fills it in and publishes. **Never folder-to-live**: a folder holds
duplicates, wrong crops and screenshots.

## A discount is a price, not a status

A work may carry an optional reduced price and is **still `available`**. Absent is
null, never zero, which would be a free painting.

**How a reduced price is shown publicly is undecided, and the site would disagree
with itself today.** The cart's total charges the reduced price
(`chargeableAmount`), while `Price.js` prints the regular one. It is dormant only
because no work carries a discount. **Settle it before one does.** Whatever is
chosen must not rest on colour alone.

## The four presentations

| Status | Badge | Price | Buyable |
|---|---|---|---|
| `available` | none | plain | **yes** |
| `reserved` | on the clay tint | plain | no |
| `sold` | on the sold tokens | struck through | no |
| `not-for-sale` | none | replaced by the words | no |

- **None is carried by colour alone**, so status survives colour blindness and a
  screenshot. The strike is what separates sold from reserved.
- Sold works stay on display: they are evidence of demand.
- The table is `components/ui/statusPresentation.js`, read by the badge, the price
  and the cart so they cannot disagree. **Add a status there, never in a
  component.** A fifth status is a migration and a decision about buying.
- `reserved` is not buyable: a second buyer queued behind one is another way into a
  double sale. **An unknown status is not buyable either.**

## The double-sale problem

The artist also sells elsewhere, so a painting can go without the site knowing.
Taking money for something that no longer exists is the worst failure this product
has. All of these are required:

1. **Checkout re-verifies at the moment of payment, by one conditional write.** The
   statement that marks a work sold requires it to be available, so there is no
   window between checking and acting. All or nothing across the cart. The losing
   side is in api.md.
2. **A cart is a wish, not a hold.** The cookie holds work ids and nothing else, so
   there is no stale copy to trust. Every surface re-reads every work each time it
   is drawn, and again on add. A work that can no longer be bought keeps its line,
   says so, and is left out of the total. An id that no longer resolves is a count
   with one control that clears it.
3. **Marking a work sold is the most prominent action in the admin**, one click from
   the works list. The site only knows what it is told, so if she has to hunt for
   it the site sells air.
   - It is **its own page**, because a page can name the painting first, and on a
     phone the next row is one mis-tap away.
   - It **must not go through the edit form**, which will not save while a
     translation is unapproved. A sale at a fair must not be blocked by an English
     description nobody has read.

**The way back is the same shape.** The same page returns a sold work to sale. It
clears the channel in the same statement, because status and channel are one fact.
It returns to `available`, never to a guessed earlier status. **A sale through this
site is refused there, not confirmed harder**: undoing it would claim that money
went back. The refusal is a `where` clause, not a read followed by a decision.

### No reservation during checkout

**Checkout never writes `reserved`.** That status is a human one, set when somebody
tells her they are taking a painting.

Holding a work while a buyer pays was rejected. It needs a timer, an expiry and a
sweep: **three failure modes, each able to strand a live painting off sale with
nothing announcing it**, to prevent a race that is rare at this volume. A second
buyer who pays is a refund and an apology: visible and recoverable.

## Purchase by contact: the live mode

`SALES_MODE` (`lib/sales-mode.js`) is `contact` unless it is exactly `online`. It is
**never inferred from the payment keys**: test keys in an environment must not open
a checkout. In contact mode:

- **Checkout is closed on the server, not only hidden.** The page redirects to the
  cart, and `submitCheckout` refuses in its first statement, before the throttle,
  the order row or Hyp.
- The cart and the drawer are unchanged. Their purchase control and "buy now" open
  `PurchaseDialog`, with a line under the total saying that a purchase is arranged
  with the artist.
- **The dialog lists only what the total counts.** A painting that sold in the
  meantime is neither shown nor named, because she must never be asked for one that
  is gone. With nothing buyable there is no purchase control. "Buy now" shows its
  one painting and leaves the cart untouched.
- **WhatsApp first, and the only filled accent**, with a message naming each
  painting with its link and the total. Phone and email follow when set. Instagram
  and Facebook are left out on purpose: this dialog is for buying.
- **A quiet line links to the terms and the privacy policy**, in a new tab so that the
  dialog is not lost.
- **Nothing is recorded.** No order, no reservation. Marking the painting sold is
  hers, as for a sale at a fair.

## The buy controls

- **"Buy now" carries one painting**, as `/checkout?work=<id>`, and the cart is
  neither read nor altered. A link rather than a second cookie: nothing expires or
  needs reconciling, and it survives the back button.
- **Payment that is not configured is an absent form with a sentence**, never a
  control that dies under a finger.
- **"Buy now" is the clay tint with a hairline, not a dark fill.** Against the wall
  the accent measures 5.43:1 and a dark fill 12.01:1, so a dark second button would
  be more than twice as loud as the first.
- **The clay is also the sold badge's colour.** A page can show both, a badge in the
  price row and the WhatsApp button below, and form tells them apart. If a change
  makes them the same size or shape, give the button another fill.
- **The four assurances sit directly below the buttons, never between a buyer and
  the button.** The delivery line reads the site settings, so it cannot disagree
  with the total at checkout. **The fourth follows `SALES_MODE`**: "secure payment"
  only when payment is online, and otherwise that the purchase is arranged personally.
- **On a work that cannot be bought, the question to the artist is the page's
  action**, with a sentence true of its status: sold is gone, reserved may come
  free, not-for-sale never was.
- **Say "14 days to cancel", never "to return".** Cancelling is the right the law
  gives. The homepage's fourth promise is "directly from the artist".
- The floating WhatsApp button is absent from checkout: nothing bright belongs
  beside the control that confirms a charge.

A stranger is being asked for a large sum by a site they have never heard of.
Pricing, availability and visible policies are product surface, not decoration.

## What checkout does, in order

1. Validate what was typed. Error codes, never sentences.
2. **Re-verify every painting and write a `pending` order in one transaction**, with
   the works locked `for update`.
3. Only then ask Hyp to sign a payment page.
4. Redirect the buyer to it.

- **The order must exist before the buyer reaches payment.** With no webhook and no
  status query, a payment that names no order is unrecoverable.
- Nothing is reserved or sold at this point.
- **A painting that has gone stops checkout and is named by its title**, on the page
  and again on submit.
- **Starting a checkout does not clear the cart.** Nothing has been paid for.
- **A buyer is never charged an amount they were not shown.** The form sends the
  total on screen, and if it differs from the one just computed, checkout rolls back
  before an order or a call to Hyp exists and shows the new figures. It compares the
  whole total, not only the fee. The browser's figure is only ever compared.
- Checkout is guest checkout. There are no buyer accounts.

## Israeli consumer law

Legal requirements, not courtesies:

- **14-day cancellation** (חוק הגנת הצרכן), stated plainly and not buried. The longer
  period for some buyers belongs on the cancellation page, not on the homepage.
- **"Cancel a purchase" is a visible footer link on every page.** It leads to a
  prepared message, WhatsApp or email, and the phone. **Not a form**: a form would make
  the site store buyers' details, and the privacy policy says that it does not.
- **The legal text states facts about this code.** Online payment, a contact form,
  analytics or another cookie means rewriting the terms and the privacy policy in the
  same change. A changed text gets a new date in `lib/legal-dates.js`: the day it goes
  live.
- **The accessibility statement claims only what was checked**, and names Israeli
  Standard 5568 AA as a target. She is a contact person, not an accessibility
  coordinator. No overlay widget.
- **Terms** (תקנון), a **shipping and cancellation policy**, and a **privacy policy**
  as real pages, linked from the footer.
- **An accessibility statement** (הצהרת נגישות), and a site that really is
  accessible. This is enforced in Israel for commercial sites.
- **A tax invoice** (חשבונית מס) per order, **issued by the artist by hand. That is
  the decision for v1**, not a gap: the volume does not justify automating it, and
  Hyp Pay does not issue one. Nothing here generates, numbers or sends an invoice.
  What the site owes that task is the order, its total and the buyer's language.
  Automating it later means connecting an invoicing service, not changing the payment
  flow.

## Orders

An order says what was true when money moved.

- **A line has no quantity, and adding one would be a bug.** The same work cannot
  appear twice in one order.
- **An ordered work cannot be deleted.** Out of sight means unpublished. The admin
  explains it in plain Hebrew, by catching the database's refusal rather than
  checking first, so the rule has one home.
- **A line's price is copied at purchase**, never read back off the work.
- **The buyer's language is recorded**, required and never inferred.

`pending` · `paid` · `shipped` · `delivered` · `cancelled` · `refunded`

- **`delivered` exists because the 14-day window runs from receipt.** Counting from
  dispatch would shorten the buyer's rights. It also gives `shipped` somewhere to
  end, or "still on the way" would list everything ever sent.
- **Every status carries the date it happened, enforced forwards.** `refunded` still
  needs `paid_at`: a refund does not erase the payment.
- **Two exits are unconstrained on purpose.** A cancelled order may or may not have
  been paid, and a refunded one may or may not have shipped. **Enforce what is
  unrecoverable if lost; stay silent where the provider or the business may be
  right.** That is also why `works.sale_channel` is not tied to `sold` while these
  dates are tied to their status: a channel can be typed again, a lost payment date
  is gone.
- **We charge directly (Hyp's J2), not authorize-then-capture (J5, J4).** J2 is what a
  terminal does by default, and we build against the defaults. Capture stays a possible
  improvement if the race ever proves real, because it can confirm the painting is still
  available before the money is taken.
- **An order never marked received has no computable window.** Never invent a
  default date: it would be believed and counted from.

**The orders list is the artist's only notification of a sale.** It surfaces three
things no constraint can: orders **pending for over an hour** (check the Hyp
console), an **owed refund**, and a **dispatch not confirmed after seven days**. It
is seven and not zero because a block listing every parcel sent this morning is a
block she stops reading.

### Closing an order

- **Cancelling, refunding and recording an owed refund as paid each ask first**, in a
  plain `<details>` that works with no script. Moving an order forward stays one
  press.
- **The question says how many paintings go back**, computed by the same rule the
  action uses (`holdsStock` and `RELEASABLE_WORKS`, one string for both), so the
  sentence cannot promise what the action will not do.
- **Paintings go back to draft, not on sale**, and the channel is cleared. A refund
  must not silently re-list a painting; publishing it again is her decision.
- **An order that owes a refund releases nothing.** Its painting belongs to the buyer
  who won the race.
- **An order releases only the paintings it holds.** A line says what was asked for,
  and somebody else may own the painting since. All three must be true:
  1. The order held stock: it was `paid`, `shipped` or `delivered`, and owes no
     refund. **A pending order holds nothing.**
  2. The painting is sold through this site.
  3. No other paid, shipped or delivered order took it later. **An order that lost
     the race does not count**, though its `paid_at` is later than the winner's.
     Counting it would block the winner's own refund.
- **Derived, not recorded.** No column names the order that sold a painting. The rule
  is decided inside the statement that releases.

## Delivery

| Method | Cost | Address | Completes |
|---|---|---|---|
| `shipping` | a flat rate anywhere in Israel, from the site settings | required | `paid` → `shipped` → `delivered` |
| `self-pickup` | free | **none at all** | `paid` → `delivered`, in one act |

- **Flat on purpose.** A zone table is a pricing model she would have to maintain.
- **The fee charged is stored on the order and never recomputed.** The rate lives only
  in `site_settings.shipping_fee_agorot`; `orders.delivery_fee_agorot` says what a
  buyer paid. Never derive one from the other.
- **Switching pickup off narrows what is offered, never what is stored.** An old
  pickup order is still a pickup order.
- **A pickup order has no address**: not an empty one, and not the studio's. It never
  ships, so it carries no dispatch date. `delivered_at` is the moment she hands the
  painting over, and it starts the 14-day window.
- Free pickup is enforced by the database. The shipping rate is not pinned there: that
  would put today's price list in the schema and rule out a free-shipping promotion.

## Money handling

An amount plus a currency, never a formatted string and never a float. Whole
**agorot** in the database, converted in the repository in exactly one place. See
data-layer.md.
