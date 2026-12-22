import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Navigation, Search } from 'lucide-react';
import type { Restaurant } from '../data/restaurants';
import { restaurantService } from '../firebase';
import PublicHeader from '../components/layout/PublicHeader';
import PublicFooter from '../components/layout/PublicFooter';
import TableSetting from '../components/brand/TableSetting';
import RestaurantCard, { RestaurantCardSkeleton } from '../components/restaurant/RestaurantCard';
import { HOME_SEO, siteJsonLd } from '../lib/restaurantSeo';
import { SITE_URL, useSeo } from '../lib/useSeo';

const steps = [
  {
    title: 'Pick a place',
    body: 'Filter by cuisine, price or distance, or see everything on a map.',
  },
  {
    title: 'Read the menu first',
    body: 'Each restaurant page has dishes, prices, opening hours and diner reviews.',
  },
  {
    title: 'Request your table',
    body: 'Choose a date, time and party size. The restaurant confirms, and you follow it from your dashboard.',
  },
];

const ownerFeatures = [
  { title: 'Reservations', body: 'Confirm, decline or complete bookings as they arrive.' },
  { title: 'Orders', body: 'Move each order from placed to delivered.' },
  { title: 'Menu', body: 'Change dishes, prices and photos yourself.' },
  { title: 'Analytics', body: 'See your busiest times and best sellers.' },
];

const structuredData = siteJsonLd(SITE_URL);

