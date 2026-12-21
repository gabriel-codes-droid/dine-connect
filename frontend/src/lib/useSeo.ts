import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView } from '../services/analytics';

export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || 'https://dineconnect-36bc7.web.app'
).replace(/\/$/, '');

interface SeoOptions {
  title: string;
  description?: string;
  image?: string;
  /** Keep private and error pages out of Google. */
  noindex?: boolean;
  jsonLd?: Record<string, unknown>;
  /** Set false until the data the title depends on has loaded. */
  ready?: boolean;
}

function setMeta(attr: 'name' | 'property', key: string, content?: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.append(el);
  }
  el.content = content;
}

/** Sets the title, search metadata and canonical URL, then records the page view. */
export function useSeo({ title, description, image, noindex = false, jsonLd, ready = true }: SeoOptions) {
  const { pathname } = useLocation();
  const jsonLdText = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    if (!ready) return;
    const url = SITE_URL + pathname;
    const imageUrl = new URL(image || '/og-image.jpg', SITE_URL).href;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'robots', noindex ? 'noindex' : undefined);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', imageUrl);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (noindex) {
      canonical?.remove();
    } else {
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.rel = 'canonical';
        document.head.append(canonical);
      }
      canonical.href = url;
    }

    document.head.querySelector('#page-jsonld')?.remove();
    if (jsonLdText) {
      const script = document.createElement('script');
      script.id = 'page-jsonld';
      script.type = 'application/ld+json';
      script.textContent = jsonLdText;
      document.head.append(script);
    }

    trackPageView(pathname, title);
  }, [title, description, image, noindex, jsonLdText, ready, pathname]);
}
