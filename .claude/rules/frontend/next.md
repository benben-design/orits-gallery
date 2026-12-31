---
paths:
  - 'app/**/*.js'
  - 'components/**/*.js'
  - 'lib/revalidate.js'
  - 'next.config.mjs'
  - 'proxy.js'
---

# Next.js Architecture

The owner knows React and is newer to Next. When you use something specific to Next, say so in one line.

## Routing

- Files are `.js`, not `.jsx`. Every public page is under `app/(site)/[locale]/`. The admin is outside it, in Hebrew only.
- **The outer route groups give three separate root layouts.** Each renders its own `<html>`, and there is no `app/layout.js`. Crossing between them is a full page load.
- **`(guarded)` is a group too.** It changes no URL. It separates the pages that need a session from the login page, which must stay outside it or it would redirect to itself.
- **Next 16 calls middleware `proxy`.** The file is `proxy.js`, on the Node runtime. Its matcher excludes `/admin`, `/api`, `/paintings` and files. **A route added outside
  `[locale]` must be excluded there too**, or it redirects into the locale tree and gets a 404.

**Why the admin guard is called per page, not in a layout.** Both were measured:

- **A layout cannot know which page was requested.** `params` is empty for a group, and no header carries the path. It could only send people to the dashboard. The same limit
  is why the header's current-page mark and the WhatsApp button's absence from checkout are read in the browser.
- **When a layout and its page both redirect, the layout wins**, so a layout guard would override a page that knows better.

## Server and client components

- **A server component by default.** `'use client'` marks interaction, kept small and at the leaves, because on a page it drags the whole subtree into the browser.
- **A server component reads the repository directly**, with `await`: no API call, no loading state, and every painting in the HTML that Google and a link preview receive.
- **A grid of paintings is not interactive and must not be a client component.**
- **Never fetch painting data, or load a dictionary, in a client component.** Resolve on the server and pass plain props.
- A client component can wrap server ones: `children` arrives already rendered. That is how `CartProvider` wraps the public layout.
- **Never read a cookie in the public layout.** It makes every public page dynamic. The cart's count is read in the browser for this reason. After a change near there, check the
  build output: the homepage, the gallery and every artwork page must stay static.
- Pass `new Date()` values down as props, as the footer's year is. Never call it in a component's render.

## Caching

Production's database sleeps after a few minutes of quiet, so an uncached visit can pay a wake-up as well as a query.

- **A page that takes only `params` gets `export const revalidate`.**
- **A page that reads `searchParams` renders per request, whatever it declares.** Cache the *data read* instead, with `unstable_cache` in the repository.
- **Never cache a read that something else needs live.** `getGalleryWorks` is a separate cached read, not a cache on `getAllWorks`, which would cache every caller silently. Add a
  read; do not wrap a shared one.
- **Never cache anything the cart or checkout reads.** Their correctness is that every work is read again.
- **Every write invalidates through `lib/revalidate.js`**, never by calling `revalidatePath` or `revalidateTag` directly. There are two caches with two mechanisms, and clearing one
  leaves the site half stale.
- `unstable_cache` survives a server restart in `.next/cache`. A "first" request in a test may be served from an earlier run.

## Hydration

The server and the browser must render the same thing. A warning is a bug. The usual causes: the machine's default locale (use `lib/format.js`), `new Date()` at render, reading
`window` or `document` during render, and branching on the viewport in JavaScript.

## Not found

A `notFound()` thrown by a page escapes server rendering: the status is 404 and the title is set, but the HTML is an empty shell that the client fills in. This is a limit of Next, not a
bug here.

## Links

`next/link` for every internal link, with an href from `localeHref`. A bare `<a>` reloads the page.
**The footer's cancellation link is a plain `<a>` on purpose**: it ends in `#cancel`, and `next/link` scrolls there without moving keyboard focus, and does
nothing on a second press.

Components are grouped by area under `components/`, and each homepage section is its own component.
