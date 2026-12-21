// Shared by the app (useSeo) and the build step (scripts/seo.mjs), so the HTML
// Google downloads and the page the visitor sees always carry the same metadata.

export const SITE_NAME = 'DineConnect';

export const HOME_SEO = {
  title: 'DineConnect | Find restaurants and book a table online',
  description:
    'Browse restaurants by cuisine and price, read menus and reviews, and request a table online with DineConnect.',
};

export const RESTAURANTS_SEO = {
  title: 'Restaurants to book online | DineConnect',
  description:
    'Search restaurants by name, cuisine, price or distance. Compare menus, opening hours and reviews, then request a table.',
};

const clip = (text, max) => {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
};

const absolute = (siteUrl, url) => {
  if (!url) return undefined;
  if (/^https?:\/\//.test(url)) return url;
  return url.startsWith('/') ? siteUrl + url : undefined;
};

export function restaurantSeo(r) {
  const place = [r.cuisine && `${r.cuisine} restaurant`, r.city && `in ${r.city}`].filter(Boolean).join(' ');
  return {
    title: clip([r.name, place].filter(Boolean).join(', '), 60) + ` | ${SITE_NAME}`,
    description: clip(
      `${r.description || r.tagline || r.name} See the menu, opening hours and reviews, and request a table.`,
      158,
    ),
  };
}

// Ratings are left out on purpose: Google only allows them when they come from
// real reviews shown on the page.
export function restaurantJsonLd(r, siteUrl) {
  const url = `${siteUrl}/restaurants/${encodeURIComponent(r.id)}`;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    '@id': url,
    name: r.name,
    url,
    description: r.description || r.tagline || undefined,
    image: absolute(siteUrl, r.imageUrl),
    telephone: r.phone || undefined,
    servesCuisine: r.cuisine || undefined,
    priceRange: r.priceRange || undefined,
    acceptsReservations: true,
    address: r.address
      ? { '@type': 'PostalAddress', streetAddress: r.address, addressLocality: r.city || undefined }
      : undefined,
    geo:
      r.latitude && r.longitude
        ? { '@type': 'GeoCoordinates', latitude: r.latitude, longitude: r.longitude }
        : undefined,
  };
  return JSON.parse(JSON.stringify(data));
}

export function siteJsonLd(siteUrl) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', '@id': `${siteUrl}/#website`, name: SITE_NAME, url: `${siteUrl}/` },
      {
        '@type': 'Organization',
        '@id': `${siteUrl}/#organization`,
        name: SITE_NAME,
        url: `${siteUrl}/`,
        logo: `${siteUrl}/icons/icon-512.png`,
      },
    ],
  };
}
