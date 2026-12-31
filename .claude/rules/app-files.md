---
paths:
  - 'app/**/*.js'
  - 'components/**/*.js'
  - 'lib/**/*.js'
  - 'scripts/**'
  - '{proxy,next.config}.{js,mjs}'
---

# File Map

One line per file: what it owns. **How and why are in each file's own opening comment, so read that before changing it.** A line in bold is a trap the code does not state.
When you add a route, a component or a module, add its line in the same change. Stylesheets sit beside their component and are not listed.

## Root

- `proxy.js`: the locale gate; refuses invalid percent-encoding.
- `next.config.mjs`: every response header, image settings, `agentRules: false`. **Changing `devIndicators` needs a clean restart; an in-place dev restart serves the old one.**
- `netlify.toml`: build command, Node version, secrets-scan exceptions, one static header.
- `.gitattributes`: LF everywhere.

## `lib/`

- `i18n/config.js`: languages, `localeHref`, `replaceLocaleInPath`. `i18n/dictionaries.js`: server-side loader. `i18n/interpolate.js`: placeholders in strings.
- `data/works-repository.js`: every read and write of paintings. `data/orders-repository.js`: pricing, orders, settlement, release. `data/settings-repository.js`: the one settings row, with the business details as a read of their own.
- `data/work-input.js`, `data/settings-input.js`: validation and normalising of the admin's two forms. `data/artworks.js`: seed fixture and shared constants. `data/image-manifest.json`: generated.
- `db.js`: the one connection pool. `format.js`: prices, sizes, dates. `legal-dates.js`: the "last updated" date of each legal page, set by hand. `delivery.js`: methods and fees. `contact.js`: contact details to links. `revalidate.js`: clearing the public caches.
- `sales-mode.js`: contact or online. `search-indexing.js`: the launch switch. `site-url.js`: absolute URLs. `public-routes.js`: what the sitemap offers. `translate.js`: Hebrew to English.
- `image-host.js`: signs an upload, reads it back. `image-host-endpoint.js`: its host only. `image-loader.js`: every delivery URL. `image-widths.js`: every width.
- `auth/password.js`: hashing. **Nothing calls `needsRehash` yet.** `auth/session.js`: the token. `auth/admin-session.js`: the cookie. `auth/admin-guard.js`: the page guard. `auth/admin-users.js`: the credential check. `auth/login-throttle.js`: sign-in limit. `auth/client-ip.js`: the client address.
- `cart/cart-contents.js`: the cart as a value. `cart/cart-cookie.js`: its cookie. `cart/actions.js`: its four actions. `cart/purchase-message.js`: the WhatsApp message for a purchase.
- `checkout/checkout-input.js`: validation. `checkout/actions.js`: the checkout action. `checkout/checkout-throttle.js`: its limit.
- `payments/hyp.js`: signing, VERIFY, voiding. `payments/handle-return.js`: both return routes. `payments/return-throttle.js`: their limit. `payments/hyp-endpoint.js`: Hyp's host only.

## `app/`

- `fonts.js`: the two faces. `robots.js`, `sitemap.js`. `tokens.css`: every design value. `globals.css`: the reset.
- `api/health/route.js`; `api/payments/hyp/return/route.js` and `error/route.js`, both two lines over `handle-return.js`.

**Public, `(site)/[locale]/`.** `layout.js`: the public root layout, `<html lang dir>`, header, footer, cart and fallback providers. **It reads the site settings, so a build against a database without migration 011 fails.**

