---
paths:
  - 'components/ui/{Artwork,Portrait}*'
  - 'components/admin/{AdminImageUpload,AdminAdditionalImages,image-upload}*'
  - 'components/home/{Hero,HeroVideo,StorySection,WorksGrid}.*'
  - 'components/cart/CartLine.*'
  - 'lib/image-*'
  - 'lib/data/image-manifest.json'
  - 'next.config.mjs'
  - 'public/{paintings,video,brand}/**'
  - 'scripts/{check-image-crop,generate-image-manifest}.mjs'
  - 'app/**/art/**'
---

# Images

The paintings are the product. Everything here is a functional requirement.

## Never crop a painting

The hardest rule in the repo. The works have wildly mixed ratios, and always will.

- A painting is **fitted** at its own ratio and centred. **`object-fit: cover` on a painting is a bug.** So is one shared
  `aspect-ratio` forced on the image, and so is any crop at the image host.
- The space around a fitted painting is the mat. It is part of the design, not leftover room.
- **The painting's box is computed and reserved before the file arrives** (`--painting-ratio`). **Do not go back to
  `width: auto` on the image**: it is 0×0 until it loads, a layout shift of 0.19 on the artwork page.
  So `sizes` is a download hint only. **The comment on `mainImageSizes` in `ArtworkDetail.js` that says it decides the
  layout is stale.**
- **The mat stays out of normal flow.** In flow, the image's height beats the frame's ratio and the cards go ragged. It
  does not look wrong until it is measured.

`components/ui/ArtworkFrame.js` owns this, and it has no cropping mode.

## The wall, and the one list that is not on it

The gallery, the homepage, About and "more works" hang on the wall (`ArtworkWall`): each painting at its own ratio, the full
width of its column, on a thin board.

- **Rows do not line up, on purpose.** The columns are filled on the server from the known ratios. CSS columns were tried and
  ended up to 500px apart. No script moves a card after it is drawn.
- **The cart is the only list in the shared 4:5 box**, because it is read line by line against its prices.

## The mount

**A painting must never meet the warm wall at small scale without separation.** Many small works, warm on warm, each need an
edge. The board gives it (only 1.179:1), and the shadow does the rest.

**`ArtworkFrame`'s `bare` tone belongs to the artwork page's one large work and to nothing else.** With no mount the shadow is
the only separation, so `bare` must carry `--shadow-frame-bare`. The smaller images on that page keep a board.

## What may be cropped

- **Footage of the artist may be.** The hero is documentary, not a work anyone is buying. **The distinction is the work, not the
  medium**: a painting shown as video is still never cropped.
- **The artist's portrait fills its slot**, 4:5, anchored to the top so her face is never cut. In a mat it read as a painting
  *of* her: do not put it back. It has its own component, `PortraitFrame`, because a cropping mode inside `ArtworkFrame` would be
  one prop away from a painting. The crop is CSS only; the file is delivered whole. The admin's thumbnail shows the whole file.

## No badge is ever overlaid on a painting

Status lives in the caption, beside the price. This was tried and rejected: a corner badge lands on every portrait work, and a
label over a painting cheapens it.

## Dimensions are read, never typed

The layout needs real pixel sizes to reserve the box. After changing anything in `public/paintings/`, run
`npm run images:manifest`. A build runs it too; the dev server uses the old one.

**Which source wins is decided per image, by its reference.** One that begins with a slash is in the repository and reads the
manifest. Anything else is hosted and reads `work_images`. A global rule would throw on the first hosted image and take the
gallery down with it. A local reference with no manifest entry throws, and should: the file is missing.

**Nothing may derive an image path from a work's id.** Read `image_ref`.

The files in `public/paintings/` stay: they are the manifest's source and the fallback. `two-pears` is still served from there,
because the artist's own copy is smaller. **Do not design around soft images.** Build for large, sharp ones.

## More than one image

Up to three beside the main one, as type `additional`, in the order she added them. `detail` and `in-situ` remain in the model,
unused, because the admin does not ask which is which. The grid, the cards and the share image use the main image only.

## Delivery

`lib/image-loader.js` decides **per image** who resizes it: the host for a hosted image, by a transformation in its URL; Next's own
optimiser for a local file.

- **It is a loader file, not a `loader` prop.** A function prop would make `ArtworkFrame` a client component, and the gallery grid
  with it.
