import { Mail, Phone } from 'lucide-react';
import WhatsAppIcon from '@/components/ui/WhatsAppIcon';
import { displayPhone, mailtoHref, telHref, whatsappHref } from '@/lib/contact';
import styles from './CancelContacts.module.css';

/**
 * How to give notice that a purchase is cancelled: WhatsApp and email with the
 * message already written, and the phone, because the law accepts a spoken
 * notice as well.
 *
 * **Links and not a form, on purpose.** A form would make this site start
 * holding buyers' names and details, which today it does not, and the privacy
 * policy says so.
 *
 * A channel left empty in the settings is not drawn, and the line about the
 * prepared message goes with the two channels that carry one.
 *
 * @param {object} props
 * @param {object} props.copy - `dictionary.legal.shipping.cancel`.
 * @param {{phone: string, email: string}} props.labels
 * @param {object} props.settings - The site settings.
 */
export default function CancelContacts({ copy, labels, settings }) {
  const whatsapp = whatsappHref(settings.whatsappNumber, copy.message);
  const rows = [
    {
      key: 'email',
      label: labels.email,
      Icon: Mail,
      href: mailtoHref(settings.email, { subject: copy.messageSubject, body: copy.message }),
      value: settings.email,
    },
    {
      key: 'phone',
      label: labels.phone,
      Icon: Phone,
      href: telHref(settings.phone),
      value: displayPhone(settings.phone),
    },
  ].filter((row) => row.href);

  if (!whatsapp && rows.length === 0) return null;

  return (
    <div className={styles.contacts}>
      {whatsapp || settings.email ? <p>{copy.prepared}</p> : null}

      {whatsapp ? (
        <a href={whatsapp} className={styles.whatsapp} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon className={styles.whatsappIcon} />
          <span>{copy.whatsapp}</span>
        </a>
      ) : null}

      {rows.length > 0 ? (
        <ul className={styles.rows}>
          {rows.map(({ key, label, Icon, href, value }) => (
            <li key={key}>
              <a href={href} className={styles.row}>
                <span className={styles.label}>
                  <Icon size={16} strokeWidth={1.5} aria-hidden="true" className={styles.icon} />
                  {label}
                </span>
                {/* Two spans, for the reason the contact page gives. */}
                <span className={styles.value}>
                  <span className={styles.valueText} dir="ltr">
                    {value}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
