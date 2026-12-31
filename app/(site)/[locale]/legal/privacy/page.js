import LegalPage, { LegalSection } from '@/components/legal/LegalPage';
import LegalDetails from '@/components/legal/LegalDetails';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { getSiteSettings } from '@/lib/data/settings-repository';
import { LEGAL_UPDATED } from '@/lib/legal-dates';

/**
 * /legal/privacy — what the site knows about a visitor, which is very little.
 *
 * **It is a description of the code, so the code can make it false.** Today
 * there is one visitor cookie (lib/cart/cart-cookie.js), no analytics, and no
 * order is written while the site sells by contact. Online payment, a contact
 * form, a measurement script or another cookie each need this page rewritten
 * in the same change.
 */

/** Prerendered per language; saving the settings refreshes it. */
export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { privacy } = (await getDictionary(locale)).legal;
  return { title: privacy.title, description: privacy.description };
}

export default async function PrivacyPage({ params }) {
  const { locale } = await params;
  const dictionary = await getDictionary(locale);
  const { privacy } = dictionary.legal;
  const settings = await getSiteSettings();

  return (
    <LegalPage
      title={privacy.title}
      updated={dictionary.legal.updated}
      updatedOn={LEGAL_UPDATED.privacy}
      locale={locale}
    >
      {privacy.sections.map(({ heading, paragraphs }) => (
        <LegalSection key={heading} heading={heading}>
          {paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </LegalSection>
      ))}

      <LegalSection heading={privacy.rights.heading}>
        <p>{privacy.rights.body}</p>
        <p>{privacy.rights.contact}</p>
        <LegalDetails settings={settings} labels={dictionary.contact.methods} />
      </LegalSection>
    </LegalPage>
  );
}
