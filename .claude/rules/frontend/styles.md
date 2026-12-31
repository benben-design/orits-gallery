---
paths:
  - '**/*.css'
  - 'components/{ui,home,layout,artwork}/**'
  - 'app/fonts.js'
  - 'app/**/admin/dev/**'
  - 'scripts/check-contrast.mjs'
---

# Styles

## The aesthetic: a gallery wall

Warm neutral ground, generous space, quiet type, few borders. The paintings are highly saturated and the site must not compete with them.

**There is exactly one accent: `--accent`, a deep terracotta, for interactive things and nothing else.** No second accent, and no decorative use: a hue used
as ornament beside one of these paintings fights it, and the painting loses. A brand's own colour in the chrome is a second accent too.

**Nothing is told apart by hue alone.** A sale status, a rejected field, a payment that failed and a save that worked are all said in words and form, with a border or a strike. The
accent never means "status", and there is no success or error colour.

## The palette

Defined in `app/tokens.css`, each value with its measured contrast. One light theme, no dark mode.

- `--surface-wall` is the page. `--surface-mat` is a board or panel. `--surface-sunk` is an inset area such as the footer.
- `--surface-tint` and `--surface-band` are the two clays, **backgrounds only, never text**. The band is the header's ground.
- `--surface-viewer` is the full-screen view, **the one dark surface**. It is neutral on purpose, because a warm dark shifts how the eye reads colour, and
  never `#000`. **The accent does not appear on it** (2.73:1); the focus ring is redrawn there.
- `--text-primary` is a warm near-black, never `#000`.

**The rules that get broken:**

1. **Only `--accent` may carry terracotta text.** A softer one looks better alone and fails AA on the wall.
2. **On `--surface-tint`, text is `--text-primary` or `--status-sold-text`.** `--text-muted` there is 4.46:1 and forbidden.
3. **Inside the header, `--text-muted`, `--line` and `--line-strong` are redefined**, once, in `SiteHeader.module.css`, because their values assume the wall.
   Terracotta text on the band fails; the current page is marked there with an accent hairline.
4. **A painting is never cropped.** See images.md.

Run `npm run check:contrast` after touching a colour. It asserts the forbidden pairings as well as the permitted ones.

## Tokens

**Never write a raw colour or a magic pixel value in a component.** If a value is missing, add a token.

- **The reading scale:** 17px on a phone and 18px from 48rem, and **nothing a visitor reads is below 14px**. The steps moved together; raising one alone
  leaves card titles smaller than the paragraphs under them.
- **The header holds its own sizes**, `--text-nav` and `--text-nav-count`. **Never point a header word at a reading step.** Every word in it is set one way,
  Assistant Light in full ink: two sizes or two inks either side of a centred mark read as lopsided.
- **Vertical rhythm has three steps**, and only `Section` spends them: tight for things that belong together, standard, and generous before a change of subject.
  The larger values need a tall screen as well as a wide one.
- **A short screen is its own case**, at `max-height: 31.25rem`: a phone on its side. Test height, never orientation alone, so a tablet keeps its layout.
- **Safe areas are live.** `--page-gutter` already clears a notch, so a Container needs nothing. Anything fixed or full-bleed carries its own
  `env(safe-area-inset-*)`.
- **Three content widths, and the wrong one is the usual mistake.** `--page-max` is the page frame, `--measure` is prose, and `--measure-list` is a list with a
  picture in each row, the cart. At full width the cart's remove control sat far from the painting it removes.
- **Three shadows, one ink.** The drawer's has no direction, so it reads the same from either edge.
- **Nothing is rounder than 4px**, except `--radius-round`, for the floating contact button: a disc is a different object, not a soft corner.
- **Two values depend on direction, because no logical property exists for them**: `--drawer-hidden-shift` and `--origin-inline-start`. Set each for `ltr` as well
  as `rtl`, or an English fragment in a Hebrew page inherits the wrong edge.
- **The stacking order:** header 20, the phone's buy bar and cart total bar 25, the WhatsApp button 30, the dimmed strip beside the drawer 99, the drawer and the
  skip link 100. A dialog is in the top layer. A new layer says where it sits among these.

## Headings

**A heading stands on its own.** Small labels above section headings were removed as template chrome. Only About keeps one, above the artist's name, where the name
alone would not say what the page is.

## Motion

One moment: painting cards hang themselves as they scroll into view, and on a device that hovers the painting lifts slightly.

