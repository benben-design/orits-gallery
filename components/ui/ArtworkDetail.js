import { Fragment } from 'react';
import ArtworkFrame from './ArtworkFrame';
import StatusBadge from './StatusBadge';
import Price from './Price';
import { Maximize2 } from 'lucide-react';
import AddToCart from '@/components/cart/AddToCart';
import ArtworkViewer from './ArtworkViewer';
import { VIEW_INDEX_ATTRIBUTE } from './viewTrigger';
import ArtworkAssurances from './ArtworkAssurances';
import { isOnlinePaymentEnabled } from '@/lib/sales-mode';
import ArtworkGallery from './ArtworkGallery';
import AskAboutWork from './AskAboutWork';
import { getStatusPresentation, isBuyable } from './statusPresentation';
import { mediumLabel } from './mediumLabel';
import { interpolate } from '@/lib/i18n/interpolate';
import { formatDimensions } from '@/lib/format';
import styles from './ArtworkDetail.module.css';

/**
 * One painting, large, beside the label that names it.
 *
 * **It is a component rather than page markup because two routes render it, and
 * the point is that they render the same thing.** The public page reads a
 * published work; the admin's preview reads a draft through the one repository
 * function that sees them. If the preview were its own layout it would answer a
 * different question from the one she is asking, which is *what will a visitor
 * see* — so there is one body here and the two callers differ only in what they
 * hand it and what they wrap around it.
 *
 * It builds nothing that already exists. The frame that never crops, the price,
 * the badge and the status table are the components the grid uses, so a work
 * cannot read "sold" one way here and another way on the gallery.
 *
 * ## The arrangement
 *
 * **The label sits at the inline start and the painting at the inline end** —
 * on the right and on the left respectively in Hebrew, mirrored in English.
 * That follows gitahomedesign.co.il, the artist's own store and this project's
 * stated visual reference, whose product page puts the name and the price where
 * the eye lands first and the photograph beside them.
 *
 * It is one property rather than two layouts: the painting comes first in the
 * DOM, so stacking on a phone puts the work above its label with nothing
 * reordered, and `flex-direction: row-reverse` at the wide breakpoint moves the
 * label to the inline start in **both** writing directions at once.
 *
 * ## The frame takes the painting's own shape
 *
 * The grid's frame is a fixed square because equal boxes are what keep rows
 * aligned. **A single work on its own page has no row to align with**, so here
 * the frame is set to the painting's own aspect ratio and the box *is* the
 * work — the same never-crop rule arrived at from the other side.
 *
 * That is not cosmetic. A 0.62 portrait fitted into a square frame filled about
 * 335px of a 544px box, and the leftover 209px sat between the painting and its
 * label as ground nobody chose. `--work-ratio` is read off the real pixel
 * dimensions of the file, so the box cannot disagree with the painting in it.
 *
 * ## The reading order, and the placements inside it that are decisions
 *
 * Category, title, the price with the physical facts at the far end of its
 * row, **the buy controls directly after them**, and then what reassures and
 * the question to the artist (reordered on 25-10-2026; until then the buttons
 * came last, below the list). The decision rests on the price and the facts,
 * so the thing to do follows them at once and sits high on every screen; the
 * reassurance is read after the decision has formed, and must never stand
 * between a buyer and the button. On a work that cannot be bought the question
 * is the action, and it takes the buttons' place. **Her description
 * is not in this column at all** — it is a band of its own below, "about the
 * work", so the column beside the painting is a buy box that ends where the
 * painting does.
 *
 * It used to be the gallery-label order, the description before the facts and
 * the button, and that was reversed deliberately on 24-10-2026. The description
 * is the one thing here whose length nobody controls: with three paragraphs of
 * it the button fell below the first screen of a laptop, and whether it did
 * changed from painting to painting. Everything above the button now is short
 * and fixed, so it is on the first screen whatever she writes — the order
 * product pages generally keep (title, price, the facts that decide, the
 * button, then the long text), and the description is still there, whole,
 * never cut behind a "read more".
 *
 *   - **The placeholder notice sits directly above the buy control**, under the
 *     numbers it disclaims. A call to action reading past a disclaimer it has
 *     not met yet is how a stand-in figure gets treated as real.
 *   - **`AddToCart` draws itself only when the work is published
 *     and buyable**, which is what keeps this component honest across its two
 *     callers: the preview renders a *draft*, and a draft is not for sale at
 *     any status, so the control removes itself rather than the page having to
 *     know which route it is on.
 *
 * Two things this must never do:
 *
 *   - **Render `saleChannel`.** It rides along on the work object because the
 *     admin needs it, and printing it here would turn the artist's sales
 *     channels into public information. This is where that happens by accident.
 *   - **State a placeholder as fact.** Every seeded record carries an absurd
 *     size, year and price on purpose. `Price` marks its own; the note below
 *     covers the rest.
 *
 * It renders the `<h1>`, because on both pages the work's title is the heading
 * of the thing being looked at. A caller must not add a second one. It does
 * **not** render the breadcrumb: that is page navigation rather than part of
 * the work, and the preview deliberately shows the work inside the admin's own
 * chrome. The public route owns it.
 *
 * @param {object} props
 * @param {object} props.work - A work as the repository returns it, from either scope.
 * @param {string} props.locale - Which language to render, independent of the route.
 * @param {object} props.dictionary - The **public** dictionary for that locale.
 * @param {object|null} [props.settings] - The site settings, for the delivery
 *   line above the buy controls and the WhatsApp question. Both callers read
 *   them; without them those two are left out rather than guessed.
 */

