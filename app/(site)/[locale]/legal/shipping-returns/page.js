import LegalPage, { LegalSection } from '@/components/legal/LegalPage';
import CancelContacts from '@/components/legal/CancelContacts';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { interpolate } from '@/lib/i18n/interpolate';
import { getSiteSettings } from '@/lib/data/settings-repository';
import { formatPrice } from '@/lib/format';
import { LEGAL_UPDATED } from '@/lib/legal-dates';

/**
 * /legal/shipping-returns — how a painting arrives, and how a purchase is
 * cancelled.
 *
 * **The delivery terms are the site settings**, the same ones the artwork page
 * and the checkout read, so the rate stated here cannot disagree with them, and
 * pickup is mentioned only while she offers it.
 *
 * **`#cancel` is a fixed address**: the footer of every page links to it, which
 * is how the law's visible way to cancel reaches the homepage. The ways to give
 * notice stand directly under the right itself, ahead of the fee and the
 * refund, so that somebody who came to cancel meets them first.
 *
 * The longer period for some buyers belongs here and not on the homepage, whose
 * promise stays the fourteen days everybody has.
 */

/** Prerendered per language; saving the settings refreshes it. */
export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { shipping } = (await getDictionary(locale)).legal;
  return { title: shipping.title, description: shipping.description };
}

export default async function ShippingAndCancellationsPage({ params }) {
  const { locale } = await params;
  const dictionary = await getDictionary(locale);
  const { shipping } = dictionary.legal;
  const { delivery, cancel } = shipping;
  const settings = await getSiteSettings();

  return (
    <LegalPage
      title={shipping.title}
      updated={dictionary.legal.updated}
      updatedOn={LEGAL_UPDATED.shipping}
      locale={locale}
    >
      <LegalSection heading={delivery.heading}>
        <p>{delivery.insured}</p>
        <p>
          {settings.shippingFee.amount === 0
            ? delivery.free
            : interpolate(delivery.fee, { fee: formatPrice(settings.shippingFee, locale) })}
        </p>
        <p>{delivery.date}</p>
        {settings.selfPickupOffered ? <p>{delivery.pickup}</p> : null}
      </LegalSection>

      <LegalSection id="cancel" heading={cancel.heading}>
        <p>{cancel.period}</p>
        <p>{cancel.longerPeriod}</p>
        <p>{cancel.notice}</p>
        <CancelContacts copy={cancel} labels={dictionary.contact.methods} settings={settings} />

        <h3>{cancel.feeHeading}</h3>
        <p>{cancel.fee}</p>
        <p>{cancel.noFee}</p>

        <h3>{cancel.refundHeading}</h3>
        <p>{cancel.refund}</p>
        <p>{cancel.returning}</p>
      </LegalSection>
    </LegalPage>
  );
}
