// Google Analytics 4. Nothing is downloaded from Google until the visitor accepts,
// and nothing runs at all until VITE_GA_MEASUREMENT_ID is set.

type EventParams = Record<string, string | number | boolean | undefined>;
export type Consent = 'granted' | 'denied';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

const MEASUREMENT_ID: string = import.meta.env.VITE_GA_MEASUREMENT_ID || '';
const CONSENT_KEY = 'dineconnect-analytics-consent';
const CONSENT_EVENT = 'dineconnect:consent';

export const analyticsConfigured = /^G-[A-Z0-9]+$/.test(MEASUREMENT_ID);

let started = false;
let currentPage: { path: string; title: string } | null = null;
let lastSentPath = '';
let previousUrl = document.referrer;

const gtag: (...args: unknown[]) => void = function () {
  window.dataLayer = window.dataLayer || [];
  // gtag.js only understands the real `arguments` object, not an array.
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
};

export function getConsent(): Consent | null {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

/** Campaign tags only. Everything else is dropped so password-reset codes never reach Google. */
function safeUrl(path: string): string {
  const kept = new URLSearchParams();
  new URLSearchParams(window.location.search).forEach((value, key) => {
    if (/^(utm_[a-z_]+|gclid|gbraid|wbraid)$/.test(key)) kept.set(key, value);
  });
  const query = kept.toString();
  return window.location.origin + path + (query ? `?${query}` : '');
}

function sendPageView() {
  if (!started || !currentPage || currentPage.path === lastSentPath) return;
  const page = {
    page_location: safeUrl(currentPage.path),
    page_title: currentPage.title,
    page_referrer: previousUrl,
  };
  gtag('set', page);
  gtag('event', 'page_view', page);
  lastSentPath = currentPage.path;
  previousUrl = page.page_location;
}

function start() {
  if (started || !analyticsConfigured) return;
  started = true;
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  gtag('js', new Date());
  gtag('config', MEASUREMENT_ID, {
    send_page_view: false,
    page_location: safeUrl(currentPage?.path ?? window.location.pathname),
    page_title: currentPage?.title ?? document.title,
    // Drops the query string from the first referrer too.
    page_referrer: previousUrl.split('?')[0],
  });
  previousUrl = previousUrl.split('?')[0];

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
  document.head.append(script);
}

export function setConsent(consent: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, consent);
  } catch {
    // Private mode: the choice lasts for this visit only.
  }
  (window as unknown as Record<string, unknown>)[`ga-disable-${MEASUREMENT_ID}`] = consent === 'denied';
  if (consent === 'granted') {
    start();
    sendPageView();
  }
}

export function openConsentSettings() {
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function onConsentSettings(callback: () => void) {
  window.addEventListener(CONSENT_EVENT, callback);
  return () => window.removeEventListener(CONSENT_EVENT, callback);
}

export function trackPageView(path: string, title: string) {
  currentPage = { path, title };
  sendPageView();
}

export function track(event: string, params: EventParams = {}) {
  if (!started) return;
  gtag('event', event, params);
}

/**
 * Any element with data-track="event_name" is counted when clicked.
 * data-track-label and data-track-source are sent along with it.
 */
function trackClicks(event: MouseEvent) {
  const el = (event.target as Element | null)?.closest<HTMLElement>('[data-track]');
  if (!el?.dataset.track) return;
  track(el.dataset.track, {
    label: el.dataset.trackLabel,
    source: el.dataset.trackSource,
  });
}

export function initAnalytics() {
  if (!analyticsConfigured) return;
  document.addEventListener('click', trackClicks, { capture: true });
  if (getConsent() === 'granted') start();
}