/**
 * The tallest a work hangs beside its label, in rem, mirroring `--plate-block`
 * in the stylesheet. Duplicated deliberately and cheaply: `sizes` is an HTML
 * attribute and cannot read a custom property, and the failure it prevents is
 * described in `mainImageSizes` below.
 */
const PLATE_BLOCK_REM = 40;

/**
 * The width the painting actually occupies, per work.
 *
 * **`sizes` is not only a download hint here — it decides the layout.** With
 * `width: auto` on the image, the browser derives the intrinsic width from the
 * candidate it picked, and that candidate is picked to match `sizes`. So a
 * `sizes` smaller than the real slot does not merely fetch a small file, it
 * *draws the painting small*: while this read a fixed `34rem`, a 1600px-wide
 * landscape rendered at exactly 544px inside a 772px frame, inset by 114px on
 * each side, and nothing about the page looked broken.
 *
 * The plate is bounded by height, so its width is the ceiling times the work's
 * own ratio. Rounding up keeps this an over-estimate, which costs a slightly
 * larger file and never an undersized painting.
 */
function mainImageSizes(ratio) {
  return `(max-width: 60rem) 92vw, ${Math.ceil(PLATE_BLOCK_REM * ratio)}rem`;
}

/** The gallery's thumbnails: 3rem on a phone, 3.5rem from 40rem. */
const THUMB_SIZES = '(max-width: 40rem) 3rem, 3.5rem';

/**
 * The shape the frame falls back to when there is no photograph yet.
 *
 * A work is created in the admin before its picture is attached, so this is a
 * normal state of a real record rather than an error — and on the preview it is
 * the common one. 0.8 is the grid's 4/5 written as the plain number the width
 * calculation needs; a ratio expression cannot be multiplied by a length.
 */
const FALLBACK_RATIO = 0.8;

/**
 * Alt text, derived from the work because per-image alt text — `alt_he` /
 * `alt_en` on `work_images` — is not returned by the repository yet.
 *
 * The main image is the painting and says so, as it always has. Any other
 * image says which work it belongs to and where it falls in the set — "2 of 3",
 * in each language — because the admin does not record whether a photograph is
 * a close-up or the painting on a wall, and an alt text guessing at that would
 * be a description nobody checked.
 */