- `page.js`: home. `gallery/`: every published work, no filter. `art/[slug]/`: one painting, its metadata, breadcrumb and buy bar. `about/`: her story and three works. **Studio footage was tried on About and removed to keep the page simple.** `contact/`: WhatsApp, phone, email, social.
- `cart/`: the whole cart, with no script. `checkout/`: guest checkout, closed in contact mode. `order/[id]/`: what happened to one order.
- `legal/*`: terms, shipping and cancellations (its `#cancel` section is where the footer's link lands), privacy, accessibility. **Terms is the only public page that reads the business details, so a build against a database without migration 017 fails there.**
- `not-found.js`, `error.js`, `[...missing]/`: the public 404, the error page, and every unmatched path.

**Admin, `(admin)/admin/`.** `layout.js`: the admin's root layout. `actions.js`: every admin Server Action. `api/translate/route.js`. `login/`: outside the guard.

- `(guarded)/page.js`: the works list. `works/new/`, `works/[id]/`: the work form. `works/[id]/preview/`, `sale/`, `delete/`. `orders/`, `orders/[id]/`. `settings/`.

**Design system, `(dev)/admin/dev/`.** Its own root layout and one page. Nothing on the site links to it.

- **`font-candidates.js` is temporary. Delete it, and its section in `page.js`, once the artist confirms the heading face.** Its Assistant must match `app/fonts.js` on preloading, or every public page downloads that font twice.
- `page.module.css` mirrors `ButtonLink`'s hover and focus states. Keep them in step.

## `components/`

**`layout/`**: `SiteHeader`, `PrimaryNav`, `NavLabel` (a control's words and hover line), `Wordmark`, `HomeMarkLink`, `LanguageSwitcher`, `CartLink`, `SiteFooter`, `WhatsAppButton` (the floating one), `QuietMotion` (the cards' rise; renders nothing), `AdminShell`, `fallback-context` (gives the 404 and error pages their words).

**`home/`**: `Hero` (poster and line), `HeroVideo` (the loop and its control), `WorksGrid`, `PromisesRow`, `StorySection`.

**`artwork/`**: `BuyBar` (the phone's bar), `MoreWorks`, `buyControls` (data attributes the bars and the WhatsApp button share; **their stylesheets write the names out by hand, so change both**).

**`cart/`**: `CartProvider`, `cart-context`, `CartDrawer`, `CartLine`, `AddToCart` (add and buy now), `PurchaseDialog` and `PurchaseButton` (purchase by contact).

**`checkout/`**: `CheckoutForm`, `CheckoutSummary`.

**`legal/`**: `LegalPage` (the shell and its sections), `LegalDetails` (number, address, phone, email), `CancelContacts` (the prepared cancellation message).

**`admin/`**: `AdminLoginForm`, `AdminWorkForm`, `AdminSettingsForm`, `translated-field` (the translate-and-approve flow, one copy for both forms), `AdminImageUpload` (the main image and the portrait), `AdminAdditionalImages`, `image-upload` (the browser half they share), `unsaved-changes`. **The unsaved-changes warning does not cover the browser's back button: Next gives nothing to intercept.**

**`ui/`**

- Paintings: `ArtworkFrame` (never crops), `ArtworkCard`, `ArtworkWall`, `ArtworkDetail` (the artwork page's whole body, shared with the admin preview), `ArtworkGallery` (a work's images on its page), `ArtworkViewer` (full screen), `viewTrigger`, `lockPageScroll`.
- About a painting: `Price`, `StatusBadge`, `statusPresentation` (the status table), `mediumLabel`, `ArtworkAssurances`, `AskAboutWork`.
- `PortraitFrame`: the artist's photograph, the one still that crops.
- Layout and text: `Container`, `Section`, `SectionHeading`, `SectionLabel`, `ButtonLink`, `StubPage` (no page renders it now; `check:sitemap` knows a stub by it), `FallbackPage`, `SocialLinks`, `WhatsAppIcon`, `InstagramIcon`, `FacebookIcon`.

## `scripts/`

- `generate-image-manifest.mjs`, `generate-dev-placeholders.mjs`.
- `check-contrast`, `check-admin-guard`, `check-sitemap`, `check-image-crop`, `check-page-headings`, `check-locale-strings`: the six guards, see setup.md.
- `create-admin-user.mjs`: the only way an account is created. `seed-local-database.mjs`: local only, and destructive.

## `database/migrations/`

001 works, 002 images, 003 orders, 004 admin users, 005 buyer locale, 006 sign-in limit, 007 order dates, 008 the catalogue as data, 009 delivery, 010 refund due, 011 site settings, 012 per-address limit, 013 checkout limit, 014 payment-return limit, 015 many starred works, 016 additional images, 017 business details.

## `public/`

- `paintings/`: the original files, see images.md. `video/`: studio footage, see images.md. `admin/dev/`: generated swatches.
- `brand/wordmark.svg`: the name as outlines. **Its colour is written in the file because an image cannot read a CSS variable, so it does not follow `--text-primary`.** It is replaced whole when the artist's signature arrives.
