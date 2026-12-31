import Container from '@/components/ui/Container';
import Section from '@/components/ui/Section';
import { formatDate } from '@/lib/format';
import { interpolate } from '@/lib/i18n/interpolate';
import styles from './LegalPage.module.css';

/**
 * The body every legal page shares: its name, the date its text last changed,
 * and sections of plain prose at a reading width.
 *
 * It holds no words of its own. Each page passes its slice of the dictionary,
 * because what a page may say is decided there, beside the settings it reads.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} props.updated - The template, with a `{date}` in it.
 * @param {string} props.updatedOn - An ISO date, from lib/legal-dates.js.
 * @param {string} props.locale
 * @param {React.ReactNode} props.children - `LegalSection`s.
 */
export default function LegalPage({ title, updated, updatedOn, locale, children }) {
  return (
    <Section as="div">
      <Container width="measure">
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.updated}>
          {interpolate(updated, { date: formatDate(updatedOn, locale) })}
        </p>
        <div className={styles.body}>{children}</div>
      </Container>
    </Section>
  );
}

/**
 * One section: a heading and what stands under it.
 *
 * **With an `id` it is a place a link can land**, so it can also take focus.
 * Following the footer's cancellation link has to move the keyboard here and
 * not only the scroll, so that the next Tab reaches the ways to cancel. That
 * needs a plain `<a>` at the other end as well: see SiteFooter.
 */
export function LegalSection({ id, heading, children }) {
  const headingId = id ? id + '-heading' : undefined;

  return (
    <section
      id={id}
      tabIndex={id ? -1 : undefined}
      aria-labelledby={headingId}
      className={styles.section}
    >
      <h2 id={headingId} className={styles.heading}>
        {heading}
      </h2>
      {children}
    </section>
  );
}