/**
 * The button laid over a frame that opens it full screen.
 *
 * Server markup, and deliberately not a wrapper around the frame: the frame is
 * a run of divs, which a button may not contain, and the frame owns the
 * never-crop rule and should not learn about a dialog. So this is a sibling
 * covering it, named for the work, and `ArtworkViewer` finds it by the
 * attribute it carries.
 *
 * The glyph is the one hint a pointer gets that the painting opens, and it is
 * drawn **beneath** the frame's corner rather than on the painting: images.md
 * keeps every mark off the work itself. It shows only on hover and focus, and
 * not at all on a touch screen, where a photograph of a thing for sale is
 * tapped by instinct.
 */
function ViewTrigger({ index, label }) {
  return (
    <button
      type="button"
      className={styles.viewTrigger}
      aria-label={label}
      {...{ [VIEW_INDEX_ATTRIBUTE]: index }}
    >
      <span className={styles.viewGlyph}>
        <Maximize2 size={16} strokeWidth={1.5} aria-hidden="true" />
      </span>
    </button>
  );
}

export default function ArtworkDetail({ work, locale, dictionary, settings = null }) {
  const title = work.title[locale];
  const description = work.description[locale];
  const medium = mediumLabel(work, locale, dictionary);

  const altFor = (image, position, total) =>
    position === 0
      ? interpolate(dictionary.artwork.imageAlt, { title, artist: dictionary.site.artistName })
      : interpolate(dictionary.artwork.imageAltPosition, { title, current: position + 1, total });

  /*
    A work legitimately has no photograph: she creates the record in the admin
    and attaches the picture afterwards, which is the order she works in. The
    frame reserves its box and says so rather than collapsing.
  */
  const mainImage = work.images.find((image) => image.type === 'main') ?? work.images[0];

  /*
    The painting's own shape, from the real pixel dimensions of the file — the
    same numbers the grid uses to reserve its box, never typed by hand. The
    frame is built from this rather than from the shared square, so there is no
    ground between the work and its label that belongs to neither.
  */
  const workRatio =
    mainImage?.width && mainImage?.height ? mainImage.width / mainImage.height : FALLBACK_RATIO;

  /*
    The set: the main image, then the others in the order she added them. One
    list for the page's gallery and the full-screen view, so position N is the
    same image in both and the index each button carries means one thing.
  */
  const images = mainImage ? [mainImage, ...work.images.filter((image) => image !== mainImage)] : [];
  const hasGallery = images.length > 1;

  const viewerImages = images.map((image, position) => ({
    src: image.src,
    width: image.width,
    height: image.height,
    alt: altFor(image, position, images.length),
  }));
  const viewLabel = interpolate(dictionary.artwork.viewOpen, { title });
  /* The description's heading id, unique per work so two bodies could share a page. */
  const aboutId = 'about-' + work.id;

  /*
    Only the facts this work actually has. Medium is optional and null on every
    current row; year is nullable too. An empty row saying nothing is worse than
    an absent one, and inventing a dash for it is a value nobody entered.
  */
  const specs = [
    medium && { key: 'medium', label: dictionary.artwork.medium, value: medium },
    {
      key: 'dimensions',
      label: dictionary.artwork.dimensions,
      value: formatDimensions(work.dimensions, dictionary),
      /* Latin digits and a unit inside Hebrew prose — isolated, as the card does. */
      isolate: true,
    },
    work.year && { key: 'year', label: dictionary.artwork.year, value: String(work.year), isolate: true },
  ].filter(Boolean);

  return (
    <ArtworkViewer
      images={viewerImages}
      title={title}
      dimensions={formatDimensions(work.dimensions, dictionary)}
      locale={locale}
      copy={{
        viewClose: dictionary.artwork.viewClose,
        viewPrevious: dictionary.artwork.viewPrevious,
        viewNext: dictionary.artwork.viewNext,
        viewPosition: dictionary.artwork.viewPosition,
      }}
    >
      {/*
        The ratio travels as a custom property rather than as a width, so the
        stylesheet keeps deciding how it is bounded — by height beside the
        label, by the column on a phone — and the component only says what
        shape the work is.
      */}
      <article
        className={[styles.work, hasGallery ? styles.withGallery : ''].filter(Boolean).join(' ')}
        style={{ '--work-ratio': workRatio }}
      >
        {hasGallery ? (
          /*
            More than one image: the same plate, turned into a stage that keeps
            the main painting's footprint, with a catalogue strip beneath it.
            Every image is server markup handed in; see ArtworkGallery.
          */
          <ArtworkGallery
            className={styles.plate}
            locale={locale}
            copy={{
              galleryLabel: dictionary.artwork.galleryLabel,
              galleryShow: dictionary.artwork.galleryShow,
              viewPrevious: dictionary.artwork.viewPrevious,
              viewNext: dictionary.artwork.viewNext,
              viewPosition: dictionary.artwork.viewPosition,
            }}
            slides={images.map((image, position) => (
              <Fragment key={image.id}>
                <ArtworkFrame
                  image={image}
                  alt={altFor(image, position, images.length)}
                  sizes={mainImageSizes(workRatio)}
                  /*
                    The main image keeps its priority as the LCP element; the
                    others load lazily, and not at all until first shown.
                  */
                  priority={position === 0}
                  tone="bare"
                  className={styles.mainFrame}
                />
                <ViewTrigger index={position} label={viewLabel} />
              </Fragment>
            ))}
            thumbs={images.map((image) => (
              /*
                No alt of its own: the button over it is named "show image 2
                of 3", and an alt here would read the title a second time.
              */
              <ArtworkFrame key={image.id} image={image} alt="" sizes={THUMB_SIZES} />
            ))}
          />
        ) : (
          <div className={styles.plate}>
            <ArtworkFrame
              image={mainImage}
              alt={altFor(mainImage, 0, 1)}
              emptyLabel={dictionary.artwork.noImage}
              sizes={mainImageSizes(workRatio)}
              /* The largest thing on the page, and the LCP element. */
              priority
              tone="bare"
              className={styles.mainFrame}
            />
            {mainImage ? <ViewTrigger index={0} label={viewLabel} /> : null}
          </div>
        )}

        <div className={styles.label}>
          {/*
            The category, as the eyebrow a wall label carries. Data rather than
            decoration — it is the same closed set the gallery filters on — and
            deliberately not a link: a second control beside the heading would
            compete with the one thing this page is asking for, and inside the
            admin preview it would navigate out of the admin entirely.
          */}
          {dictionary.category[work.category] ? (
            <p className={styles.eyebrow}>{dictionary.category[work.category]}</p>
          ) : null}

          <h1 className={styles.title}>{title}</h1>

          {/*
            Price and availability, from the same two components the card uses
            and reading the same table, so the price treatment and the badge
            cannot disagree about a state. Only two of the four statuses draw a
            badge, so the separator is conditional — otherwise an available work
            gets a hairline pointing at nothing.

            It sits directly under the title because on a painting the price is
            part of the label rather than a control: the two together are the
            identity of the thing, and a visitor who has to hunt for the figure
            reads the absence as evasiveness.
          */}
          {/*
            A price that carries a status badge is a longer row, and the facts
            after it would wrap onto a line that opened on a dangling tick — so
            with a badge they take their own line. See .withBadge.
          */}
          <div
            className={[styles.priceRow, getStatusPresentation(work.status).badge ? styles.withBadge : '']
              .filter(Boolean)
              .join(' ')}
          >
            <p className={styles.availability}>
              <Price
                price={work.price}
                locale={locale}
                dictionary={dictionary}
                isPlaceholder={work.hasPlaceholderData}
                status={work.status}
              />
              {getStatusPresentation(work.status).badge ? (
                <>
                  <span aria-hidden="true" className={styles.separator} />
                  <StatusBadge status={work.status} dictionary={dictionary} />
                </>
              ) : null}
            </p>

            {/*
              The physical facts, on the price's own row at its far end — the size
              is part of the decision to buy, so it sits with the price rather
              than after anything of unknown length, and sharing the row is what
              keeps the buy box the height of the painting beside it. Still a
              definition list, with the labels hidden from sight rather than
              dropped, so a screen reader hears "medium: pastel on paper" where an
              eye reads the value alone.
            */}
            {specs.length > 0 ? (
              <dl className={styles.specs}>
                {specs.map((spec) => (
                  <div key={spec.key} className={styles.spec}>
                    <dt className={styles.specLabel}>{spec.label}</dt>
                    <dd className={styles.specValue}>
                      {spec.isolate ? <bdi>{spec.value}</bdi> : spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>

          {/*
            The size, the year and the description are stand-ins on every seeded
            record, and deliberately absurd ones so they cannot ship unnoticed.
            The price marks itself; this is what keeps the rest from being read
            as fact. It goes directly above the buy control, under the numbers
            it disclaims, rather than at the foot of the page where it would be
            a disclaimer nobody reaches.
          */}
          {work.hasPlaceholderData ? (
            <p className={styles.placeholder}>{dictionary.placeholder.notice}</p>
          ) : null}

          {/*
            The buy controls come straight after the price and the facts that
            decide it. Draws itself only for a published, buyable work — so a
            draft in the admin preview, a sold painting and a work that is not
            for sale all simply have no button, rather than one that leads to a
            refusal.
          */}
          <AddToCart work={work} dictionary={dictionary} locale={locale} />

          {/*
            After the buttons, what settles the last hesitation and a way to ask
            about this one work: read once the decision has formed, never in the
            way of acting on it. Decided by status alone, like the badge, so the
            admin preview shows a draft the way it will look live.

            On a work that cannot be bought there are no buy controls, and the
            question to the artist takes their place as the page's action.
          */}
          {isBuyable(work.status) ? (
            <>
              <ArtworkAssurances
                copy={dictionary.artwork}
                locale={locale}
                delivery={
                  settings
                    ? { shippingFee: settings.shippingFee, selfPickupOffered: settings.selfPickupOffered }
                    : null
                }
                onlinePayment={isOnlinePaymentEnabled()}
              />
              <AskAboutWork
                work={work}
                locale={locale}
                copy={dictionary.artwork}
                whatsappNumber={settings?.whatsappNumber ?? null}
                available
              />
            </>
          ) : (
            <AskAboutWork
              work={work}
              locale={locale}
              copy={dictionary.artwork}
              whatsappNumber={settings?.whatsappNumber ?? null}
              available={false}
            />
          )}
        </div>
      </article>

      {/*
        Her description, in a band of its own under the painting and its buy
        box — not in the column beside them.

        Above the buy controls it pushed them off a laptop's first screen on
        some paintings and not others; directly below them, in the same column,
        it started at the very edge of the screen and was cut there, as the
        reassurance list had been before it. Out of the column, the first screen
        is one finished composition — the painting, and a box that ends with
        it — and the description is the next thing, after a clear gap, read at
        a measure meant for reading. Whole, never behind a "read more".
      */}
      {description ? (
        <section className={styles.about} aria-labelledby={aboutId}>
          <h2 id={aboutId} className={styles.aboutLabel}>
            {dictionary.artwork.aboutWork}
          </h2>
          <div className={styles.description}>
            {/*
              Her own words, as she approved them in the admin. Split on blank
              lines so a description written as two paragraphs stays two
              paragraphs instead of collapsing into one run.
            */}
            {description.split(/\n{2,}/).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </section>
      ) : null}

    </ArtworkViewer>
  );
}
