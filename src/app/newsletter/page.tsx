import type { Metadata } from 'next';
import NewsletterSettings from './NewsletterSettings';

export const metadata: Metadata = {
  title: { absolute: 'Newsletter-Einstellungen | Reifexa.de' },
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function NewsletterPage() {
  return <NewsletterSettings />;
}
