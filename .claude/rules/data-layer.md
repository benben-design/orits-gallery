---
paths:
  - 'lib/data/**'
  - 'lib/db.js'
  - 'lib/format.js'
  - 'app/**/works/**'
  - 'app/**/admin/actions.js'
  - 'app/sitemap.js'
  - 'components/admin/{AdminWorkForm,AdminSettingsForm}.js'
  - 'components/legal/**'
  - 'components/layout/SiteFooter.js'
  - 'components/cart/PurchaseDialog.js'
  - 'app/**/legal/**'
  - 'scripts/{seed-local-database,generate-image-manifest}.mjs'
---

# Data Layer

## The rule

`lib/data/works-repository.js` is the **only** module that pages, layouts and components import for painting
data. With `orders-repository.js` and `settings-repository.js` it is one of the **three modules that read and
write the site's data**. All three follow the same rules:

- **Every function is async.**
- **Every function returns plain serializable objects**, never a `pg` row.
- Functions are named in product terms. When a page needs something new, **add a function rather than fetch
  everything and sift in a component.**

## Every read states its scope

A read is public or admin, and the helper that builds the `where` clause **throws if it is not told which**. That
is what stands between a draft and a visitor.

- **Exactly two reads of works are admin-scoped**: `getWorkById` and `getWorksForAdmin`. **Add an admin read rather
  than loosen a public one**: widening one line would publish every draft.
- The admin's preview renders the public page body from an admin-scoped read. One component, two routes, two scopes.

## The business details

The artist's ID number and address are personal, so **`getSiteSettings` does not return them**. The public layout calls it
for every page and passes values to client components, so a field added there reaches the whole site.
`getBusinessDetails` is a read of its own, for the terms page and the admin's settings form only.

- **A link to the terms page carries `prefetch={false}`**, or other pages would download them in advance.
- **A failed save logs the error without its row**: Postgres puts the whole row in a constraint error's detail.

## Money

**The database holds agorot; the interface works in whole shekels.** `toMajorUnits` in the repository converts on the
way out and `validateWorkInput` on the way in, and nothing else does. Divide twice, or not at all, and a price is
wrong a hundredfold while every layer looks fine.

**Everything inside the orders repository is agorot.** It returns the integer to be charged and a copy for printing,
so nothing above it ever does arithmetic with money. A total assembled anywhere else is a bug.

## `lib/data/artworks.js` is not storage

It has two jobs, and deleting it breaks the site:

1. **The seed fixture.** `scripts/seed-local-database.mjs` is the only file outside `lib/data` that may import it.
2. **The shared constants**: `WORK_STATUSES`, `WORK_CATEGORIES`, `IMAGE_TYPES`. Import the first two from the
   repository, which re-exports them. If something needs `IMAGE_TYPES`, re-export it too rather than reach in here.

- **It must load in plain Node**, so its JSON import keeps `with { type: 'json' }`.
- Editing a record changes only what a re-seeded database contains. The site never reads it. Its own header still
  calls it storage, which is stale.
- **Its placeholder values are absurd on purpose. Do not tidy them.**
- **Seeding is destructive.** It upserts every column, so on a database with the real catalogue it replaces it.

## The work record

`id`, `slug`, `title`, `description`, `medium`, `dimensions`, `price { amount, reducedAmount, currency }`, `year`,
`category`, `status`, `saleChannel`, `images`, `featured`, `addedAt`, `publishedAt`, `hasPlaceholderData`.

- **`id` is the uuid.** Nothing may derive an image path from it. It is compared as text, so a malformed id gives a 404
  rather than a type error.
- **`publishedAt` is the only field that answers "is this public".**
- **`saleChannel` is admin-facing only.** Rendering it would publish the artist's sales channels.
- **`medium` is an untranslated key in both languages.** The repository knows nothing about dictionaries;
  `components/ui/mediumLabel.js` turns it into words.
- **When you add a column, add it to `WORK_COLUMNS` and `toWork` in the same change.** A form that cannot see a stored
  value overwrites it with blank the next time anything else is saved. A discount could vanish because she fixed a typo.

## Writing

- **The repository checks neither the caller nor the input.** The action verifies the session, and
  `lib/data/work-input.js` validates. A slug collision is the exception, since only the database can know:
  `DuplicateSlugError` names the language.
- **`createWork` and `updateWork` write a work and its images in one transaction.** Two writes cannot promise that both
  happened, and she would be told a painting was saved whose photograph was dropped.
- **Images are deleted, then inserted**, because the unique indexes refuse the other order. `setMainImage` needs its
  transaction for the same reason.
- Image dimensions come from the host's own answer, never from a browser.
- **`deleteWork` deletes only the row**, and the schema cascades to its images. An ordered work comes back as
  `WorkHasOrdersError`, from the constraint. Never check first: that is a race, and a second home for the rule.
- **Saving a published work keeps its original publication date. Unpublishing destroys it**, so a republished work gets a
  new one. Keeping it needs another column; decide whether that matters before building it.
- Refusing to change a published slug is the action's job. The repository writes what it is given.
