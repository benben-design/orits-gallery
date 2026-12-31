import { displayPhone, mailtoHref, telHref } from '@/lib/contact';
import styles from './LegalPage.module.css';

/**
 * Who to turn to, as a short list of facts: whatever the page puts first, then
 * her phone and her email from the settings.
 *
 * **Anything not filled in is absent**, label included, and with nothing at all
 * there is no list. The page's prose must therefore never promise a channel by
 * name.
 *
 * `rows` is how the terms page adds the business number and the address. They
 * arrive from the page, which is the only place that reads them.
 *
 * @param {object} props
 * @param {{label: string, value: string|null, ltr?: boolean}[]} [props.rows]
 * @param {{phone: string|null, email: string|null}} props.settings
 * @param {{phone: string, email: string}} props.labels
 */
export default function LegalDetails({ rows = [], settings, labels }) {
  const details = [
    ...rows,
    {
      label: labels.phone,
      value: displayPhone(settings.phone),
      href: telHref(settings.phone),
      ltr: true,
    },
    { label: labels.email, value: settings.email, href: mailtoHref(settings.email), ltr: true },
  ].filter((detail) => detail.value);

  if (details.length === 0) return null;

  return (
    <dl className={styles.details}>
      {details.map(({ label, value, href, ltr }) => (
        <div key={label} className={styles.detail}>
          <dt className={styles.detailLabel}>{label}</dt>
          <dd className={styles.detailValue}>
            {href ? (
              <a href={href} className={styles.link + ' ' + styles.ltr}>
                {value}
              </a>
            ) : (
              <span className={ltr ? styles.ltr : undefined}>{value}</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