- **`images.loader` stays at its default.** `'custom'` makes `/_next/image` a 404 and breaks every local file.
- **There is no `remotePatterns`, on purpose.** A hosted image that fell through to Next's optimiser would then cost money quietly.
  Without it, it throws.
- Always `next/image`, with a real width and height. The first image a screen shows is `priority`, and nothing below the fold is
  eager.

### No transformation may crop

**`c_limit`, width only, never a height.** `c_fill`, `c_crop`, `c_thumb`, `c_lfill` and `c_fill_pad` discard pixels, and `c_pad` adds a
border. Everywhere else a crop can be seen. Here the host would return cropped files into a layout that looks perfect.
`npm run check:crop` exists for this one rule.

### Every transformation this site asks the host for

The complete list, for Cloudinary's **strict transformations** setting. Both are built in `lib/image-loader.js`.

| Where | Transformation | Widths |
|---|---|---|
| Every hosted image (the loader) | `f_auto,q_auto:good,c_limit,w_<width>` | every width in `lib/image-widths.js`: 160, 240, 320, 420, 540, 640, 680, 828, 1080, 1280, 1600, 1920, 2560 |
| The artwork page's share image (`shareImageFor`) | `q_auto,c_limit,w_1200`, on an address ending `.jpg` | 1200 |

- **The host counts an address's extension as part of the transformation.** The share address is rewritten to end in `.jpg` so it is
  one entry whatever was uploaded. **Do not put a format parameter back into it.**
- **A new width, a `quality` prop or a third transformation must be allowed at Cloudinary before the deploy that uses it.** With strict
  on, a refused width is a 404: **a blank painting, no fallback**, and nothing in the build or in `check:crop` sees it. In this order:
  1. Switch strict transformations off.
  2. Request each new width once, on any hosted painting.
  3. Allow each one: **Image → Manage Transformations → Log**, then ⋮ → *Allowed for strict transformations*.
  4. Switch strict back on, then deploy.
  5. Update the table above in the same change. A removed width needs nothing.

### The full-screen view

It asks for **the smallest listed width at or above the original's**. The original's own width cannot be named, since only listed widths
are allowed, and capping below it would throw away part of the photograph. It never draws a painting larger than its file.

## How a photograph gets here

- **The file never passes through our server.** The browser posts it to the host under a signature, and the server reads the asset back and
  stores what the host says. See security.md.
- **On the edit page a main image is saved the moment it uploads. On the create page it waits for the form**, because there is no work yet.
  The panel must say which. Additional images are always saved with the form.
- **Dragging is an addition, never the only route.** It does not exist from a keyboard or on a phone.
- **JPG, PNG, WebP and HEIC only.** HEIC displays everywhere because neither delivery address hands over the original.
- **Over 10MB or 25 megapixels is refused in the browser, before sending.** Those are the host's free-plan limits. Otherwise she waits out an
  upload to be told no, in English, by another company.
- **Replacing an image replaces the row and leaves the old file on the host.** Deleting it from a save path is a half-succeeded save waiting to
  happen.
- **The portrait uploads into its own folder, `orit-site`.** The planned automation turns a file in `orit-works` into a draft painting.

## Alt text

Bilingual, and it describes the painting. `alt_he` and `alt_en` are optional, and null means "derive it from the title". Neither an upload nor
the database fills them in, since that would put a phrase nobody wrote outside the locale files. The repository does not read them yet, and the
admin has no field for them.

## Video

- **The artist's phone shoots HDR (HLG), and every export must reach the site as BT.709 SDR.** A browser converts HLG one way when paused and
  another when playing, so the loop looks washed out beside its own poster. Re-tagging is wrong, because the data really is HLG, and no ffmpeg
  tone map matched. What worked was capturing each frame as the browser decodes it and re-encoding.
- **The poster is a frame of the loop, and the colour reference it is measured against.** Regenerate it only when the footage is replaced. Name
  them as a pair: `hero-<subject>-loop.mp4` and `hero-<subject>-poster.jpg`.
- The sources are shot vertically, so every crop is at most 1080px wide. That is why a full-bleed hero was rejected.
- Unreferenced files in `public/video/`: `wide-4x3-slow50.mp4` waits to be removed, the `lake-*` files wait for a decision, and
  `story-roses-loop.mp4` is staged for the story section.
