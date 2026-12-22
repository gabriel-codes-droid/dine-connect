import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LayoutGrid, Loader2, Map, Navigation, Search, X } from 'lucide-react';
import {
  cuisines,
  priceRanges,
  type Cuisine,
  type PriceRange,
  type Restaurant,
} from '../data/restaurants';
import { restaurantService } from '../firebase';
import PublicHeader from '../components/layout/PublicHeader';
import PublicFooter from '../components/layout/PublicFooter';
import RestaurantCard, { RestaurantCardSkeleton } from '../components/restaurant/RestaurantCard';
import { RESTAURANTS_SEO } from '../lib/restaurantSeo';
import { distanceKm, locate, pinOf, type LatLng } from '../lib/geo';
import { isOpenNow } from '../lib/hours';
import { useSeo } from '../lib/useSeo';
import { track } from '../services/analytics';

const RestaurantMap = lazy(() => import('../components/map/RestaurantMap'));

export default function Restaurants() {
  const [params] = useSearchParams();

  const [query, setQuery] = useState(() => params.get('q') ?? '');
  const [cuisine, setCuisine] = useState<'All' | Cuisine>(
    () => cuisines.find((c) => c === params.get('cuisine')) ?? 'All',
  );
  const [price, setPrice] = useState<'Any' | PriceRange>('Any');
  const [showOpenOnly, setShowOpenOnly] = useState(false);
  const [userLocation, setUserLocation] = useState<LatLng | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const startNearby = params.get('near') === '1';
  const [locating, setLocating] = useState(startNearby);
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useSeo(RESTAURANTS_SEO);

  // Record a search once typing has settled.
  useEffect(() => {
    const term = query.trim().toLowerCase();
    if (term.length < 2) return;
    const timer = setTimeout(() => track('search', { search_term: term.slice(0, 100) }), 1200);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let active = true;
    // Timeout after 8s so the page doesn't spin forever if Firebase hangs
    const timeout = setTimeout(() => {
      if (active) {
        setLoading(false);
        setError('Restaurants are taking too long to load.');
      }
    }, 8000);
    restaurantService
      .getAllRestaurants()
      .then((data) => {
        if (!active) return;
        setRestaurants(data);
        setError(null);
      })
      .catch((err) => {
        console.error('Failed to load restaurants:', err);
        if (active) setError('Restaurants could not be loaded.');
      })
      .finally(() => {
        clearTimeout(timeout);
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, []);

  const showNearby = () => {
    setLocating(true);
    setLocationError(null);
    locate()
      .then((here) => {
        setUserLocation(here);
        setViewMode('map');
      })
      .catch((err: Error) => setLocationError(err.message))
      .finally(() => setLocating(false));
  };

  // "Restaurants near me" on the home page lands here with ?near=1.
  useEffect(() => {
    if (!startNearby) return;
    let active = true;
    locate()
      .then((here) => {
        if (!active) return;
        setUserLocation(here);
        setViewMode('map');
      })
      .catch((err: Error) => {
        if (active) setLocationError(err.message);
      })
      .finally(() => {
        if (active) setLocating(false);
      });
    return () => {
      active = false;
    };
  }, [startNearby]);

  const clearLocation = () => {
    setUserLocation(null);
    setLocationError(null);
  };

  const filtered = useMemo(() => {
    let results = restaurants.filter((r) => {
      const q = query.trim().toLowerCase();
      // Enhanced search: search name, cuisine, city, tagline, features, address
      const searchableText = `${r.name} ${r.cuisine} ${r.city} ${r.tagline} ${r.features.join(' ')} ${r.address}`.toLowerCase();
      if (q && !searchableText.includes(q)) return false;
      if (cuisine !== 'All' && r.cuisine !== cuisine) return false;
      if (price !== 'Any' && r.priceRange !== price) return false;
      if (showOpenOnly && !isOpenNow(r.hours)) return false;
      return true;
    });

    // Nearest first. Places without a pin stay in the list, at the end.
    if (userLocation) {
      const away = (r: Restaurant) => {
        const pin = pinOf(r);
        return pin ? distanceKm(userLocation, pin) : Number.MAX_VALUE;
      };
      results = results.sort((a, b) => away(a) - away(b));
    }

    return results;
  }, [query, cuisine, price, showOpenOnly, userLocation, restaurants]);

  const hasFilters = query.trim() !== '' || cuisine !== 'All' || price !== 'Any' || showOpenOnly || userLocation !== null;
  const onMap = filtered.some((r) => pinOf(r));

  const clearFilters = () => {
    setQuery('');
    setCuisine('All');
    setPrice('Any');
    setShowOpenOnly(false);
    clearLocation();
  };

  const map = (
    <div className="isolate overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
      <Suspense fallback={<div className="h-[60vh] min-h-80 animate-pulse bg-gray-200 dark:bg-gray-800" />}>
        <RestaurantMap restaurants={filtered} userLocation={userLocation} />
      </Suspense>
    </div>
  );

  const selectClass = 'field h-11 px-3 font-medium';
  const viewClass = (mode: 'grid' | 'map') =>
    `inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors ${
      viewMode === mode
        ? 'bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-100'
        : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
    }`;

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <PublicHeader />

      <main className="flex-1">
        <section className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900/40">
          <div className="mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 sm:pt-10">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white sm:text-4xl">Restaurants</h1>

            <div className="mt-6 flex flex-wrap gap-2">
              <label className="relative w-full lg:w-auto lg:flex-1">
                <span className="sr-only">Search restaurants</span>
                <Search
                  size={18}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Name, cuisine, feature or address"
                  className="field h-11 w-full pl-10 pr-3 !text-base"
                />
              </label>
              <select
                aria-label="Cuisine"
                value={cuisine}
                onChange={(e) => setCuisine(e.target.value as 'All' | Cuisine)}
                className={selectClass}
              >
                {cuisines.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? 'All cuisines' : c}
                  </option>
                ))}
              </select>
              <select
                aria-label="Price"
                value={price}
                onChange={(e) => setPrice(e.target.value as 'Any' | PriceRange)}
                className={selectClass}
              >
                {priceRanges.map((p) => (
                  <option key={p} value={p}>
                    {p === 'Any' ? 'Any price' : p}
                  </option>
                ))}
              </select>
              <label className={`${selectClass} inline-flex cursor-pointer items-center gap-2`}>
                <input
                  type="checkbox"
                  checked={showOpenOnly}
                  onChange={(e) => setShowOpenOnly(e.target.checked)}
                  className="h-4 w-4 accent-primary-600"
                />
                Open now
              </label>
              <button
                type="button"
                onClick={userLocation ? clearLocation : showNearby}
                disabled={locating}
                aria-pressed={userLocation !== null}
                data-track="near_me_click"
                className={`${selectClass} inline-flex items-center gap-2 ${
                  userLocation ? '!border-primary-600 !text-primary-700 dark:!border-primary-400 dark:!text-primary-300' : ''
                }`}
              >
                {locating ? <Loader2 size={16} className="animate-spin" /> : userLocation ? <X size={16} /> : <Navigation size={16} />}{' '}
                {locating ? 'Finding you' : 'Near me'}
              </button>
            </div>
            {locationError && (
              <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">
                {locationError}
              </p>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
          {error ? (
            <div role="alert" className="py-16 text-center">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{error}</h2>
              <p className="mt-2 text-gray-600 dark:text-gray-300">Check your connection and try again.</p>
              <button type="button" onClick={() => window.location.reload()} className="btn action-primary mt-6">
                Reload page
              </button>
            </div>
          ) : loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading restaurants">
              {Array.from({ length: 6 }, (_, i) => (
                <RestaurantCardSkeleton key={i} />
              ))}
            </div>
          ) : restaurants.length === 0 ? (
            <div>
              {map}
              <div className="mx-auto max-w-lg pb-6 pt-10 text-center">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">No restaurants listed yet</h2>
                <p className="mt-3 text-gray-600 dark:text-gray-300">
                  New places will be pinned on this map as they join. If you run one, you can add it now.
                </p>
                <Link
                  to="/signup?role=restaurant-admin"
                  data-track="owner_signup_click"
                  data-track-source="restaurants_empty"
                  className="btn action-primary mt-6"
                >
                  List your restaurant
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <p className="text-gray-600 dark:text-gray-300" aria-live="polite">
                  <strong className="text-gray-900 dark:text-white">{filtered.length}</strong>{' '}
                  {filtered.length === 1 ? 'restaurant' : 'restaurants'}
                  {userLocation && onMap && ', nearest first'}
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="ml-3 text-sm font-semibold text-primary-700 hover:underline dark:text-primary-300"
                    >
                      Clear filters
                    </button>
                  )}
                </p>
                <div className="flex gap-1 rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-800 dark:bg-gray-900">
                  <button type="button" onClick={() => setViewMode('grid')} aria-pressed={viewMode === 'grid'} className={viewClass('grid')}>
                    <LayoutGrid size={16} /> List
                  </button>
                  <button type="button" onClick={() => setViewMode('map')} aria-pressed={viewMode === 'map'} data-track="map_view_click" className={viewClass('map')}>
                    <Map size={16} /> Map
                  </button>
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="py-16 text-center">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Nothing matches those filters</h2>
                  <p className="mt-2 text-gray-600 dark:text-gray-300">Try a different cuisine or a wider price range.</p>
                </div>
              ) : (
                <>
                  {viewMode === 'map' && (
                    <div className="mb-8">
                      {map}
                      {!onMap && (
                        <p className="mt-3 text-gray-600 dark:text-gray-300">
                          None of these restaurants have pinned their location yet.
                        </p>
                      )}
                    </div>
                  )}
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {filtered.map((r) => {
                      const pin = pinOf(r);
                      return (
                        <RestaurantCard
                          key={r.id}
                          restaurant={r}
                          source="restaurants"
                          distance={userLocation && pin ? distanceKm(userLocation, pin) : undefined}
                        />
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
