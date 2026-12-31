---
paths:
  - 'package.json'
  - 'eslint.config.mjs'
  - 'scripts/check-*.mjs'
  - '**/*.{test,spec}.{js,mjs}'
---

# Testing

There is no test suite. When one is added, the highest-value targets, in order:

1. **The repository layer**: slug lookup in both languages with the URL-encoded Hebrew case, status and category filtering, ordering, and the fallback when nothing is starred.
2. **Availability**: that a work whose status changed cannot be bought.
3. **The money conversion** between agorot and shekels. A pure function, and a mistake prices a painting a hundred times too high with no layer complaining.
4. **The publication filter**: that a draft is absent from every public read, including the sitemap and hreflang, and still reachable in the admin. A leak is silent, and a page test on seeded data
   would miss it.
5. **The image manifest script**: real dimensions for both orientations and both file types.

Locale key parity is already enforced by `npm run check:strings`.

Until then, verification is manual: every page touched, in both languages, right-to-left and left-to-right, on a phone and a desktop width, with no console errors and no hydration warnings.
