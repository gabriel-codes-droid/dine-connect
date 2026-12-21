import { useEffect, useState } from 'react';
import {
  analyticsConfigured,
  getConsent,
  onConsentSettings,
  setConsent,
  type Consent,
} from '../../services/analytics';

export default function ConsentBanner() {
  const [open, setOpen] = useState(() => analyticsConfigured && getConsent() === null);

  useEffect(() => onConsentSettings(() => setOpen(true)), []);

  if (!open || !analyticsConfigured) return null;

  const choose = (consent: Consent) => {
    setConsent(consent);
    setOpen(false);
  };

  return (
    <section
      aria-label="Analytics cookies"
      className="fixed inset-x-4 bottom-4 z-50 rounded-2xl border border-gray-200 bg-white p-5 shadow-elevated dark:border-gray-700 dark:bg-gray-900 sm:left-auto sm:max-w-sm"
    >
      <p className="font-semibold text-gray-900 dark:text-white">Can we count your visit?</p>
      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
        We use Google Analytics cookies to see which pages and restaurants people open. The site works the same if you
        decline.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => choose('denied')} className="btn action-secondary py-2.5">
          Decline
        </button>
        <button type="button" onClick={() => choose('granted')} className="btn action-primary py-2.5">
          Accept
        </button>
      </div>
    </section>
  );
}
