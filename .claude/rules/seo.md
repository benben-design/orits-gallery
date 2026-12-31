---
paths:
  - 'app/*site*/**/page.js'
  - 'app/{sitemap,robots}.js'
  - 'lib/{public-routes,search-indexing,site-url,image-loader}.js'
  - 'scripts/check-sitemap.mjs'
---

# SEO & Sharing

These pages are shared in WhatsApp and found in Google. `lib/site-url.js` is the only reader of `NEXT_PUBLIC_SITE_URL` and the only place a path becomes
absolute.

**Until launch the whole site is blocked from search** by one switch. See deployment.md. What follows describes the site after launch.

## Metadata

- Every public page has its own title and description, from the dictionary. Never hardcoded, never one default reused everywhere.
- An artwork page uses her own description, and falls back to `artwork.shareDescription` while a record is placeholder data: a preview is what a
  stranger sees before deciding whether to open the link.
- **Metadata runs even when the page returns a 404.** A slug that resolves to nothing, a guessed draft included, must be answered without saying that a
  work exists. It gets the same title, body and status as any unknown path.

## Share images

- **The share image of an artwork page is the painting itself, whole.** We never crop it to a platform's 1200×630; what a platform does in its own card is
  its business. A generated card with the painting letterboxed was rejected: mostly empty mat, and cropped again by square previews. Build it only if
  previews look wrong with the final photography.
- **They exist only on artwork pages. Every other public page still needs one.** This is planned work, not a dropped rule: each public page needs a
  sensible image, and the homepage should use the newest starred work.
- A work with no photograph ships no image, never a stand-in.
- **A JPEG, at most 1200 wide**, by the address's extension. A crawler does not negotiate formats, and WhatsApp drops a heavy preview. See images.md before
  changing the transformation. The declared width and height are those of the served file.
- `absoluteUrl` must leave an already-absolute URL alone: a hosted image is one.

## hreflang

Pairs must be reciprocal, and an artwork's other slug is resolved through the repository. **A wrong hreflang is worse than none.** Only the artwork page
declares them today; the sitemap declares them for every page. The others need them page by page, because a layout cannot know which page was requested.

## Sitemap and robots

- **Generated from the locale list and the repositories, never kept by hand**, and it never spells out a language.
- **Only pages that exist.** A stub indexed early is expensive to undo. Every public page is exactly one of three things in `lib/public-routes.js` and on
  disk: a stub, a declared exclusion, or listed. `npm run check:sitemap` holds that in both directions. No page is a stub today.
- **The terms page is excluded for good**, after launch too, because it carries the artist's ID number and address. It says `noindex` itself and is **not named in
  robots.txt**: a crawler told not to fetch it never reads the `noindex`, and the line would advertise the address. The other three legal pages are listed.
- **About and contact are conditional.** With nothing filled in, each marks itself `noindex` and leaves the sitemap by the same test.
- **The purchase flow is excluded on purpose**, and each of its pages says `noindex`. Being out of a sitemap does not stop a page being found.
- **Published works only**, here, in hreflang and on every public surface.
- `robots` disallows `/admin`, and an `X-Robots-Tag` header sits beside it, declared in `next.config.mjs`. Keep both.

## Rendering

Public pages are server-rendered or static. **A painting that appears only after JavaScript is one Google and a link preview cannot see.** Artwork routes
generate their params from the repository.

## Structured data

Not built. An artwork page should describe itself as a product. Availability must be the real status, the price must be the one that would be charged,
a reduced one included, and it must go through the one conversion from agorot.

## Slugs are permanent

Once a work is published its slug never changes in either language: that breaks every shared link and discards its search history. If a title must change, the
slug stays. If a slug truly must, add a redirect.
