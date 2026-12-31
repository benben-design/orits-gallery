import LegalPage, { LegalSection } from '@/components/legal/LegalPage';
import LegalDetails from '@/components/legal/LegalDetails';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { getSiteSettings } from '@/lib/data/settings-repository';
import { LEGAL_UPDATED } from '@/lib/legal-dates';

/**
 * /legal/accessibility — what was checked, what was found, and who to tell.
 *
 * **It reports a check that was really made, and claims nothing beyond it.** It
 * names the standard as a target, never as something the site meets. A repeat
 * of the check, or a fix to something listed as not perfect, changes the text
 * and its date in the same commit.
 *
 * She is a contact person, not an accessibility coordinator, which is a role
 * with a legal meaning.
 */

/** Prerendered per language; saving the settings refreshes it. */
export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const { accessibility } = (await getDictionary(locale)).legal;
  return { title: accessibility.title, description: accessibility.description };
}

export default async function AccessibilityPage({ params }) {
  const { locale } = await params;
  const dictionary = await getDictionary(locale);
  const { accessibility } = dictionary.legal;
  const settings = await getSiteSettings();

  return (
    <LegalPage
      title={accessibility.title}
      updated={dictionary.legal.updated}
      updatedOn={LEGAL_UPDATED.accessibility}
      locale={locale}
    >
      {accessibility.sections.map(({ heading, paragraphs }) => (
        <LegalSection key={heading} heading={heading}>
          {paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </LegalSection>
      ))}

      <LegalSection heading={accessibility.contact.heading}>
        <p>{accessibility.contact.body}</p>
        <p>{accessibility.contact.person}</p>
        <LegalDetails settings={settings} labels={dictionary.contact.methods} />
      </LegalSection>
    </LegalPage>
  );
}
