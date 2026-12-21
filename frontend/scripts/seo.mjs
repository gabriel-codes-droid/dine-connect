// Runs after `vite build`. Gives each public page its own HTML file with the right
// title, description, canonical link and structured data, then writes sitemap.xml
// and robots.txt. Restaurants come from the live Firestore database.
import fs from 'node:fs';
import path from 'node:path';
import { loadEnv } from 'vite';
import {
  HOME_SEO,
  RESTAURANTS_SEO,
  restaurantJsonLd,
  restaurantSeo,
  siteJsonLd,
} from '../src/lib/restaurantSeo.js';

const DIST = path.resolve('dist');
const env = loadEnv('production', process.cwd(), 'VITE_');
const SITE_URL = (env.VITE_SITE_URL || 'https://dineconnect-36bc7.web.app').replace(/\/$/, '');
const MARKER = '<!--seo-->';

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Turns Firestore's REST format into plain values.
function plain(value) {
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('booleanValue' in value) return value.booleanValue;
  return undefined;
}

async function fetchRestaurants() {
  const project = env.VITE_FIREBASE_PROJECT_ID;
  if (!project) throw new Error('VITE_FIREBASE_PROJECT_ID is not set');
  const restaurants = [];
  let pageToken = '';
  do {
    const url = new URL(
      `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/restaurants`,
    );
    url.searchParams.set('pageSize', '300');
    if (pageToken) url.searchParams.set('pageToken', pageToken);
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`Firestore answered ${response.status}`);
    const body = await response.json();
    for (const doc of body.documents ?? []) {
      const fields = Object.entries(doc.fields ?? {}).map(([key, value]) => [key, plain(value)]);
      restaurants.push({ ...Object.fromEntries(fields), id: doc.name.split('/').pop(), updated: doc.updateTime });
    }
    pageToken = body.nextPageToken ?? '';
  } while (pageToken);
  // IDs become folder names, so accept only the characters Firestore IDs normally use.
  return restaurants.filter((r) => r.name && /^[\w-]+$/.test(r.id));
}

const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
if (!template.includes(MARKER)) throw new Error(`${MARKER} is missing from index.html`);

const verification = env.VITE_GOOGLE_SITE_VERIFICATION
  ? `<meta name="google-site-verification" content="${escapeHtml(env.VITE_GOOGLE_SITE_VERIFICATION)}" />`
  : '';

function writePage(file, { title, description, urlPath, image, jsonLd }) {
  const url = SITE_URL + urlPath;
  const imageUrl = new URL(image || '/og-image.jpg', SITE_URL).href;
  const tags = [
    verification,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    jsonLd &&
      `<script type="application/ld+json" id="page-jsonld">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean);
  const html = template
    .replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
    .replace(MARKER, () => tags.join('\n    '));
  const target = path.join(DIST, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html);
}

let restaurants = [];
try {
  restaurants = await fetchRestaurants();
} catch (error) {
  console.warn(`[seo] Restaurants skipped, only the main pages are in the sitemap: ${error.message}`);
}

// Fallback for every other address. It has no canonical link, so it never claims to be the home page.
fs.writeFileSync(path.join(DIST, 'app.html'), template.replace(MARKER, () => verification));

writePage('index.html', { ...HOME_SEO, urlPath: '/', jsonLd: siteJsonLd(SITE_URL) });
writePage('restaurants/index.html', { ...RESTAURANTS_SEO, urlPath: '/restaurants' });
for (const r of restaurants) {
  writePage(`restaurants/${r.id}/index.html`, {
    ...restaurantSeo(r),
    urlPath: `/restaurants/${r.id}`,
    image: /^(https?:\/\/|\/)/.test(r.imageUrl ?? '') ? r.imageUrl : undefined,
    jsonLd: restaurantJsonLd(r, SITE_URL),
  });
}

const urls = [
  { loc: '/' },
  { loc: '/restaurants' },
  ...restaurants.map((r) => ({ loc: `/restaurants/${r.id}`, lastmod: r.updated?.slice(0, 10) })),
];
fs.writeFileSync(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(({ loc, lastmod }) => `  <url><loc>${escapeHtml(SITE_URL + loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`)
  .join('\n')}
</urlset>
`,
);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

console.log(`[seo] ${urls.length} pages in the sitemap (${restaurants.length} restaurants).`);
