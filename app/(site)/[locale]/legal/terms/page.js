import Link from 'next/link';
import LegalPage, { LegalSection } from '@/components/legal/LegalPage';
import LegalDetails from '@/components/legal/LegalDetails';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { localeHref } from '@/lib/i18n/config';
import { getBusinessDetails, getSiteSettings } from '@/lib/data/settings-repository';
import { LEGAL_UPDATED } from '@/lib/legal-dates';
import styles from '@/components/legal/LegalPage.module.css';

/**
 * /legal/terms — who is selling, what is sold, and how a purchase is made.
 *
 * **The one public page that shows the seller's business number and address**,
 * read by `getBusinessDetails` and by nothing else on the public site. They stay
 * in this server component: handing them to a client component, or reading them
 * anywhere shared, would serialize a private person's details into other pages.
 *
 * **Out of search for good, not only until launch**, for the same reason: it
 * says `noindex`, and lib/public-routes.js keeps it out of the sitemap. It is
 * deliberately not in robots.txt, because a crawler told not to fetch the page
 * would never read the `noindex`, and the line would advertise the address.
 *
 * Every sentence describes selling by contact. See deployment.md before turning
 * online payment on.
 */

/** Prerendered per language; saving the settings refreshes it. */
export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { terms } = (await getDictionary(locale)).legal;

  return {
    title: terms.title,
    description: terms.description,
    robots: { index: false, follow: true, noarchive: true },
  };
}

export default async function TermsPage({ params }) {
  const { locale } = await params;
  const dictionary = await getDictionary(locale);
  const { terms } = dictionary.legal;
  const [settings, business] = await Promise.all([getSiteSettings(), getBusinessDetails()]);

  return (
    <LegalPage
      title={terms.title}
      updated={dictionary.legal.updated}
      updatedOn={LEGAL_UPDATED.terms}
      locale={locale}
    >
      <LegalSection heading={terms.seller.heading}>
        <p>{terms.seller.body}</p>
        <LegalDetails
          rows={[
            { label: terms.seller.number, value: business.number, ltr: true },
            { label: terms.seller.address, value: business.address?.[locale] ?? null },
          ]}
          settings={settings}
          labels={dictionary.contact.methods}
        />
      </LegalSection>

      <LegalSection heading={terms.paintings.heading}>
        {terms.paintings.paragraphs.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </LegalSection>

      <LegalSection heading={terms.buying.heading}>
        {terms.buying.paragraphs.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </LegalSection>

      <LegalSection heading={terms.commissions.heading}>
        <p>{terms.commissions.body}</p>
      </LegalSection>

      <LegalSection heading={terms.more.heading}>
        <p>{terms.more.body}</p>
        <ul className={styles.links}>
          <li>
            <Link href={localeHref(locale, '/legal/shipping-returns')} className={styles.link}>
              {dictionary.legal.shipping.title}
            </Link>
          </li>
          <li>
            <Link href={localeHref(locale, '/legal/privacy')} className={styles.link}>
              {dictionary.legal.privacy.title}
            </Link>
          </li>
        </ul>
      </LegalSection>
    </LegalPage>
  );
}