export default function Home() {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useSeo({ ...HOME_SEO, jsonLd: structuredData });

  useEffect(() => {
    let active = true;
    restaurantService
      .getAllRestaurants()
      .then((data) => {
        if (active) setRestaurants(data);
      })
      .catch((err) => {
        console.error('Failed to load restaurants:', err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // The router does not scroll to #sections by itself.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, loading]);

  const marked = restaurants.filter((r) => r.featured);
  const featured = (marked.length > 0 ? marked : restaurants).slice(0, 3);

  // One tile per cuisine that really has a restaurant, using that restaurant's photo.
  const cuisineTiles = [...new Map(restaurants.map((r) => [r.cuisine, r])).values()].slice(0, 10);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/restaurants?q=${encodeURIComponent(q)}` : '/restaurants');
  };

  return (
    <div className="min-h-[100dvh]">
      <PublicHeader />

      <main>
        {/* Hero */}
        <div className="relative overflow-hidden bg-primary-900 text-white">
        <TableSetting className="-left-40 -top-16 w-[56rem] max-w-none text-primary-800 lg:-left-24 lg:-top-10 lg:w-[68rem]" />
        <section className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 pb-12 pt-8 sm:px-6 lg:grid-cols-[6fr_7fr] lg:gap-14 lg:pb-20 lg:pt-14">
          <div className="animate-slide-up">
            <h1 className="text-4xl font-bold leading-[1.05] text-white sm:text-5xl lg:text-6xl">
              Find your table for tonight
            </h1>
            <p className="mt-5 max-w-md text-lg text-primary-100">
              Browse local restaurants, read the menu, and request a table online.
            </p>
            <form onSubmit={handleSearch} role="search" className="mt-8 flex max-w-lg gap-2">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Search by restaurant, cuisine or area</span>
                <Search
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Restaurant, cuisine or area"
                  className="field h-12 w-full pl-10 pr-3 !text-base"
                />
              </label>
              <button type="submit" className="btn h-12 bg-primary-200 text-primary-950 hover:bg-white">
                Search
              </button>
            </form>
            <Link
              to="/restaurants?near=1"
              data-track="near_me_click"
              data-track-source="home"
              className="mt-5 inline-flex items-center gap-2 font-semibold text-primary-200 underline-offset-4 hover:text-white hover:underline"
            >
              <Navigation size={17} aria-hidden="true" /> Restaurants near me
            </Link>
          </div>
          <img
            src="/images/site/hero.webp"
            alt="A plated starter being served at a candlelit restaurant table"
            width={1200}
            height={800}
            fetchPriority="high"
            className="aspect-[4/3] w-full rounded-2xl object-cover lg:aspect-[7/6]"
          />
        </section>

        {/* Cuisines */}
        {cuisineTiles.length > 2 && (
          <section className="relative mx-auto max-w-7xl px-4 pb-16 sm:px-6">
            <h2 className="text-2xl font-bold text-white sm:text-3xl">What are you in the mood for?</h2>
            <ul className="-mx-4 mt-6 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:scroll-px-6 sm:px-6">
              {cuisineTiles.map((r) => (
                <li key={r.cuisine} className="w-36 shrink-0 snap-start sm:w-44">
                  <Link
                    to={`/restaurants?cuisine=${encodeURIComponent(r.cuisine)}`}
                    data-track="select_cuisine"
                    data-track-label={r.cuisine}
                    data-track-source="home"
                    className="group block"
                  >
                    <span className="block aspect-square overflow-hidden rounded-2xl bg-primary-800">
                      <img
                        src={r.imageUrl}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </span>
                    <span className="mt-2 block font-semibold text-white group-hover:text-primary-200">
                      {r.cuisine}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        </div>

        {/* Featured */}
        {(loading || featured.length > 0) && (
          <section className="border-y border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900/40">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">Worth booking this week</h2>
                <Link
                  to="/restaurants"
                  data-track="see_all_restaurants"
                  data-track-source="home_featured"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline dark:text-primary-300"
                >
                  See all restaurants <ArrowRight size={16} />
                </Link>
              </div>
              {loading ? (
                <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading restaurants">
                  <RestaurantCardSkeleton />
                  <RestaurantCardSkeleton />
                  <RestaurantCardSkeleton />
                </div>
              ) : (
                <div
                  className={`mt-8 grid gap-5 ${featured.length === 3 ? 'lg:grid-cols-[3fr_2fr] lg:grid-rows-2' : 'sm:grid-cols-2'}`}
                >
                  {featured.map((r, i) => {
                    const large = featured.length === 3 && i === 0;
                    return (
                      <div key={r.id} className={large ? 'lg:row-span-2' : ''}>
                        <RestaurantCard restaurant={r} source="home_featured" large={large} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* How booking works */}
        <section id="how" className="mx-auto max-w-7xl scroll-mt-16 px-4 py-16 sm:px-6 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[2fr_3fr] lg:gap-20">
            <img
              src="/images/menu/burrata.jpg"
              alt="Two bowls of salad on a table set for lunch"
              width={600}
              height={900}
              loading="lazy"
              className="aspect-[4/3] w-full rounded-2xl object-cover lg:aspect-[4/5]"
            />
            <div className="self-center">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white sm:text-4xl">From hungry to booked</h2>
              <ol className="mt-8 space-y-8">
                {steps.map((step, i) => (
                  <li key={step.title} className="grid grid-cols-[2.5rem_1fr] gap-4">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 font-bold text-primary-700 dark:bg-primary-900 dark:text-primary-200"
                    >
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">{step.title}</h3>
                      <p className="mt-1 max-w-prose text-gray-600 dark:text-gray-300">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Owners */}
        <section id="owners" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-16 sm:px-6 lg:pb-24">
          <div className="rounded-2xl bg-primary-800 p-6 text-white sm:p-10 lg:p-14">
            <h2 className="max-w-xl text-3xl font-bold sm:text-4xl">Own a restaurant? Run it from here.</h2>
            <p className="mt-4 max-w-xl text-lg text-primary-100">
              Add your restaurant, publish your menu, and take bookings and orders in one dashboard.
            </p>
            <dl className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
              {ownerFeatures.map((feature) => (
                <div key={feature.title}>
                  <dt className="text-lg font-bold">{feature.title}</dt>
                  <dd className="mt-1 text-primary-100">{feature.body}</dd>
                </div>
              ))}
            </dl>
            <Link
              to="/signup?role=restaurant-admin"
              data-track="owner_signup_click"
              data-track-source="home"
              className="btn mt-10 bg-white text-primary-800 hover:bg-primary-50 dark:bg-white"
            >
              List your restaurant
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