- **Never hide content in CSS that a script has to reveal.** A page whose script fails would be blank. Everything is rendered in its final state, and the rise is
  switched on after hydration.
- All movement sits behind `prefers-reduced-motion: no-preference`.
- **Do not bring back section reveals or paintings that fade in as they load.** With this much space they made scrolling feel empty.
- The hovered board's contour is a spread shadow, not a border: Chrome rounds a border to whole device pixels and left a gap.

## Buttons

Three steps of emphasis, and a new button picks one:

- `ButtonLink`'s **outline**: "see more of this".
- **Filled `--accent`**: "this is the thing to do here". **Never more than one in view.**
- **`--surface-tint` with a `--line-strong` hairline**: the second option beside a filled one. The fill is only 1.11:1 against the wall, so **the hairline is what makes
  it a button.** The clay is also the sold badge's colour: see commerce.md.

Every filled control darkens under the pointer by a matched step. One that does not respond beside one that does reads as broken.

## The cart drawer

From 40rem it has **no overlay**: the page beside it stays usable, so it is not a modal. Below 40rem it is a panel over a dimmed, locked page.
**While it covers the page, Tab goes round inside it**; beside a usable page it does not hold focus. It is pinned with
`inset-inline-end`, so one rule opens it from the correct side in both languages.

## Component styles

- One `*.module.css` beside each component. No global class names, no framework, no component library, no CSS-in-JS. `app/globals.css` is the reset and base elements.
- **The reset clears `fieldset` and `legend` on purpose.** The browser's default is a bevelled box that reads like a design. A fieldset that wants a border says so.
- **What takes focus must not rest behind something fixed.** The header and the floating button set `scroll-padding` for the two edges; a new fixed bar adds its own height there.
- Logical properties always. A rule written with `margin-left` looks right in English and wrong in Hebrew. See i18n.md.
- **Mobile first, and responsive in CSS only**, never by measuring the viewport in JavaScript. Most visitors arrive on a phone from Instagram or WhatsApp.

## Typography

**Two faces at most: Heebo for headings, Assistant for body.** Heebo is waiting for the artist's confirmation, and the comparison at `/admin/dev` stays until she gives it.
A face that renders Hebrew badly is disqualified, however it looks in English. **The header's brush name is a drawing**, an SVG, not a third face. Set no other text in a
brush or script.

- **The display face is never preloaded.** It put its files ahead of the first painting on a phone. Load only the weights in use.
- **Ask for a weight by role**: `--weight-hero`, `--weight-heading` or `--weight-title`, never a raw number. A painting's title is a title wherever it appears.
- **Hebrew gets no weight step of its own.** Heebo's two scripts were measured and match. Measure the next face the same way before assuming either.

| Token | Phone | From 48rem | Used by |
|---|---|---|---|
| `--text-hero` | 30 at 375 | up to 48 | the homepage line, one line at 375 in both languages |
| `--text-page` | 28 | 28 | a page's own heading; the artwork title from 60rem |
| `--text-section` | 24 | 24 | a heading inside a page; **the artwork title below 60rem** |
| `--text-title` | 18 | 20 | a painting's title on a card |
| `--text-detail` | 16 | 18 | a card's medium, size and price |

Small desktop headings are the artist's call. The card sizes are for cards only. Her name on About stays the largest type on the site.

- **An artwork title must fit one line at 360px**, or it pushes "add to cart" under the WhatsApp button. **Up to 24 characters in Hebrew and 23 in English can be trusted to
  fit.** Width decides, not count, so check anything longer on a 360px phone. Six published titles wrap there: "השביל המתפתל בדרך אל הכפר", "לשתות לחיים עם כוס יין
  אדום", "Cloudbreak Over Turquoise Water", "A Sailboat in a Coastal Town", "Autumn Beyond the Window", and "Radiant Sunset Over Quiet Waters" /
  "שקיעה זוהרת מעל מים שקטים".
- **Hebrew running text sets tighter**, 1.55 rather than 1.65, keyed on language and not on direction. The artwork page's phone stack is 8px shorter in Hebrew for that reason:
  `--plate-stack` keeps "add to cart" clear of the WhatsApp button.
- **No spaced capitals on the public site.** Hebrew has none, so English alone would speak in a second voice. Write sentence case in `en.json`; do not reach for `text-transform`.
- Long prose takes `--measure-prose`. Short text sets `text-wrap: pretty`, and card titles `balance`.
