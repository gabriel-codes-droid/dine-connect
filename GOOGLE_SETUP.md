# Google setup

The code is ready. These steps need your Google account. Both values go in `frontend/.env.production`, which is committed, so the GitHub Action picks them up on the next push.

## 1. Google Analytics (visits and clicks)

1. Go to https://analytics.google.com, then **Admin > Create > Property**. Name it DineConnect.
2. Add a **Web** data stream for `https://dineconnect-36bc7.web.app`.
3. In the stream, open **Enhanced measurement > settings (gear) > Page views > Show advanced settings** and turn off **Page changes based on browser history events**. The app sends its own page views, so leaving this on counts them twice.
4. Copy the measurement ID (`G-...`) into `VITE_GA_MEASUREMENT_ID`.
5. Push to `main`, open the site, press **Accept** on the cookie notice, and check **Reports > Realtime**.

Nothing is sent until a visitor accepts, so Analytics shows fewer visits than really happened.

### What is tracked

| Event | When |
| --- | --- |
| `page_view` | Every page. Query strings are removed, apart from campaign tags. |
| `search` | Someone types a search on the restaurants page |
| `select_restaurant` | A restaurant card or map pin is clicked (`label` is the name, `source` is where) |
| `select_cuisine` | A cuisine tile is clicked |
| `reservation_requested` | A table request is sent |
| `order_placed` | An order is placed |
| `sign_up`, `login` | An account is created or used |
| `owner_signup_click` | "List your restaurant" is clicked |
| `phone_click`, `share`, `add_to_favorites`, `sign_in_to_reserve` | Actions on a restaurant page |

In **Admin > Events**, mark `reservation_requested`, `order_placed` and `sign_up` as key events. In **Admin > Custom definitions**, add event-scoped dimensions for `label`, `source` and `restaurant_name`, or they will not appear in reports.

To track another button, add `data-track="my_event"` and, if useful, `data-track-label="..."`.

## 2. Google Search Console (showing up in search)

1. Go to https://search.google.com/search-console and add a **URL prefix** property for `https://dineconnect-36bc7.web.app`.
2. Choose the **HTML tag** method and copy only the `content` value into `VITE_GOOGLE_SITE_VERIFICATION`.
3. Push to `main`, wait for the deploy, then press **Verify**.
4. Under **Sitemaps**, submit `sitemap.xml`.
5. Use **URL inspection > Request indexing** for the home page and `/restaurants`.

## How search pages are built

`npm run build` runs `scripts/seo.mjs`. It reads the live restaurants from Firestore, gives each its own HTML page with title, description and structured data, and writes `sitemap.xml` and `robots.txt`. A restaurant added later works straight away, but joins the sitemap on the next deploy. To refresh it, run the deploy workflow by hand from the GitHub Actions tab.

## If you buy a domain

Connect it in Firebase Hosting, change `VITE_SITE_URL`, and add the new address as another Search Console property.
